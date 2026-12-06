import Image, { type StaticImageData } from "next/image";

import srijana from "../../public/photos/srijana.jpg";
import prakriti from "../../public/photos/prakriti.jpg";
import anisha from "../../public/photos/anisha.jpg";
import aarav from "../../public/photos/aarav.jpg";
import rohan from "../../public/photos/rohan.jpg";

const ribbon = ["Real people", "Photo-verified", "Made in Nepal", "eSewa & Khalti", "Chiya dates", "Zero bots", "Safe by design", "Say Namaste"];

export default function Features() {
  return (
    <>
      {/* Marquee ribbon */}
      <div className="relative z-10 -ml-[5%] mt-4 w-[110%] -rotate-2 bg-love py-2 shadow-xl shadow-rose-500/25">
        <div className="flex w-max animate-marquee">
          {[0, 1].map((n) => (
            <div key={n} aria-hidden={n === 1} className="flex shrink-0 items-center">
              {ribbon.map((t) => (
                <span key={t} className="flex items-center gap-6 pr-6 font-display text-lg font-semibold italic text-white sm:text-xl">
                  {t} <span className="text-sm not-italic text-white/70">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section id="features" className="mx-auto w-full max-w-7xl scroll-mt-6 px-6 pb-12 pt-16 lg:pt-20">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="max-w-xl font-display text-4xl font-semibold leading-[1.08] tracking-tight text-plum-900 sm:text-5xl">
            A lot has changed since your last <span className="text-love italic">swipe.</span>
          </h2>
          <p className="max-w-sm leading-relaxed text-plum-700 lg:pb-1.5">
            New ways to meet, made for how Nepal actually dates. Less small talk, more real plans.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Super Like */}
          <FeatureCard photo={srijana} chip="⭐ Super Like" title="Stand out" text="Send a Super Like with coins so they see you first.">
            <div className="flex items-center gap-3 rounded-2xl bg-white/95 p-2.5 shadow-lg">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-500 text-lg text-white">★</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-plum-900">Srijana Super Liked you</p>
                <p className="text-[11px] text-plum-500">5 coins · shown first</p>
              </div>
            </div>
          </FeatureCard>

          {/* Boost */}
          <FeatureCard photo={prakriti} chip="⚡ Boost" title="Be seen" text="Boost your profile to the top of Explore for 30 minutes.">
            <div className="flex items-center gap-3 rounded-2xl bg-white/95 p-2.5 shadow-lg">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-love text-white">⚡</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-plum-900">Boosted · 29 min left</p>
                <p className="text-[11px] text-plum-500">Top of Explore near you</p>
              </div>
            </div>
          </FeatureCard>

          {/* Chat */}
          <FeatureCard photo={anisha} chip="💬 Chat" title="Talk privately" text="Chat with your matches inside the app. Your number stays private.">
            <div className="space-y-1.5">
              <p className="ml-auto w-fit rounded-2xl rounded-br-md bg-love px-3 py-1.5 text-xs font-medium text-white shadow">Chiya this weekend? ☕</p>
              <p className="w-fit rounded-2xl rounded-bl-md bg-white/95 px-3 py-1.5 text-xs font-medium text-plum-900 shadow">Saturday works! 😊</p>
            </div>
          </FeatureCard>

          {/* Verified */}
          <FeatureCard photo={rohan} chip="✔ Verified" title="Real ones only" text="Selfie-checked profiles get a blue tick, so you know who is real.">
            <div className="flex items-center gap-3 rounded-2xl bg-white/95 p-2.5 shadow-lg">
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-sky-400">
                <Image src={rohan} alt="" fill sizes="40px" className="object-cover" />
                <span className="absolute inset-x-0 h-0.5 bg-sky-400 shadow-[0_0_8px_2px_rgba(56,189,248,0.7)]" style={{ animation: "scan 1.6s ease-in-out infinite alternate" }} />
              </span>
              <div>
                <p className="text-xs font-bold text-plum-900">
                  Rohan <span className="text-sky-500">✔</span>
                </p>
                <p className="text-[11px] text-plum-500">Selfie verified</p>
              </div>
            </div>
          </FeatureCard>
        </div>
      </section>
    </>
  );
}

function FeatureCard({
  photo,
  chip,
  title,
  text,
  children,
}: {
  photo: StaticImageData;
  chip: string;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div className="group rounded-3xl bg-white p-2 shadow-sm ring-1 ring-plum-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-plum-900/5">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem]">
        <Image src={photo} alt="" fill sizes="(min-width:1024px) 300px, (min-width:640px) 50vw, 100vw" placeholder="blur" className="object-cover transition duration-700 group-hover:scale-105" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-plum-900/50 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-plum-900 shadow-sm backdrop-blur">{chip}</span>
        <div className="absolute inset-x-3 bottom-3">{children}</div>
      </div>
      <div className="px-3 pb-4 pt-5">
        <h3 className="text-lg font-semibold text-plum-900">{title}</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-plum-700">{text}</p>
      </div>
    </div>
  );
}

function Duo({ a, b }: { a: StaticImageData; b: StaticImageData }) {
  return (
    <span className="flex -space-x-2.5">
      {[a, b].map((p, i) => (
        <span key={i} className="relative h-8 w-8 overflow-hidden rounded-full ring-2 ring-white">
          <Image src={p} alt="" fill sizes="32px" className="object-cover" />
        </span>
      ))}
    </span>
  );
}
