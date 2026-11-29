"use server";

import { redirect } from "next/navigation";
import { dbConfigured, query, queryOne } from "@/lib/db";
import { endSession, hashPassword, safeNext, startSession, verifyPassword } from "@/lib/auth";

export type AuthState = {
  error?: string;
  message?: string;
  fields?: { name?: string; email?: string };
} | null;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const notConfigured = "The database isn't connected yet. Add DATABASE_URL to .env.local and run npm run db:setup.";

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const adult = formData.get("adult") === "on";
  const next = safeNext(String(formData.get("next") ?? ""));
  const fields = { name, email };

  if (name.length < 2 || name.length > 40) return { error: "Enter your first name (2–40 letters).", fields };
  if (!emailPattern.test(email) || email.length > 200) return { error: "Enter a valid email address.", fields };
  if (password.length < 8 || password.length > 200) return { error: "Password must be at least 8 characters.", fields };
  if (!adult) return { error: "You must be 18 or older to join Amora.", fields };
  if (!dbConfigured) return { error: notConfigured, fields };

  const existing = await queryOne("select 1 from users where email = $1", [email]);
  if (existing) return { error: "An account with this email already exists. Try logging in.", fields };

  const passwordHash = await hashPassword(password);
  const user = await queryOne<{ id: string }>(
    `with u as (insert into users (email, password_hash) values ($1, $2) returning id)
     insert into profiles (id, display_name) select id, $3 from u returning id`,
    [email, passwordHash, name],
  );
  if (!user) return { error: "Couldn't create your account. Please try again.", fields };
  await startSession(user.id);
  redirect(next);
}

export async function logIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? ""));
  const fields = { email };

  if (!emailPattern.test(email) || !password) return { error: "Enter your email and password.", fields };
  if (!dbConfigured) return { error: notConfigured, fields };

  const user = await queryOne<{ id: string; password_hash: string }>("select id, password_hash from users where email = $1", [email]);
  if (!user || !(await verifyPassword(password, user.password_hash))) return { error: "Wrong email or password.", fields };
  await query("delete from sessions where user_id = $1 and expires_at < now()", [user.id]);
  await startSession(user.id);
  redirect(next);
}

export async function logOut() {
  if (dbConfigured) await endSession();
  redirect("/");
}
