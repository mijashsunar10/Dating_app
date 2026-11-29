import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getAccount } from "@/lib/account";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseConfigured } from "@/lib/supabase/env";
import { photoUrl } from "@/lib/supabase/browser";
import { products, isProductId } from "@/lib/catalog";
import { resolveReport, reviewVerification, setBanned } from "@/lib/actions/admin";
import { ConfigNotice, PageTitle, Panel } from "@/components/app-ui";

export const metadata: Metadata = { title: "Admin — Amora", robots: { index: false } };

export default function AdminPage() {
  return (
    <div>
      <PageTitle title="Admin" subtitle="Verifications, reports and payments." />
      <div className="mt-8">
        {supabaseConfigured ? (
          <Suspense fallback={<div className="h-96 animate-pulse rounded-[2rem] bg-white/60" />}>
            <AdminLoader />
          </Suspense>
        ) : (
          <ConfigNotice />
        )}
      </div>
    </div>
  );
}

const btn = "rounded-full px-4 py-2 text-sm font-semibold transition";

async function AdminLoader() {
  await requireUser("/admin");
  const account = await getAccount();
  if (!account.is_admin) notFound();

  const admin = createAdminClient();
  const [pending, reports, payments] = await Promise.all([
    admin.from("profiles").select("id, display_name, selfie_path").eq("verification_status", "pending").limit(50),
    admin.from("reports").select("id, reporter_id, reported_id, reason, details, created_at").eq("status", "open").order("created_at").limit(50),
    admin.from("payments").select("id, user_id, provider, product, amount, status, created_at").order("created_at", { ascending: false }).limit(30),
  ]);

  // Names and first photos for everyone shown on this page.
  const ids = new Set<string>();
  pending.data?.forEach((p) => ids.add(p.id));
  reports.data?.forEach((r) => (ids.add(r.reporter_id), ids.add(r.reported_id)));
  payments.data?.forEach((p) => ids.add(p.user_id));
  const [{ data: people }, { data: firstPhotos }] = await Promise.all([
    admin.from("profiles").select("id, display_name, banned").in("id", [...ids]),
    admin.from("photos").select("user_id, path, position").in("user_id", [...ids]).order("position"),
  ]);
  const person = new Map((people ?? []).map((p) => [p.id, p]));
  const photo = new Map<string, string>();
  firstPhotos?.forEach((p) => photo.has(p.user_id) || photo.set(p.user_id, p.path));
  const name = (id: string) => person.get(id)?.display_name || "Unknown";

  const selfies = await Promise.all(
    (pending.data ?? []).map(async (p) => {
      if (!p.selfie_path) return null;
      const { data } = await admin.storage.from("selfies").createSignedUrl(p.selfie_path, 600);
      return data?.signedUrl ?? null;
    }),
  );

  return (
    <div className="space-y-10">
      <section>
        <h2 className="font-display text-2xl font-semibold text-plum-900">Selfie checks ({pending.data?.length ?? 0})</h2>
        <p className="text-sm text-plum-700">Approve only if the selfie clearly shows the same person as the profile photo, making a ✌️ sign.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {(pending.data ?? []).map((p, i) => (
            <Panel key={p.id}>
              <p className="font-semibold text-plum-900">{p.display_name || "No name"}</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Thumb label="Profile photo" src={photo.has(p.id) ? photoUrl(photo.get(p.id)!) : null} />
                <Thumb label="Selfie" src={selfies[i]} />
              </div>
              <div className="mt-4 flex gap-2">
                <form action={reviewVerification.bind(null, p.id, true)}>
                  <button className={`${btn} bg-emerald-500 text-white`}>Approve</button>
                </form>
                <form action={reviewVerification.bind(null, p.id, false)}>
                  <button className={`${btn} text-plum-800 ring-1 ring-plum-900/10`}>Reject</button>
                </form>
              </div>
            </Panel>
          ))}
          {!pending.data?.length && <p className="text-sm text-plum-500">Nothing to review.</p>}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-semibold text-plum-900">Open reports ({reports.data?.length ?? 0})</h2>
        <div className="mt-4 space-y-3">
          {(reports.data ?? []).map((r) => {
            const banned = person.get(r.reported_id)?.banned;
            return (
              <Panel key={r.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-plum-900">
                      {name(r.reported_id)} <span className="font-normal text-plum-500">reported by {name(r.reporter_id)}</span>
                    </p>
                    <p className="mt-1 text-sm">
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-600">{r.reason}</span>{" "}
                      <span className="text-plum-700">{r.details}</span>
                    </p>
                    <p className="mt-1 text-xs text-plum-500">{new Date(r.created_at).toLocaleString("en-GB")}</p>
                  </div>
                  <div className="flex gap-2">
                    <form action={setBanned.bind(null, r.reported_id, !banned)}>
                      <button className={`${btn} ${banned ? "text-plum-800 ring-1 ring-plum-900/10" : "bg-rose-500 text-white"}`}>{banned ? "Unban" : "Ban user"}</button>
                    </form>
                    <form action={resolveReport.bind(null, r.id)}>
                      <button className={`${btn} bg-plum-900 text-white`}>Mark resolved</button>
                    </form>
                  </div>
                </div>
              </Panel>
            );
          })}
          {!reports.data?.length && <p className="text-sm text-plum-500">No open reports.</p>}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-semibold text-plum-900">Recent payments</h2>
        <div className="mt-4 overflow-x-auto rounded-3xl bg-white/90 ring-1 ring-plum-900/5">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-plum-500">
              <tr>
                {["When", "User", "Product", "Amount", "Method", "Status"].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-plum-900/5">
              {(payments.data ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 text-plum-600">{new Date(p.created_at).toLocaleString("en-GB")}</td>
                  <td className="px-4 py-3 font-medium text-plum-900">{name(p.user_id)}</td>
                  <td className="px-4 py-3">{isProductId(p.product) ? products[p.product].name : p.product}</td>
                  <td className="px-4 py-3">Rs {p.amount}</td>
                  <td className="px-4 py-3 capitalize">{p.provider}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.status === "paid" ? "bg-emerald-50 text-emerald-700" : p.status === "failed" ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!payments.data?.length && <p className="px-4 py-6 text-sm text-plum-500">No payments yet.</p>}
        </div>
      </section>
    </div>
  );
}

function Thumb({ label, src }: { label: string; src: string | null }) {
  return (
    <figure>
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-plum-50">
        {src ? <Image src={src} alt={label} fill sizes="200px" className="object-cover" unoptimized /> : <span className="grid h-full place-items-center text-xs text-plum-500">None</span>}
      </div>
      <figcaption className="mt-1 text-xs text-plum-500">{label}</figcaption>
    </figure>
  );
}
