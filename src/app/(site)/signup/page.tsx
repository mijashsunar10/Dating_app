import type { Metadata } from "next";
import AuthCard from "@/components/auth-card";

export const metadata: Metadata = { title: "Join free — Amora" };

export default function SignupPage() {
  return <AuthCard mode="signup" title="Join Amora free" subtitle="Create your account in under a minute." />;
}
