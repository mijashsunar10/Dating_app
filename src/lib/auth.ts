import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { dbConfigured, query, queryOne } from "./db";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
export const SESSION_COOKIE = "amora_session";
const SESSION_DAYS = 30;

export type CurrentUser = { id: string; email: string };

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const got = await scrypt(password, Buffer.from(salt, "base64"), expected.length);
  return timingSafeEqual(expected, got);
}

export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

// Only a hash of the session token is stored, so a database leak doesn't expose live sessions.
export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  await query("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [tokenHash(token), userId, expires]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await query("delete from sessions where token_hash = $1", [tokenHash(token)]);
  store.delete(SESSION_COOKIE);
}

// The one place that decides who is signed in.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!dbConfigured) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return queryOne<CurrentUser>(
    "select u.id, u.email from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()",
    [tokenHash(token)],
  );
}

export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

// Only allow redirects to our own pages, never to another site.
export function safeNext(next: string | null | undefined, fallback = "/profile") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
