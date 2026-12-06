import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AuthCard from "@/components/auth-card";
import { ResetPasswordForm } from "@/components/password-reset-forms";
import { primaryButtonClass } from "@/components/form-styles";

export const metadata: Metadata = { title: "Choose a new password — Amora" };

// The token comes from the URL, so it is read inside Suspense (required for the production build).
export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense fallback={<AuthCard title="Choose a new password" subtitle="Loading…">{null}</AuthCard>}>
      <ResetContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ResetContent({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";

  if (!value) {
    return (
      <AuthCard title="Link not valid" subtitle="This reset link is missing or broken. Ask for a new one.">
        <Link href="/forgot-password" className={`mt-8 ${primaryButtonClass}`}>
          Get a new link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" subtitle="After saving, you'll be logged out everywhere else and logged in here.">
      <ResetPasswordForm token={value} />
    </AuthCard>
  );
}
