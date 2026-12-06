import type { ReactNode } from "react";
import Footer from "@/app/footer";

export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";

export function Contact() {
  return SUPPORT_EMAIL ? (
    <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-rose-600">{SUPPORT_EMAIL}</a>
  ) : (
    <>the contact email on our website</>
  );
}

export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="relative isolate overflow-clip pt-10">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-rose-200/50 blur-[120px]" />
      </div>
      <article className="mx-auto max-w-3xl px-6 pb-20 text-[15px] leading-relaxed text-plum-800 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-plum-900 [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-plum-900 sm:text-5xl">{title}</h1>
        <p className="mt-2 text-sm text-plum-500">Last updated {updated}</p>
        {children}
      </article>
      <Footer />
    </main>
  );
}
