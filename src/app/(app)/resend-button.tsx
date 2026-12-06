"use client";

import { useActionState } from "react";
import { resendVerification } from "@/lib/actions/auth";

export default function ResendButton() {
  const [state, action, pending] = useActionState(resendVerification, null);
  if (state?.message) return <span className="font-medium text-emerald-700">{state.message}</span>;
  return (
    <form action={action} className="flex items-center gap-3">
      {state?.error && <span className="text-rose-700">{state.error}</span>}
      <button type="submit" disabled={pending} className="rounded-full bg-white px-4 py-2 font-semibold text-plum-900 ring-1 ring-plum-900/10 disabled:opacity-60">
        {pending ? "Sending…" : "Send a new link"}
      </button>
    </form>
  );
}
