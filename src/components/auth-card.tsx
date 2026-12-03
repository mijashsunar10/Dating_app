import { Suspense, type ReactNode } from "react";
import AuthForm from "./auth-form";

type Props = { title: string; subtitle: string } & ({ mode: "login" | "signup"; children?: never } | { mode?: never; children: ReactNode });

export default function AuthCard({ mode, title, subtitle, children }: Props) {
  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-clip px-6 py-16">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-rose-200/60 blur-[120px]" />
        <div className="absolute bottom-[-10rem] right-[-10rem] h-[30rem] w-[30rem] rounded-full bg-plum-100 blur-[120px]" />
      </div>
      <div className="w-full max-w-md rounded-[2rem] bg-white/90 p-8 shadow-[0_10px_40px_-12px_rgba(244,63,110,0.18)] ring-1 ring-plum-900/5 backdrop-blur sm:p-10">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-love text-xl text-white shadow-lg shadow-rose-500/30">♥</span>
        <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-plum-900">{title}</h1>
        <p className="mt-2 text-[15px] text-plum-700">{subtitle}</p>
        <Suspense fallback={<div className="mt-8 h-80 animate-pulse rounded-2xl bg-rose-50/60" />}>
          {mode ? <AuthForm mode={mode} /> : children}
        </Suspense>
      </div>
    </main>
  );
}
