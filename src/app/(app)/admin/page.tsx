import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getAccount } from "@/lib/account";
import { dbConfigured, query } from "@/lib/db";
import { photoUrl, selfieUrl } from "@/lib/media";
import { products, isProductId } from "@/lib/catalog";
import { resolveReport, reviewVerification, setBanned } from "@/lib/actions/admin";
import { ConfigNotice, PageTitle, Panel } from "@/components/app-ui";

export const metadata: Metadata = { title: "Admin — Amora", robots: { index: false } };

export default function AdminPage() {
  return (
    <div>
      <PageTitle title="Admin" subtitle="Verifications, reports and payments." />
      <div className="mt-8">
        {dbConfigured ? (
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
  const user = await requireUser("/admin");
  const account = await getAccount(user.id);
  if (!account.is_admin) notFound();

  type Pending = { id: string; display_name: string; selfie_path: string | null; photo: string | null };
  type Report = { id: number; reporter_id: string; reported_id: string; reporter: string; reported: string; reported_banned: boolean; reason: string; details: string | null; created_at: Date };
  type Payment = { id: string; name: string; provider: string; product: string; amount: number; status: string; created_at: Date };
  const [pending, reports, payments] = await Promise.all([
    query<Pending>("select id, display_name, selfie_path, first_photo(id) as photo from profiles where verification_status = 'pending' limit 50"),
    query<Report>(
      `select r.id::int as id, r.reporter_id, r.reported_id, a.display_name as reporter, b.display_name as reported, b.banned as reported_banned,
              r.reason, r.details, r.created_at
       from reports r join profiles a on a.id = r.reporter_id join profiles b on b.id = r.reported_id
       where r.status = 'open' order by r.created_at limit 50`,
    ),
    query<Payment>(
      `select p.id, pr.display_name as name, p.provider, p.product, p.amount, p.status, p.created_at
       from payments p join profiles pr on pr.id = p.user_id order by p.created_at desc limit 30`,
    ),
  ]);

  return (
    <div className="space-y-10">
      <section>
        <h2 className="font-display text-2xl font-semibold text-plum-900">Selfie checks ({pending.length})</h2>
        <p className="text-sm text-plum-700">Approve only if the selfie clearly shows the same person as the profile photo, making a ✌️ sign.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {pending.map((p) => (
            <Panel key={p.id}>
              <p className="font-semibold text-plum-900">{p.display_name || "No name"}</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Thumb label="Profile photo" src={p.photo ? photoUrl(p.photo) : null} />
                <Thumb label="Selfie" src={p.selfie_path ? selfieUrl(p.selfie_path) : null} />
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
          {!pending.length && <p className="text-sm text-plum-500">Nothing to review.</p>}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-semibold text-plum-900">Open reports ({reports.length})</h2>
        <div className="mt-4 space-y-3">
          {reports.map((r) => {
            const banned = r.reported_banned;
            return (
              <Panel key={r.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-plum-900">
                      {r.reported} <span className="font-normal text-plum-500">reported by {r.reporter}</span>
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
          {!reports.length && <p className="text-sm text-plum-500">No open reports.</p>}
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
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 text-plum-600">{new Date(p.created_at).toLocaleString("en-GB")}</td>
                  <td className="px-4 py-3 font-medium text-plum-900">{p.name}</td>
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
          {!payments.length && <p className="px-4 py-6 text-sm text-plum-500">No payments yet.</p>}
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
