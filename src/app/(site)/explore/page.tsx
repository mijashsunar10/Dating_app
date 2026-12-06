import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { profiles as demoProfiles } from "@/lib/profiles";
import { dbConfigured, query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getAccount } from "@/lib/account";
import { FREE } from "@/lib/catalog";
import Footer from "../../footer";
import ExploreGrid, { type ExplorePerson } from "./explore-grid";

export const metadata: Metadata = {
  title: "Explore — Amora",
  description: "Explore verified singles across Nepal.",
};

// Explore sits in the main site header, not inside the dashboard.
// Guests see a blurred preview and are asked to log in; free members see 5 people a day; Premium sees everyone.
export default function ExplorePage() {
  return (
    <main className="relative isolate overflow-clip pt-10">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-rose-200/60 blur-[120px]" />
        <div className="absolute right-[-10rem] top-[20rem] h-[30rem] w-[30rem] rounded-full bg-plum-100 blur-[120px]" />
      </div>
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-600">Explore</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-plum-900 sm:text-5xl">Singles near you</h1>
        <Suspense fallback={<div className="mt-10 h-96 animate-pulse rounded-[2rem] bg-white/60" />}>
          <ExploreContent />
        </Suspense>
      </section>
      <Footer />
    </main>
  );
}

async function ExploreContent() {
  const user = dbConfigured ? await getCurrentUser() : null;
  if (!user) return <GuestPreview />;

  const account = await getAccount(user.id);
  const premium = Boolean(account.premium_until);
  if (account.banned) return <p className="mt-8 text-plum-700">Your account has been suspended.</p>;
  if (!account.profile_complete) {
    return (
      <div className="mt-8 rounded-3xl bg-white/80 p-8 shadow-sm ring-1 ring-plum-900/5">
        <p className="text-lg font-semibold text-plum-900">Finish your profile first</p>
        <p className="mt-1 text-plum-700">Add your details and one photo, then come back to explore.</p>
        <Link href="/profile" className="mt-5 inline-block rounded-full bg-love px-6 py-3 text-sm font-semibold text-white">Complete my profile</Link>
      </div>
    );
  }

  const people = await query<ExplorePerson>("select id, name, age, city, bio, photos, verified, locked from discover_profiles($1, 18, 99, null)", [user.id]);
  const swipesLeft = premium ? null : Math.max(0, FREE.swipesPerDay - account.swipes_today);
  return <ExploreGrid people={people} premium={premium} swipesLeft={swipesLeft} />;
}

function GuestPreview() {
  return (
    <>
      <p className="mt-3 max-w-xl text-plum-700">Log in to see who&apos;s here. Free members see {FREE.visibleProfiles} people a day; pay with eSewa or Khalti to see everyone and chat.</p>
      <div className="relative mt-8">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5" aria-hidden>
          {demoProfiles.slice(0, 10).map((p) => (
            <div key={p.name} className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-rose-100">
              <Image src={p.photo} alt="" fill sizes="200px" className="scale-110 object-cover blur-xl" />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 grid place-items-center">
          <div className="rounded-3xl bg-white/95 p-8 text-center shadow-xl ring-1 ring-plum-900/5">
            <p className="font-display text-2xl font-semibold text-plum-900">🔒 Log in to explore</p>
            <p className="mt-2 text-sm text-plum-700">{FREE.visibleProfiles} profiles free every day after you log in.</p>
            <div className="mt-5 flex justify-center gap-3">
              <Link href="/login?next=/explore" className="rounded-full px-6 py-3 text-sm font-semibold text-plum-900 ring-1 ring-plum-900/15">Log in</Link>
              <Link href="/signup?next=/explore" className="rounded-full bg-love px-6 py-3 text-sm font-semibold text-white">Join free</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
