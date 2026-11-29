"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { boostAction, rewindAction, startChatAction, swipeAction } from "@/lib/actions/app";
import { photoUrl } from "@/lib/media";
import { COIN_COST, FREE } from "@/lib/catalog";
import type { Account } from "@/lib/account";
import { Panel, PremiumLink, Verified } from "@/components/app-ui";
import SafetyMenu from "@/components/safety-menu";
import { inputClass } from "@/components/form-styles";

export type Person = {
  id: string | null;
  name: string | null;
  age: number | null;
  city: string | null;
  bio: string | null;
  photos: string[] | null;
  verified: boolean;
  boosted: boolean;
  locked: boolean;
};
type Open = Person & { id: string; name: string; photos: string[] };

export default function LiveDiscover({
  people,
  account,
  filters,
}: {
  people: Person[];
  account: Account;
  filters: { minAge: number; maxAge: number; city: string };
}) {
  const router = useRouter();
  const premium = Boolean(account.premium_until);
  const [queue, setQueue] = useState<Open[]>(() => people.filter((p): p is Open => !p.locked && !!p.id));
  const lockedCount = people.filter((p) => p.locked).length;
  const [passed, setPassed] = useState<Open[]>([]);
  const [swipes, setSwipes] = useState(account.swipes_today);
  const [coins, setCoins] = useState(account.coins);
  const [boostUntil, setBoostUntil] = useState(account.boost_until);
  const [problem, setProblem] = useState<{ code: string; error: string } | null>(null);
  const [match, setMatch] = useState<{ person: Open; matchId: string } | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [pending, start] = useTransition();

  const current = queue[0];
  const swipesLeft = premium ? null : Math.max(0, FREE.swipesPerDay - swipes);

  function decide(kind: "like" | "pass" | "super") {
    if (!current || pending) return;
    start(async () => {
      const r = await swipeAction(current.id, kind);
      if (!r.ok) return setProblem(r);
      setProblem(null);
      setSwipes((s) => s + 1);
      if (kind === "super") setCoins((c) => c - COIN_COST.superLike);
      if (kind === "pass") setPassed((p) => [current, ...p]);
      if (r.data.matched && r.data.match_id) setMatch({ person: current, matchId: r.data.match_id });
      setQueue((q) => q.slice(1));
      setPhotoIndex(0);
    });
  }

  function rewind() {
    start(async () => {
      const r = await rewindAction();
      if (!r.ok) return setProblem(r);
      const back = passed.find((p) => p.id === r.data);
      if (back) {
        setQueue((q) => [back, ...q]);
        setPassed((p) => p.filter((x) => x.id !== back.id));
      }
      setProblem(null);
    });
  }

  function messageNow() {
    if (!current) return;
    start(async () => {
      const r = await startChatAction(current.id);
      if (!r.ok) return setProblem(r);
      router.push(`/chat/${r.data}`);
    });
  }

  function boost() {
    start(async () => {
      const r = await boostAction();
      if (!r.ok) return setProblem(r);
      setCoins((c) => c - COIN_COST.boost);
      setBoostUntil(r.data);
      setProblem(null);
    });
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-plum-900">Discover</h1>
        <p className="mt-1 text-plum-700">
          {queue.length > 0 ? `${queue.length} people to see` : "You've seen everyone for now"}
          {swipesLeft !== null && ` · ${swipesLeft} free swipes left today`}
        </p>

        {problem && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
            <span>{problem.error}</span>
            {["daily_swipe_limit", "premium_required"].includes(problem.code) && <PremiumLink />}
            {problem.code === "not_enough_coins" && <PremiumLink label="Buy coins" />}
          </div>
        )}

        <div className="mt-8 flex justify-center">
          {current ? (
            <div className="w-full max-w-sm">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[2rem] bg-rose-100 shadow-xl shadow-plum-900/10">
                <Image
                  key={current.photos[photoIndex]}
                  src={photoUrl(current.photos[photoIndex] ?? current.photos[0])}
                  alt={`Photo of ${current.name}`}
                  fill
                  sizes="384px"
                  className="object-cover"
                  priority unoptimized
                />
                {current.photos.length > 1 && (
                  <>
                    <div className="absolute inset-x-4 top-3 flex gap-1.5">
                      {current.photos.map((p, i) => (
                        <span key={p} className={`h-1 flex-1 rounded-full ${i === photoIndex ? "bg-white" : "bg-white/40"}`} />
                      ))}
                    </div>
                    <button type="button" aria-label="Previous photo" onClick={() => setPhotoIndex((i) => Math.max(0, i - 1))} className="absolute inset-y-0 left-0 w-1/3" />
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => setPhotoIndex((i) => Math.min(current.photos.length - 1, i + 1))}
                      className="absolute inset-y-0 right-0 w-1/3"
                    />
                  </>
                )}
                {current.boosted && <span className="absolute left-4 top-6 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-rose-600">⚡ Boosted</span>}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-plum-900/80 via-plum-900/30 to-transparent p-6 pt-24 text-white">
                  <p className="font-display text-3xl font-semibold">
                    {current.name}, {current.age} {current.verified && <Verified />}
                  </p>
                  <p className="text-sm text-white/85">📍 {current.city}</p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-center gap-3">
                <RoundButton label="Undo last pass (Premium)" onClick={rewind} disabled={pending || !premium || passed.length === 0} className="h-12 w-12 text-amber-500">
                  ↺
                </RoundButton>
                <RoundButton label="Pass" onClick={() => decide("pass")} disabled={pending} className="h-16 w-16 text-2xl text-plum-500">
                  ✕
                </RoundButton>
                <RoundButton label={`Super Like (${COIN_COST.superLike} coins)`} onClick={() => decide("super")} disabled={pending} className="h-12 w-12 text-sky-500">
                  ★
                </RoundButton>
                <RoundButton label="Like" onClick={() => decide("like")} disabled={pending} className="h-16 w-16 bg-love text-2xl text-white ring-0">
                  ♥
                </RoundButton>
                <RoundButton label="Message now (Premium)" onClick={messageNow} disabled={pending || !premium} className="h-12 w-12 text-plum-700">
                  💬
                </RoundButton>
              </div>
              <p className="mt-3 text-center text-xs text-plum-500">
                ★ Super Like costs {COIN_COST.superLike} coins · ↺ and 💬 are Premium
              </p>

              <Panel className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">About {current.name}</p>
                <p className="mt-2 leading-relaxed text-plum-800">{current.bio || "No bio yet."}</p>
                <div className="mt-4">
                  <SafetyMenu
                    userId={current.id}
                    name={current.name}
                    onBlocked={() => {
                      setQueue((q) => q.slice(1));
                      setPhotoIndex(0);
                    }}
                  />
                </div>
              </Panel>
            </div>
          ) : (
            <div className="grid aspect-[3/4] w-full max-w-sm place-items-center rounded-[2rem] border-2 border-dashed border-plum-900/10 bg-white/60 p-8 text-center">
              <div>
                <p className="text-4xl">🌙</p>
                <p className="mt-3 font-display text-2xl font-semibold text-plum-900">That&apos;s everyone for now</p>
                <p className="mt-2 text-sm text-plum-700">
                  {lockedCount > 0 ? `${lockedCount} more people are waiting. Go Premium to see them all.` : "New people join every day. Check back soon."}
                </p>
                <div className="mt-5 flex justify-center gap-2">
                  {lockedCount > 0 && <PremiumLink />}
                  <button type="button" onClick={() => router.refresh()} className="rounded-full px-5 py-2.5 text-sm font-semibold text-plum-800 ring-1 ring-plum-900/10">
                    Refresh
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Browse list: free users see the first 10, the rest are blurred */}
        {(queue.length > 1 || lockedCount > 0) && (
          <div className="mt-14">
            <h2 className="font-display text-2xl font-semibold text-plum-900">Up next</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {queue.slice(1).map((p) => (
                <div key={p.id} className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-rose-100 shadow-sm">
                  <Image src={photoUrl(p.photos[0])} alt={p.name} fill sizes="200px" className="object-cover" unoptimized />
                  <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-plum-900/75 to-transparent p-3 pt-10 text-sm font-semibold text-white">
                    {p.name}, {p.age} {p.verified && <Verified />}
                  </p>
                </div>
              ))}
              {Array.from({ length: Math.min(lockedCount, 8) }, (_, i) => (
                <Link key={`locked-${i}`} href="/premium" className="relative grid aspect-[3/4] place-items-center overflow-hidden rounded-3xl bg-gradient-to-br from-rose-200 via-peach to-plum-100 shadow-sm">
                  <div className="absolute inset-0 backdrop-blur-xl" />
                  <span className="relative rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-plum-900">🔒 Premium</span>
                </Link>
              ))}
            </div>
            {lockedCount > 0 && (
              <p className="mt-4 text-sm text-plum-700">
                {lockedCount} more {lockedCount === 1 ? "person is" : "people are"} hidden. Free accounts see {FREE.visibleProfiles} at a time.
              </p>
            )}
          </div>
        )}
      </section>

      <aside className="space-y-6">
        <Panel>
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">Your account</p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-cream py-3 ring-1 ring-plum-900/5">
              <dd className="font-display text-2xl font-semibold text-plum-900">{swipesLeft ?? "∞"}</dd>
              <dt className="text-[11px] font-medium text-plum-500">Swipes left today</dt>
            </div>
            <div className="rounded-2xl bg-cream py-3 ring-1 ring-plum-900/5">
              <dd className="font-display text-2xl font-semibold text-amber-500">{coins}</dd>
              <dt className="text-[11px] font-medium text-plum-500">Coins</dt>
            </div>
          </dl>
          <button
            type="button"
            onClick={boost}
            disabled={pending}
            className="mt-4 w-full rounded-full bg-plum-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-plum-800 disabled:opacity-60"
          >
            ⚡ Boost for 30 min · {COIN_COST.boost} coins
          </button>
          {boostUntil && new Date(boostUntil) > new Date() && (
            <p className="mt-2 text-center text-xs font-medium text-emerald-700">
              Boosted until {new Date(boostUntil).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
            </p>
          )}
          {!premium && (
            <div className="mt-4 text-center">
              <PremiumLink label="Unlimited swipes with Premium" />
            </div>
          )}
        </Panel>

        <Panel>
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">Filters {premium ? "" : "· Premium"}</p>
          <form method="get" className="mt-3 space-y-3">
            <fieldset disabled={!premium} className="space-y-3 disabled:opacity-60">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-semibold text-plum-800">
                  Min age
                  <input type="number" name="minAge" min={18} max={99} defaultValue={filters.minAge} className={inputClass} />
                </label>
                <label className="text-sm font-semibold text-plum-800">
                  Max age
                  <input type="number" name="maxAge" min={18} max={99} defaultValue={filters.maxAge} className={inputClass} />
                </label>
              </div>
              <label className="block text-sm font-semibold text-plum-800">
                City
                <input name="city" maxLength={60} defaultValue={filters.city} placeholder="Any city" className={inputClass} />
              </label>
              <button type="submit" className="w-full rounded-full bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-600 ring-1 ring-rose-200">
                Apply filters
              </button>
            </fieldset>
          </form>
        </Panel>
      </aside>

      {match && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-plum-900/30 p-6 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-[2rem] bg-white p-8 text-center shadow-2xl">
            <div className="mx-auto relative h-28 w-28 overflow-hidden rounded-full ring-4 ring-rose-100">
              <Image src={photoUrl(match.person.photos[0])} alt="" fill sizes="112px" className="object-cover" unoptimized />
            </div>
            <p className="mt-5 font-display text-3xl font-semibold italic text-plum-900">It&apos;s a match!</p>
            <p className="mt-2 text-plum-700">You and {match.person.name} like each other.</p>
            <div className="mt-6 flex flex-col gap-2">
              <Link href={`/chat/${match.matchId}`} className="rounded-full bg-love px-6 py-3 font-semibold text-white">
                Send a message
              </Link>
              <button type="button" onClick={() => setMatch(null)} className="rounded-full px-6 py-3 font-semibold text-plum-700">
                Keep swiping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RoundButton({
  label,
  onClick,
  disabled,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid place-items-center rounded-full bg-white shadow-lg shadow-plum-900/10 ring-1 ring-plum-900/5 transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}
