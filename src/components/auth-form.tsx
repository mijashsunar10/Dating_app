"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { logIn, signUp } from "@/lib/actions/auth";
import { inputClass, labelClass, primaryButtonClass } from "./form-styles";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [state, action, pending] = useActionState(mode === "login" ? logIn : signUp, null);
  const linkError = params.get("error") === "confirm" && !state ? "That confirmation link didn't work or has expired. Try logging in." : null;
  const error = state?.error ?? linkError;
  const otherHref = `${mode === "login" ? "/signup" : "/login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  if (state?.message) {
    return (
      <div className="mt-8 rounded-2xl bg-emerald-50 p-5 text-[15px] leading-relaxed text-emerald-800 ring-1 ring-emerald-200">
        <p className="font-semibold">Check your email 💌</p>
        <p className="mt-1">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 space-y-5">
      <input type="hidden" name="next" value={next} />
      {mode === "signup" && (
        <label className={labelClass}>
          First name
          <input name="name" autoComplete="given-name" required maxLength={40} defaultValue={state?.fields?.name} className={inputClass} placeholder="e.g. Srijana" />
        </label>
      )}
      <label className={labelClass}>
        Email
        <input name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} className={inputClass} placeholder="you@example.com" />
      </label>
      <label className={labelClass}>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={mode === "signup" ? 8 : undefined}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className={inputClass}
          placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
        />
      </label>
      {mode === "login" && (
        <p className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="font-semibold text-rose-600 hover:underline">
            Forgot password?
          </Link>
        </p>
      )}
      {mode === "signup" && (
        <label className="flex items-start gap-3 text-sm text-plum-700">
          <input name="adult" type="checkbox" required className="mt-0.5 h-4 w-4 accent-rose-500" />
          I am 18 or older and agree to the community guidelines.
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
      </button>

      <p className="text-center text-sm text-plum-700">
        {mode === "login" ? "New to Amora? " : "Already have an account? "}
        <Link href={otherHref} className="font-semibold text-rose-600 hover:underline">
          {mode === "login" ? "Join free" : "Log in"}
        </Link>
      </p>
    </form>
  );
}
