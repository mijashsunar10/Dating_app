"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { setIncognitoAction, submitSelfieAction } from "@/lib/actions/app";
import { createClient } from "@/lib/supabase/browser";
import type { Account } from "@/lib/account";

// Selfie verification: the person uploads a selfie and our team compares it with their photos in the admin panel.
export function VerifyCard({ userId, status }: { userId: string; status: Account["verification_status"] }) {
  const input = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState(status);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function upload(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      return setError("Use a JPG, PNG or WebP photo under 5 MB.");
    }
    start(async () => {
      const path = `${userId}/${crypto.randomUUID()}.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
      const { error: upErr } = await createClient().storage.from("selfies").upload(path, file, { contentType: file.type });
      if (upErr) return setError("Upload failed. Please try again.");
      const r = await submitSelfieAction(path);
      if (!r.ok) return setError(r.error);
      setError(null);
      setCurrent("pending");
    });
  }

  const text = {
    none: "Take a selfie holding up a ✌️ peace sign. We compare it with your photos and add the blue tick.",
    pending: "Thanks! Your selfie is being reviewed. This usually takes less than a day.",
    approved: "You're verified. People see the blue ✔ on your profile.",
    rejected: "We couldn't match your selfie to your photos. Try again with a clear, well-lit selfie.",
  }[current];

  return (
    <div className="rounded-3xl bg-white/85 p-6 ring-1 ring-plum-900/5">
      <p className="font-semibold text-plum-900">
        <span className="text-sky-500">✔</span> Photo verification
      </p>
      <p className="mt-1 text-sm text-plum-700">{text}</p>
      {(current === "none" || current === "rejected") && (
        <>
          <button
            type="button"
            disabled={pending}
            onClick={() => input.current?.click()}
            className="mt-4 rounded-full bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? "Uploading…" : "Upload selfie"}
          </button>
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="user"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
              e.target.value = "";
            }}
          />
        </>
      )}
      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
    </div>
  );
}

export function IncognitoToggle({ on, premium }: { on: boolean; premium: boolean }) {
  const [value, setValue] = useState(on);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="rounded-3xl bg-white/85 p-6 ring-1 ring-plum-900/5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-plum-900">👀 Incognito mode {!premium && <span className="text-xs font-semibold text-rose-600">· Premium</span>}</p>
          <p className="mt-1 text-sm text-plum-700">Only people you&apos;ve liked can see your profile.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={value}
          disabled={pending || (!premium && !value)}
          onClick={() =>
            start(async () => {
              const r = await setIncognitoAction(!value);
              if (!r.ok) return setError(r.error);
              setValue(!value);
              setError(null);
            })
          }
          className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ${value ? "bg-rose-500" : "bg-plum-900/15"}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${value ? "left-6" : "left-1"}`} />
        </button>
      </div>
      {!premium && (
        <Link href="/premium" className="mt-3 inline-block text-sm font-semibold text-rose-600 hover:underline">
          Get Premium →
        </Link>
      )}
      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
    </div>
  );
}
