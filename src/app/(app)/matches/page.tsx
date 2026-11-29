import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { photoUrl } from "@/lib/supabase/browser";
import { ConfigNotice, EmptyState, Notice, PageTitle, PremiumLink, Verified } from "@/components/app-ui";
import type { MatchRow } from "@/lib/types";
import LikeBack from "./like-back";

export const metadata: Metadata = { title: "Matches — Amora" };

type Liker = { id: string | null; name: string | null; age: number | null; city: string | null; photo: string | null; verified: boolean; super: boolean; locked: boolean };

export default function MatchesPage() {
  return (
    <div>
      <PageTitle title="Matches" subtitle="People who liked you, and people you've matched with." />
      <div className="mt-8">
        {supabaseConfigured ? (
          <Suspense fallback={<div className="h-96 animate-pulse rounded-[2rem] bg-white/60" />}>
            <MatchesLoader />
          </Suspense>
        ) : (
          <ConfigNotice />
        )}
      </div>
    </div>
  );
}

async function MatchesLoader() {
  await requireUser("/matches");
  const supabase = await createClient();
  const [matchesRes, likesRes] = await Promise.all([supabase.rpc("my_matches"), supabase.rpc("liked_me")]);
  if (matchesRes.error || likesRes.error) return <Notice tone="error">Couldn&apos;t load your matches. Please refresh.</Notice>;

  const matches = (matchesRes.data ?? []) as MatchRow[];
  const likers = (likesRes.data ?? []) as Liker[];
  const lockedLikes = likers.length > 0 && likers[0].locked;

  return (
    <div className="space-y-12">
      <section>
        <h2 className="font-display text-2xl font-semibold text-plum-900">
          Liked you <span className="text-rose-600">{likers.length}</span>
        </h2>
        {likers.length === 0 ? (
          <p className="mt-2 text-sm text-plum-700">No new likes yet. A complete profile with good photos gets more likes.</p>
        ) : lockedLikes ? (
          <div className="mt-4 flex flex-wrap items-center gap-6 rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-plum-900/5">
            <div className="flex -space-x-4">
              {likers.slice(0, 5).map((_, i) => (
                <span key={i} className="h-14 w-14 rounded-full bg-gradient-to-br from-rose-200 to-plum-100 ring-4 ring-white blur-[2px]" />
              ))}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-plum-900">
                {likers.length} {likers.length === 1 ? "person likes" : "people like"} you
              </p>
              <p className="text-sm text-plum-700">See who they are and match instantly with Premium.</p>
            </div>
            <PremiumLink label="See who likes you" />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {likers.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-plum-900/5">
                <div className="relative aspect-square bg-rose-100">
                  {p.photo && <Image src={photoUrl(p.photo)} alt="" fill sizes="220px" className="object-cover" />}
                  {p.super && <span className="absolute left-3 top-3 rounded-full bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-white">★ Super Like</span>}
                </div>
                <div className="p-3">
                  <p className="font-semibold text-plum-900">
                    {p.name}, {p.age} {p.verified && <Verified />}
                  </p>
                  <p className="text-xs text-plum-500">📍 {p.city}</p>
                  <LikeBack userId={p.id!} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-2xl font-semibold text-plum-900">Your matches</h2>
        {matches.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon="♥"
              title="No matches yet"
              text="When you and someone both like each other, they'll show up here."
              action={
                <Link href="/discover" className="rounded-full bg-plum-900 px-6 py-3 text-sm font-semibold text-white">
                  Start swiping
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {matches.map((m) => (
              <Link key={m.match_id} href={`/chat/${m.match_id}`} className="group overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-plum-900/5 transition hover:-translate-y-0.5">
                <div className="relative aspect-square bg-rose-100">
                  {m.photo && <Image src={photoUrl(m.photo)} alt="" fill sizes="220px" className="object-cover" />}
                  {m.kind === "request" && (
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-plum-800">
                      {m.requested_by_me ? "Request sent" : "Message request"}
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <p className="font-semibold text-plum-900">
                    {m.name}, {m.age} {m.verified && <Verified />}
                  </p>
                  <p className="truncate text-xs text-plum-500">{m.last_message ?? "Say Namaste 👋"}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
