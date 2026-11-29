import type { Metadata } from "next";
import Faq from "../../faq";
import Footer from "../../footer";

export const metadata: Metadata = {
  title: "FAQ — Amora",
  description: "Answers to common questions about Amora: pricing, verification, privacy and more.",
};

export default function FaqPage() {
  return (
    <main className="relative isolate overflow-clip pt-10">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-rose-200/60 blur-[120px]" />
        <div className="absolute right-[-10rem] top-[30rem] h-[30rem] w-[30rem] rounded-full bg-plum-100 blur-[120px]" />
      </div>
      <Faq />
      <Footer />
    </main>
  );
}
