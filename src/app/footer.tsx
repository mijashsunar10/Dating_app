import Link from "next/link";

const columns = [
  { title: "Amora", links: [{ label: "Explore", href: "/explore" }, { label: "How it works", href: "/how-it-works" }, { label: "Love stories", href: "/stories" }, { label: "Premium", href: "/premium" }] },
  { title: "Safety", links: [{ label: "Safety tips", href: "/safety" }, { label: "Verification", href: "/safety" }, { label: "Report a user", href: "/safety" }, { label: "Community guidelines", href: "/terms#community" }] },
  { title: "Company", links: [{ label: "FAQ", href: "/faq" }, { label: "Privacy", href: "/privacy" }, { label: "Terms", href: "/terms" }] },
];


export default function Footer() {
  return (
    <footer className="relative isolate mx-auto w-full max-w-7xl px-6 pb-10">
      {/* Final CTA */}
      <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-rose-100 via-rose-50 to-peach/70 px-6 py-14 text-center shadow-[0_20px_60px_-20px_rgba(244,63,110,0.3)] sm:px-12">
        <span className="pointer-events-none absolute -left-6 -top-10 select-none text-[9rem] leading-none text-white/60">♥</span>
        <span className="pointer-events-none absolute -bottom-12 -right-4 select-none text-[11rem] leading-none text-white/60">♥</span>
        <h2 className="relative mx-auto max-w-2xl font-display text-4xl font-semibold leading-[1.1] tracking-tight text-plum-900 sm:text-5xl">
          Your next chiya date is <span className="text-love italic">one swipe away.</span>
        </h2>
        <p className="relative mx-auto mt-4 max-w-md text-lg text-plum-700">Meet verified singles across Nepal. Free to join, safe and made for you.</p>
        <Link
          href="/explore"
          className="bg-love group relative mt-8 inline-flex items-center gap-2 rounded-full px-8 py-4 text-base font-semibold text-white shadow-lg shadow-rose-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-rose-500/40"
        >
          Start matching — it&apos;s free <span className="transition group-hover:translate-x-1">→</span>
        </Link>
      </div>

      {/* Links */}
      <div className="mt-16 grid gap-10 border-t border-rose-100 pt-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight text-plum-900">
            <span className="bg-love grid h-10 w-10 place-items-center rounded-2xl text-lg text-white shadow-lg shadow-rose-500/30">♥</span>
            Amora
          </Link>
          <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-plum-700">Real people. Real connections. The dating platform made for how Nepal actually dates.</p>
        </div>

        {columns.map((c) => (
          <div key={c.title}>
            <p className="text-sm font-semibold uppercase tracking-wider text-plum-900">{c.title}</p>
            <ul className="mt-4 space-y-3">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[15px] text-plum-700 transition hover:text-rose-600">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Bottom bar */}
      <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-rose-100 pt-6 text-sm text-plum-500 sm:flex-row">
        <p>© 2026 Amora. All rights reserved.</p>
        <p className="flex items-center gap-1.5">
          Made with <span className="text-rose-500">♥</span> in Nepal 🇳🇵
        </p>
        <div className="flex gap-5">
          <Link href="/privacy" className="transition hover:text-rose-600">Privacy</Link>
          <Link href="/terms" className="transition hover:text-rose-600">Terms</Link>
          <Link href="/privacy#cookies" className="transition hover:text-rose-600">Cookies</Link>
        </div>
      </div>
    </footer>
  );
}
