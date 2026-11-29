import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getAccount } from "@/lib/account";
import { supabaseConfigured } from "@/lib/supabase/env";
import { COIN_COST, FREE, products, type ProductId } from "@/lib/catalog";
import { esewa, esewaReady } from "@/lib/payments/esewa";
import { khaltiReady } from "@/lib/payments/khalti";
import { ConfigNotice, Notice, PageTitle, Panel } from "@/components/app-ui";
import PayButtons from "./pay-buttons";

export const metadata: Metadata = { title: "Premium — Amora" };

const perks = [
  ["Unlimited swipes", `Free: ${FREE.swipesPerDay} a day`],
  ["See everyone near you", `Free: ${FREE.visibleProfiles} at a time`],
  ["See who likes you", "Free: only the count"],
  ["Unlimited messages", `Free: ${FREE.messagesPerMatch} per match`],
  ["Message before matching", "Skip the wait"],
  ["Filters, rewind and incognito", "Age, city, undo a pass, hide your profile"],
];

export default function PremiumPage({ searchParams }: PageProps<"/premium">) {
  return (
    <div className="max-w-5xl">
      <PageTitle title="Amora Premium" subtitle="Meet more people, faster. Pay with eSewa or Khalti." />
      <div className="mt-8">
        {supabaseConfigured ? (
          <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-[2rem] bg-white/60" />}>
            <PremiumLoader searchParams={searchParams} />
          </Suspense>
        ) : (
          <ConfigNotice />
        )}
      </div>
    </div>
  );
}

async function PremiumLoader({ searchParams }: { searchParams: PageProps<"/premium">["searchParams"] }) {
  await requireUser("/premium");
  const [account, sp] = await Promise.all([getAccount(), searchParams]);
  const status = sp.status;
  const providers = { esewa: esewaReady, khalti: khaltiReady };
  const until = account.premium_until ? new Date(account.premium_until).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;

  return (
    <div className="space-y-8">
      {status === "paid" && <Notice tone="success">Payment received. Thank you! Your purchase is now active.</Notice>}
      {status === "failed" && <Notice tone="error">The payment didn&apos;t go through, so nothing was charged to your account. Please try again.</Notice>}
      {!esewa.live && <Notice>eSewa is in test mode. Use test ID 9806800001, password Nepal@123, MPIN 1122, OTP 123456. No real money moves.</Notice>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Panel>
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">Your plan</p>
          <p className="mt-2 font-display text-2xl font-semibold text-plum-900">{until ? "✦ Premium" : "Free"}</p>
          <p className="text-sm text-plum-700">{until ? `Active until ${until}` : "Upgrade any time. No auto-renewal."}</p>
        </Panel>
        <Panel>
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">Your coins</p>
          <p className="mt-2 font-display text-2xl font-semibold text-amber-500">{account.coins}</p>
          <p className="text-sm text-plum-700">
            Super Like {COIN_COST.superLike} · Boost {COIN_COST.boost} · Unlock a chat {COIN_COST.unlockChat}
          </p>
        </Panel>
      </div>

      <section>
        <h2 className="font-display text-2xl font-semibold text-plum-900">Premium plans</h2>
        <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_1fr_1.1fr]">
          {(["premium_1m", "premium_3m"] as ProductId[]).map((id) => (
            <Panel key={id} className={id === "premium_3m" ? "ring-2 ring-rose-300" : ""}>
              {id === "premium_3m" && <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">Most popular</span>}
              <p className="mt-3 font-semibold text-plum-900">{products[id].name}</p>
              <p className="mt-1 font-display text-4xl font-semibold text-plum-900">Rs {products[id].price.toLocaleString("en-IN")}</p>
              <p className="text-sm text-plum-600">{products[id].note}</p>
              <PayButtons product={id} providers={providers} />
            </Panel>
          ))}
          <Panel className="bg-gradient-to-br from-rose-50 to-white">
            <p className="font-semibold text-plum-900">Everything in Premium</p>
            <ul className="mt-3 space-y-2.5">
              {perks.map(([title, note]) => (
                <li key={title} className="flex gap-2.5 text-sm">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-100 text-[11px] font-bold text-rose-600">✓</span>
                  <span>
                    <span className="font-semibold text-plum-900">{title}</span>
                    <span className="block text-plum-500">{note}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-semibold text-plum-900">Coins</h2>
        <p className="mt-1 text-sm text-plum-700">For Super Likes, Boosts and unlocking a single chat. Coins never expire.</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          {(["coins_50", "coins_120", "coins_300"] as ProductId[]).map((id) => (
            <Panel key={id}>
              <p className="font-display text-3xl font-semibold text-amber-500">🪙 {products[id].name}</p>
              <p className="mt-1 font-semibold text-plum-900">Rs {products[id].price}</p>
              <p className="text-sm text-plum-600">{products[id].note}</p>
              <PayButtons product={id} providers={providers} />
            </Panel>
          ))}
        </div>
      </section>
    </div>
  );
}
