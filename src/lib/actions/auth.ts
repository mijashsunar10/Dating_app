"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { notConfiguredMessage, safeNext, supabaseConfigured } from "@/lib/supabase/env";

export type AuthState = {
  error?: string;
  message?: string;
  fields?: { name?: string; email?: string };
} | null;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function siteOrigin() {
  return process.env.NEXT_PUBLIC_SITE_URL || (await headers()).get("origin") || "http://localhost:3000";
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const adult = formData.get("adult") === "on";
  const next = safeNext(String(formData.get("next") ?? ""));
  const fields = { name, email };

  if (name.length < 2 || name.length > 40) return { error: "Enter your first name (2–40 letters).", fields };
  if (!emailPattern.test(email)) return { error: "Enter a valid email address.", fields };
  if (password.length < 8) return { error: "Password must be at least 8 characters.", fields };
  if (!adult) return { error: "You must be 18 or older to join Amora.", fields };
  if (!supabaseConfigured) return { error: notConfiguredMessage, fields };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: name },
      emailRedirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: error.message, fields };

  // Email confirmation turned off in Supabase: the user is signed in straight away.
  if (data.session) redirect(next);
  return { message: `We sent a confirmation link to ${email}. Open it to finish signing up.`, fields };
}

export async function logIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? ""));
  const fields = { email };

  if (!emailPattern.test(email) || !password) return { error: "Enter your email and password.", fields };
  if (!supabaseConfigured) return { error: notConfiguredMessage, fields };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const unconfirmed = error.code === "email_not_confirmed";
    return { error: unconfirmed ? "Please confirm your email first. Check your inbox." : "Wrong email or password.", fields };
  }
  redirect(next);
}

export async function logOut() {
  if (supabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
