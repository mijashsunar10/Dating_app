import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { profiles } from "@/lib/profiles";
import { supabaseConfigured } from "@/lib/supabase/env";
import { requireUser } from "@/lib/auth";
import { getAccount } from "@/lib/account";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, Notice } from "@/components/app-ui";
import DiscoverView from "./discover-view";
import LiveDiscover, { type Person } from "./live-discover";

export const metadata: Metadata = {
  title: "Discover — Amora",
  description: "Swipe through verified singles near you.",
};

export default function DiscoverPage({ searchParams }: PageProps<"/discover">) {
  // Until Supabase is connected, show the demo profiles so the page still works.
  if (!supabaseConfigured) return <DiscoverView profiles={profiles} />;
  return (
    <Suspense fallback={<div className="h-[36rem] animate-pulse rounded-[2rem] bg-white/60" />}>
      <DiscoverLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function DiscoverLoader({ searchParams }: { searchParams: PageProps<"/discover">["searchParams"] }) {
  await requireUser("/discover");
  const account = await getAccount();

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

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("discover_profiles", {
    p_min_age: premium ? filters.minAge : 18,
    p_max_age: premium ? filters.maxAge : 99,
    p_city: premium && filters.city ? filters.city : null,
  });
  if (error) return <Notice tone="error">Couldn&apos;t load profiles. Please refresh the page.</Notice>;

  return <LiveDiscover people={(data ?? []) as Person[]} account={account} filters={filters} />;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(n)));
}
