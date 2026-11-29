import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { photoUrl } from "@/lib/media";

export function PageTitle({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-plum-900">{title}</h1>
        {subtitle && <p className="mt-1 text-plum-700">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-plum-900/5 backdrop-blur ${className}`}>{children}</div>;
}

export function Avatar({ path, name, size = 56 }: { path: string | null; name: string | null; size?: number }) {
  return (
    <span className="relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-rose-100 font-semibold text-rose-600" style={{ width: size, height: size }}>
      {path ? <Image src={photoUrl(path)} alt="" fill sizes={`${size}px`} className="object-cover" unoptimized /> : (name?.charAt(0) ?? "♥")}
    </span>
  );
}

export function Verified() {
  return (
    <span title="Photo verified" className="text-sky-500">
      ✔
    </span>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "error"; children: ReactNode }) {
  const styles = {
    info: "bg-plum-50 text-plum-800 ring-plum-900/10",
    success: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    error: "bg-rose-50 text-rose-700 ring-rose-200",
  }[tone];
  return <div className={`rounded-2xl px-4 py-3 text-sm font-medium ring-1 ${styles}`}>{children}</div>;
}

export function PremiumLink({ label = "Go Premium" }: { label?: string }) {
  return (
    <Link href="/premium" className="inline-flex items-center gap-1.5 rounded-full bg-love px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-500/25 transition hover:-translate-y-0.5">
      ✦ {label}
    </Link>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-[2rem] border-2 border-dashed border-plum-900/10 bg-white/60 px-8 py-14 text-center">
      <p className="text-4xl">{icon}</p>
      <p className="mt-3 font-display text-2xl font-semibold text-plum-900">{title}</p>
      <p className="mt-2 max-w-sm text-sm text-plum-700">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ConfigNotice() {
  return (
    <Notice>
      The database isn&apos;t connected yet, so this page has no data. Add <code>DATABASE_URL</code> to <code>.env.local</code> and run{" "}
      <code>npm run db:setup</code>.
    </Notice>
  );
}
