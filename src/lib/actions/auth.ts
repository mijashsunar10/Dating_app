"use server";

import { redirect } from "next/navigation";
import { dbConfigured, query, queryOne } from "@/lib/db";
import { randomBytes } from "node:crypto";
import { rm } from "node:fs/promises";
import { uploadPath } from "@/lib/uploads";
import { clientIp, isLimited, recordHit, tooMany } from "@/lib/rate-limit";
import { endSession, getCurrentUser, hashPassword, safeNext, startSession, tokenHash, verifyPassword } from "@/lib/auth";
import { sendMail } from "@/lib/mailer";
import { siteOrigin } from "@/lib/site";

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
  const ipKey = `signup:ip:${await clientIp()}`;
  if (await isLimited(ipKey, 5, 60)) return { error: "Too many new accounts from this network. Please try again later.", fields };

  const existing = await queryOne("select 1 from users where email = $1", [email]);
  if (existing) return { error: "An account with this email already exists. Try logging in.", fields };

  const passwordHash = await hashPassword(password);
  const user = await queryOne<{ id: string }>(
    `with u as (insert into users (email, password_hash) values ($1, $2) returning id)
     insert into profiles (id, display_name) select id, $3 from u returning id`,
    [email, passwordHash, name],
  );
  if (!user) return { error: "Couldn't create your account. Please try again.", fields };
  await recordHit(ipKey);
  await startSession(user.id);
  await sendVerificationEmail(user.id, email).catch((err) => console.error("Verification email failed", err));
  redirect(next);
}

export async function logIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? ""));
  const fields = { email };

  if (!emailPattern.test(email) || !password) return { error: "Enter your email and password.", fields };
  if (!dbConfigured) return { error: notConfigured, fields };
  const emailKey = `login:email:${email}`;
  const ipKey = `login:ip:${await clientIp()}`;
  if ((await isLimited(emailKey, 10, 15)) || (await isLimited(ipKey, 30, 15))) return { error: tooMany, fields };

  const user = await queryOne<{ id: string; password_hash: string }>("select id, password_hash from users where email = $1", [email]);
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    await recordHit(emailKey, ipKey);
    return { error: "Wrong email or password.", fields };
  }
  await query("delete from sessions where user_id = $1 and expires_at < now()", [user.id]);
  await startSession(user.id);
  redirect(next);
}

const RESET_MINUTES = 60;

// Always gives the same answer, so nobody can use this form to find out who has an account.
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fields = { email };
  if (!emailPattern.test(email) || email.length > 200) return { error: "Enter a valid email address.", fields };
  if (!dbConfigured) return { error: notConfigured, fields };

  const ipKey = `reset:ip:${await clientIp()}`;
  if (await isLimited(ipKey, 5, 60)) return { error: "Too many requests. Please try again in an hour.", fields };
  await recordHit(ipKey);

  const done = { message: `If an account uses ${email}, we've sent it a link to choose a new password. The link works for 1 hour.` };
  const user = await queryOne<{ id: string }>("select id from users where email = $1", [email]);
  if (!user) return done;

  // At most one email every 2 minutes per account.
  const recent = await queryOne("select 1 from password_resets where user_id = $1 and created_at > now() - interval '2 minutes'", [user.id]);
  if (recent) return done;

  const token = randomBytes(32).toString("base64url");
  await query("delete from password_resets where user_id = $1 and (expires_at < now() or used_at is not null)", [user.id]);
  await query(
    `insert into password_resets (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(mins => $3))`,
    [tokenHash(token), user.id, RESET_MINUTES],
  );
  const link = `${await siteOrigin()}/reset-password?token=${token}`;
  try {
    await sendMail({
      to: email,
      subject: "Reset your Amora password",
      text: `Hi,\n\nSomeone asked to reset the password for your Amora account. To choose a new password, open this link:\n\n${link}\n\nThe link works once, for 1 hour. If you didn't ask for this, you can ignore this email; your password stays the same.\n\nAmora`,
    });
  } catch (err) {
    console.error("Password reset email failed", err);
    return { error: "We couldn't send the email right now. Please try again in a few minutes.", fields };
  }
  return done;
}

export async function resetPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8 || password.length > 200) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "The two passwords don't match." };
  if (!dbConfigured) return { error: notConfigured };

  // Mark the link used in the same statement that checks it, so it can't be used twice.
  const reset = await queryOne<{ user_id: string }>(
    `update password_resets set used_at = now()
     where token_hash = $1 and used_at is null and expires_at > now()
     returning user_id`,
    [tokenHash(token)],
  );
  if (!reset) return { error: "This reset link has expired or was already used. Ask for a new one." };

  // Opening the reset email also proves the address is theirs.
  await query("update users set password_hash = $1, email_verified_at = coalesce(email_verified_at, now()) where id = $2", [
    await hashPassword(password),
    reset.user_id,
  ]);
  // Sign out every device, then sign in here with the new password.
  await query("delete from sessions where user_id = $1", [reset.user_id]);
  await query("delete from password_resets where user_id = $1 and used_at is null", [reset.user_id]);
  await startSession(reset.user_id);
  redirect("/profile");
}

export async function logOut() {
  if (dbConfigured) await endSession();
  redirect("/");
}

// Deletes the signed-in account for good: database rows (everything cascades from users) and uploaded photos and selfie.
export async function deleteAccount(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const password = String(formData.get("password") ?? "");
  if (formData.get("confirm") !== "DELETE") return { error: "Type DELETE to confirm." };

  const row = await queryOne<{ password_hash: string }>("select password_hash from users where id = $1", [user.id]);
  const key = `delete:user:${user.id}`;
  if (await isLimited(key, 5, 15)) return { error: tooMany };
  if (!row || !(await verifyPassword(password, row.password_hash))) {
    await recordHit(key);
    return { error: "Wrong password." };
  }

  await query("delete from users where id = $1", [user.id]);
  for (const bucket of ["photos", "selfies"] as const) {
    await rm(uploadPath(bucket, user.id), { recursive: true, force: true }).catch(() => {});
  }
  await endSession();
  redirect("/?deleted=1");
}

// ── Email check ──
const VERIFY_HOURS = 48;

async function sendVerificationEmail(userId: string, email: string) {
  const token = randomBytes(32).toString("base64url");
  await query("delete from email_verifications where user_id = $1", [userId]);
  await query("insert into email_verifications (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(hours => $3))", [
    tokenHash(token),
    userId,
    VERIFY_HOURS,
  ]);
  const link = `${await siteOrigin()}/verify-email?token=${token}`;
  await sendMail({
    to: email,
    subject: "Confirm your email for Amora",
    text: `Namaste!

Thanks for joining Amora. Please confirm your email by opening this link:

${link}

The link works for ${VERIFY_HOURS} hours. If you didn't create an Amora account, you can ignore this email.

Amora`,
  });
}

export async function resendVerification(): Promise<AuthState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  const key = `verify:user:${user.id}`;
  if (await isLimited(key, 3, 60)) return { error: "We've sent a few already. Check your spam folder, or try again in an hour." };
  await recordHit(key);
  try {
    await sendVerificationEmail(user.id, user.email);
  } catch (err) {
    console.error("Verification email failed", err);
    return { error: "We couldn't send the email right now. Please try again in a few minutes." };
  }
  return { message: `Sent! Check ${user.email} (and the spam folder).` };
}
