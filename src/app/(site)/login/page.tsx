import type { Metadata } from "next";
import AuthCard from "@/components/auth-card";

export const metadata: Metadata = { title: "Log in — Amora" };

export default function LoginPage() {
  return <AuthCard mode="login" title="Welcome back" subtitle="Log in to see your matches and messages." />;
}
