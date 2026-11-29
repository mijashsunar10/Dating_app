import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export function GuestButtons() {
  return (
    <>
      <Link href="/login" className="hidden rounded-full px-5 py-2.5 text-sm font-semibold text-plum-800 transition hover:bg-white/70 sm:block">
        Log in
      </Link>
      <Link href="/signup" className="rounded-full bg-plum-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-plum-800">
        Join free
      </Link>
    </>
  );
}

// Streams in behind a Suspense boundary, because it reads the session cookie.
export default async function HeaderAccount() {
  const user = await getCurrentUser();
  if (!user) return <GuestButtons />;
  return (
    <Link
      href="/profile"
      className="flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-sm font-semibold text-plum-900 shadow-sm ring-1 ring-plum-900/10 transition hover:ring-plum-900/20"
    >
      <span className="grid h-7 w-7 place-items-center rounded-full bg-love text-xs text-white">{user.email.charAt(0).toUpperCase() || "♥"}</span>
      My profile
    </Link>
  );
}
