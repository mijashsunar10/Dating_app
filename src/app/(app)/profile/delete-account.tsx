"use client";

import { useActionState, useState } from "react";
import { deleteAccount } from "@/lib/actions/auth";
import { inputClass } from "@/components/form-styles";

export default function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteAccount, null);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-rose-600 hover:underline">
        Delete my account
      </button>
    );
  }
  return (
    <form action={action} className="w-full rounded-3xl bg-rose-50 p-6 ring-1 ring-rose-200">
      <p className="font-semibold text-plum-900">Delete your account for good?</p>
      <p className="mt-1 text-sm text-plum-700">Your profile, photos, selfie, matches, messages, coins and Premium are removed and can&apos;t be brought back.</p>
      {state?.error && <p className="mt-3 text-sm font-medium text-rose-700">{state.error}</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <input name="password" type="password" required placeholder="Your password" autoComplete="current-password" className={inputClass} />
        <input name="confirm" required placeholder="Type DELETE" className={inputClass} />
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={pending} className="rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
          {pending ? "Deleting…" : "Delete my account"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full px-5 py-2.5 text-sm font-semibold text-plum-800 ring-1 ring-plum-900/10">
          Cancel
        </button>
      </div>
    </form>
  );
}
