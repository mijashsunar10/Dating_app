import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { profiles } from "@/lib/profiles";
import { dbConfigured } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getAccount } from "@/lib/account";
import { query } from "@/lib/db";
import { EmptyState, Notice } from "@/components/app-ui";
import DiscoverView from "./discover-view";
import LiveDiscover, { type Person } from "./live-discover";

export const metadata: Metadata = {
  title: "Discover — Amora",
  description: "Swipe through verified singles near you.",
};

export default function DiscoverPage({ searchParams }: PageProps<"/discover">) {
  // Until Supabase is connected, show the demo profiles so the page still works.
  if (!dbConfigured) return <DiscoverView profiles={profiles} />;
  return (
    <Suspense fallback={<div className="h-[36rem] animate-pulse rounded-[2rem] bg-white/60" />}>
      <DiscoverLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function DiscoverLoader({ searchParams }: { searchParams: PageProps<"/discover">["searchParams"] }) {
  const user = await requireUser("/discover");
  const account = await getAccount(user.id);

  if (account.banned) return <Notice tone="error">Your account has been suspended.</Notice>;
  if (!account.profile_complete) {
    return (
      <EmptyState
        icon="📸"
        title="Finish your profile first"
        text="Add your details and at least one photo so people can see you, then start swiping."
        action={
          <Link href="/profile" className="rounded-full bg-plum-900 px-6 py-3 text-sm font-semibold text-white">
            Complete my profile
          </Link>
        }
      />
    );
  }

  const premium = Boolean(account.premium_until);
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const filters = {
    minAge: clamp(Number(one(sp.minAge)) || 18, 18, 99),
    maxAge: clamp(Number(one(sp.maxAge)) || 99, 18, 99),
    city: (one(sp.city) ?? "").trim().slice(0, 60),
  };

  const people = await query<Person>("select * from discover_profiles($1, $2, $3, $4)", [
    user.id,
    premium ? filters.minAge : 18,
    premium ? filters.maxAge : 99,
    premium && filters.city ? filters.city : null,
  ]);
  return <LiveDiscover people={people} account={account} filters={filters} />;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(n)));
}
