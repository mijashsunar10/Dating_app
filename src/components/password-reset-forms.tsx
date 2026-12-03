"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, resetPassword } from "@/lib/actions/auth";
import { inputClass, labelClass, primaryButtonClass } from "./form-styles";

function ErrorBox({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
      {error}
    </p>
  );
}

const backToLogin = (
  <p className="text-center text-sm text-plum-700">
    Remembered it?{" "}
    <Link href="/login" className="font-semibold text-rose-600 hover:underline">
      Log in
    </Link>
  </p>
);

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);

  if (state?.message) {
    return (
      <div className="mt-8 space-y-5">
        <div className="rounded-2xl bg-emerald-50 p-5 text-[15px] leading-relaxed text-emerald-800 ring-1 ring-emerald-200">
          <p className="font-semibold">Check your email 💌</p>
          <p className="mt-1">{state.message}</p>
        </div>
        {backToLogin}
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className={labelClass}>
        Email
        <input name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} className={inputClass} placeholder="you@example.com" />
      </label>
      <ErrorBox error={state?.error} />
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Please wait…" : "Send reset link"}
      </button>
      {backToLogin}
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, null);
  const expired = state?.error?.includes("Ask for a new one");

  return (
    <form action={action} className="mt-8 space-y-5">
      <input type="hidden" name="token" value={token} />
      <label className={labelClass}>
        New password
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} placeholder="At least 8 characters" />
      </label>
      <label className={labelClass}>
        Type it again
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={inputClass} placeholder="Same password" />
      </label>
      <ErrorBox error={state?.error} />
      {expired ? (
        <Link href="/forgot-password" className={primaryButtonClass}>
          Get a new link
        </Link>
      ) : (
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Please wait…" : "Save new password"}
        </button>
      )}
    </form>
  );
}
