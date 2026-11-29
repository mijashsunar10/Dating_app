"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { swipeAction } from "@/lib/actions/app";

export default function LikeBack({ userId }: { userId: string }) {
  const [state, setState] = useState<{ matchId?: string; passed?: boolean; error?: string }>({});
  const [pending, start] = useTransition();

  if (state.matchId) {
    return (
      <Link href={`/chat/${state.matchId}`} className="mt-3 block rounded-full bg-love py-2 text-center text-sm font-semibold text-white">
        Matched! Say hi
      </Link>
    );
  }
  if (state.passed) return <p className="mt-3 text-center text-xs text-plum-500">Passed</p>;

  function act(kind: "like" | "pass") {
    start(async () => {
      const r = await swipeAction(userId, kind);
      if (!r.ok) return setState({ error: r.error });
      setState(kind === "pass" ? { passed: true } : { matchId: r.data.match_id });
    });
  }

  return (
    <div className="mt-3">
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => act("pass")} className="flex-1 rounded-full py-2 text-sm font-semibold text-plum-700 ring-1 ring-plum-900/10 disabled:opacity-50">
          ✕
        </button>
        <button type="button" disabled={pending} onClick={() => act("like")} className="flex-1 rounded-full bg-love py-2 text-sm font-semibold text-white disabled:opacity-50">
          ♥ Like back
        </button>
      </div>
      {state.error && <p className="mt-2 text-xs text-rose-600">{state.error}</p>}
    </div>
  );
}
