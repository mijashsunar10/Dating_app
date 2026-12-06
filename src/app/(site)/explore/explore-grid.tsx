"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { swipeAction } from "@/lib/actions/app";
import { photoUrl } from "@/lib/media";
import { FREE } from "@/lib/catalog";
import { PremiumLink, Verified } from "@/components/app-ui";

export type ExplorePerson = {
  id: string | null;
  name: string | null;
  age: number | null;
  city: string | null;
  bio: string | null;
  photos: string[] | null;
  verified: boolean;
  locked: boolean;
};

export default function ExploreGrid({ people, premium, swipesLeft }: { people: ExplorePerson[]; premium: boolean; swipesLeft: number | null }) {
  const [left, setLeft] = useState(swipesLeft);
  const [liked, setLiked] = useState<Record<string, "liked" | "match">>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const open = people.filter((p) => !p.locked && p.id);
  const lockedCount = people.length - open.length;

  function like(id: string) {
    start(async () => {
      const r = await swipeAction(id, "like");
      if (!r.ok) return setProblem(r.error);
      setProblem(null);
      setLeft((n) => (n === null ? null : Math.max(0, n - 1)));
      setLiked((m) => ({ ...m, [id]: r.data.matched ? "match" : "liked" }));
    });
  }

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-plum-700">
        {premium ? (
          <span className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-700">★ Premium · see everyone</span>
        ) : (
          <>
            <span className="rounded-full bg-rose-50 px-3 py-1 font-semibold text-rose-600">{left} of {FREE.swipesPerDay} free left today</span>
            <span>Want to see everyone and chat? Pay with eSewa or Khalti.</span>
            <PremiumLink />
          </>
        )}
      </div>
      {problem && <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">{problem}</p>}

      {people.length === 0 && <p className="mt-10 text-plum-700">You&apos;ve seen everyone for now. Check back later.</p>}

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {open.map((p) => {
          const id = p.id!;
          const state = liked[id];
          return (
            <div key={id} className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-rose-100 shadow-sm">
              {p.photos?.[0] && <Image src={photoUrl(p.photos[0])} alt={p.name ?? ""} fill sizes="240px" className="object-cover" unoptimized />}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-plum-900/80 to-transparent p-3 pt-12 text-white">
                <p className="text-sm font-semibold">{p.name}, {p.age} {p.verified && <Verified />}</p>
                {p.city && <p className="text-xs opacity-80">{p.city}</p>}
                {state === "match" ? (
                  <Link href="/chat" className="mt-2 block rounded-full bg-white py-1.5 text-center text-xs font-semibold text-rose-600">It&apos;s a match · Chat</Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => like(id)}
                    disabled={pending || !!state || left === 0}
                    className="mt-2 w-full rounded-full bg-love py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    {state ? "♥ Liked" : "♥ Like"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {Array.from({ length: Math.min(lockedCount, 10) }, (_, i) => (
          <Link key={`locked-${i}`} href="/premium" className="relative grid aspect-[3/4] place-items-center overflow-hidden rounded-3xl bg-gradient-to-br from-rose-200 via-peach to-plum-100 shadow-sm">
            <span className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-plum-900">🔒 Pay to see</span>
          </Link>
        ))}
      </div>
      {lockedCount > 0 && (
        <p className="mt-4 text-sm text-plum-700">
          {lockedCount} more {lockedCount === 1 ? "person is" : "people are"} hidden. Free accounts see {FREE.visibleProfiles} at a time.
        </p>
      )}
    </>
  );
}
