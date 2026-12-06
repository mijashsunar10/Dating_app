import type { Metadata } from "next";
import { Geist, Fraunces } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import SiteHeader from "@/components/site-header";
import HeaderAccount, { GuestButtons } from "@/components/header-account";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Amora — Real people. Real connections.",
  description:
    "Meet verified singles near you. Selfie-verified profiles, private chat and safety tools built in.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body
        className="min-h-full flex flex-col font-sans"
        suppressHydrationWarning
      >
        <Suspense fallback={<SiteHeader pathname="" account={<GuestButtons />} />}>
          <SiteHeader
            account={
              <Suspense fallback={<GuestButtons />}>
                <HeaderAccount />
              </Suspense>
            }
          />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
