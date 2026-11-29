import type { Metadata } from "next";
import Safety from "../../safety";
import Footer from "../../footer";

export const metadata: Metadata = {
  title: "Safety — Amora",
  description: "Selfie verification, date sharing, SOS and private chat. How Amora keeps you safe.",
};

export default function SafetyPage() {
  return (
    <main className="relative isolate overflow-clip pt-10">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-rose-200/60 blur-[120px]" />
        <div className="absolute right-[-10rem] top-[30rem] h-[30rem] w-[30rem] rounded-full bg-plum-100 blur-[120px]" />
      </div>
      <Safety />
      <Footer />
    </main>
  );
}
