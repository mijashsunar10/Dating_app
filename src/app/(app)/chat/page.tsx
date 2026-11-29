import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { dbConfigured } from "@/lib/db";
import { Avatar, ConfigNotice, EmptyState, PageTitle, Verified } from "@/components/app-ui";
import type { MatchRow } from "@/lib/types";

export const metadata: Metadata = { title: "Chat — Amora" };

export default function ChatListPage() {
  return (
    <div className="max-w-3xl">
      <PageTitle title="Chat" subtitle="Your conversations." />
      <div className="mt-8">
        {dbConfigured ? (
          <Suspense fallback={<div className="h-80 animate-pulse rounded-[2rem] bg-white/60" />}>
            <Conversations />
          </Suspense>
        ) : (
          <ConfigNotice />
        )}
      </div>
    </div>
  );
}

async function Conversations() {
  const user = await requireUser("/chat");
  const rows = await query<MatchRow>("select * from my_matches($1)", [user.id]);

  if (rows.length === 0) {
    return (
      <EmptyState
        icon="💬"
        title="No conversations yet"
        text="Match with someone and your chat will appear here."
        action={
          <Link href="/discover" className="rounded-full bg-plum-900 px-6 py-3 text-sm font-semibold text-white">
            Find a match
          </Link>
        }
      />
    );
  }

  return (
    <ul className="divide-y divide-plum-900/5 overflow-hidden rounded-3xl bg-white/90 shadow-sm ring-1 ring-plum-900/5">
      {rows.map((m) => (
        <li key={m.match_id}>
          <Link href={`/chat/${m.match_id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-rose-50/50">
            <Avatar path={m.photo} name={m.name} size={52} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold text-plum-900">
                {m.name} {m.verified && <Verified />}
                {m.kind === "request" && (
                  <span className="rounded-full bg-plum-50 px-2 py-0.5 text-[11px] font-semibold text-plum-600">
                    {m.requested_by_me ? "Request sent" : "Request"}
                  </span>
                )}
              </p>
              <p className="truncate text-sm text-plum-600">
                {m.last_message ? `${m.last_sender_me ? "You: " : ""}${m.last_message}` : "New match. Say Namaste 👋"}
              </p>
            </div>
            <time className="shrink-0 text-xs text-plum-500" dateTime={m.last_at}>
              {new Date(m.last_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </time>
          </Link>
        </li>
      ))}
    </ul>
  );
}
