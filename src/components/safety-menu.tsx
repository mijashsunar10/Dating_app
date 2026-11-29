"use client";

import { useState, useTransition } from "react";
import { blockAction, reportAction } from "@/lib/actions/app";
import { inputClass, labelClass } from "./form-styles";

const reasons = [
  { value: "fake", label: "Fake profile or catfish" },
  { value: "harassment", label: "Harassment or threats" },
  { value: "inappropriate", label: "Inappropriate photos or messages" },
  { value: "scam", label: "Scam or asking for money" },
  { value: "underage", label: "Looks under 18" },
  { value: "other", label: "Something else" },
];

// Report and block, shown on profile cards and in chat.
export default function SafetyMenu({ userId, name, onBlocked }: { userId: string; name: string; onBlocked?: () => void }) {
  const [open, setOpen] = useState<null | "report" | "block">(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submitReport(form: FormData) {
    start(async () => {
      const alsoBlock = form.get("block") === "on";
      const r = await reportAction(userId, String(form.get("reason")), String(form.get("details") ?? ""), alsoBlock);
      if (!r.ok) return setError(r.error);
      setDone(`Thanks. Our team will review your report about ${name} within 24 hours.`);
      setOpen(null);
      if (alsoBlock) onBlocked?.();
    });
  }

  function block() {
    start(async () => {
      const r = await blockAction(userId);
      if (!r.ok) return setError(r.error);
      setDone(`${name} is blocked. You won't see each other again.`);
      setOpen(null);
      onBlocked?.();
    });
  }

  return (
    <div className="text-sm">
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(open === "report" ? null : "report")} className="rounded-full px-3 py-1.5 font-semibold text-plum-700 ring-1 ring-plum-900/10 transition hover:bg-white">
          ⚑ Report
        </button>
        <button type="button" onClick={() => setOpen(open === "block" ? null : "block")} className="rounded-full px-3 py-1.5 font-semibold text-plum-700 ring-1 ring-plum-900/10 transition hover:bg-white">
          🚫 Block
        </button>
      </div>

      {open === "report" && (
        <form action={submitReport} className="mt-3 space-y-3 rounded-2xl bg-white p-4 ring-1 ring-plum-900/10">
          <label className={labelClass}>
            What happened?
            <select name="reason" required className={inputClass} defaultValue="">
              <option value="" disabled>
                Choose a reason
              </option>
              {reasons.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Details <span className="font-normal text-plum-500">(optional)</span>
            <textarea name="details" rows={3} maxLength={500} className={inputClass} />
          </label>
          <label className="flex items-center gap-2 text-plum-700">
            <input type="checkbox" name="block" defaultChecked className="h-4 w-4 accent-rose-500" /> Also block {name}
          </label>
          <button type="submit" disabled={pending} className="rounded-full bg-plum-900 px-5 py-2 font-semibold text-white disabled:opacity-60">
            {pending ? "Sending…" : "Send report"}
          </button>
        </form>
      )}

      {open === "block" && (
        <div className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-plum-900/10">
          <p className="text-plum-800">Block {name}? You won&apos;t see each other in Discover or chat.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={block} disabled={pending} className="rounded-full bg-plum-900 px-5 py-2 font-semibold text-white disabled:opacity-60">
              {pending ? "Blocking…" : "Yes, block"}
            </button>
            <button type="button" onClick={() => setOpen(null)} className="rounded-full px-5 py-2 font-semibold text-plum-700 ring-1 ring-plum-900/10">
              Cancel
            </button>
          </div>
        </div>
      )}

      {done && <p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800 ring-1 ring-emerald-200">{done}</p>}
      {error && <p className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-rose-700 ring-1 ring-rose-200">{error}</p>}
    </div>
  );
}
