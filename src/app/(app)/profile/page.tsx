import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getAccount } from "@/lib/account";
import { query, queryOne } from "@/lib/db";
import { dbConfigured } from "@/lib/db";
import { logOut } from "@/lib/actions/auth";
import { ConfigNotice, Notice } from "@/components/app-ui";
import ProfileForm from "./profile-form";
import PhotosManager from "./photos-manager";
import { IncognitoToggle, VerifyCard } from "./account-extras";
import DeleteAccount from "./delete-account";

export const metadata: Metadata = { title: "My profile — Amora" };

export default function ProfilePage({ searchParams }: PageProps<"/profile">) {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-plum-900 sm:text-4xl">My profile</h1>
      <p className="mt-2 text-plum-700">This is what other people see. Add photos and your details to start swiping.</p>
      {dbConfigured ? (
        <Suspense fallback={<div className="mt-8 h-[32rem] animate-pulse rounded-[2rem] bg-white/70" />}>
          <ProfileLoader searchParams={searchParams} />
        </Suspense>
      ) : (
        <div className="mt-8">
          <ConfigNotice />
        </div>
      )}
    </div>
  );
}

async function ProfileLoader({ searchParams }: { searchParams: PageProps<"/profile">["searchParams"] }) {
  const user = await requireUser("/profile");
  const { email: emailStatus } = await searchParams;
  const [data, photos, account] = await Promise.all([
    queryOne<{ display_name: string; birthdate: string | null; gender: string | null; interested_in: string | null; city: string | null; bio: string | null }>(
      "select display_name, to_char(birthdate, 'YYYY-MM-DD') as birthdate, gender, interested_in, city, bio from profiles where id = $1",
      [user.id],
    ),
    query<{ id: string; path: string }>("select id, path from photos where user_id = $1 order by position, created_at", [user.id]),
    getAccount(user.id),
  ]);

  return (
    <div className="mt-8 space-y-6">
      {emailStatus === "confirmed" && <Notice tone="success">Your email is confirmed. You can now like and chat. 🎉</Notice>}
      {emailStatus === "expired" && !account.email_verified && (
        <Notice tone="error">That confirmation link has expired or was already used. Send a new one from the banner above.</Notice>
      )}
      {account.banned && <Notice tone="error">Your account has been suspended. Contact support if you think this is a mistake.</Notice>}
      {!account.profile_complete && !account.banned && (
        <Notice>Almost there: fill in your details and add at least one photo, then you can start swiping on Discover.</Notice>
      )}

      <div className="rounded-[2rem] bg-white/85 p-6 shadow-sm ring-1 ring-plum-900/5 backdrop-blur sm:p-8">
        <p className="font-semibold text-plum-900">📸 Photos</p>
        <div className="mt-4">
          <PhotosManager photos={photos} />
        </div>
      </div>

      <ProfileForm
        initial={{
          display_name: data?.display_name ?? "",
          birthdate: data?.birthdate ?? "",
          gender: data?.gender ?? "",
          interested_in: data?.interested_in ?? "",
          city: data?.city ?? "",
          bio: data?.bio ?? "",
        }}
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <VerifyCard status={account.verified ? "approved" : account.verification_status} />
        <IncognitoToggle on={account.incognito} premium={Boolean(account.premium_until)} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white/70 px-6 py-4 text-sm ring-1 ring-plum-900/5">
        <span className="text-plum-700">
          Signed in as <span className="font-semibold text-plum-900">{user.email}</span>
        </span>
        <div className="flex gap-2">
          {account.is_admin && (
            <Link href="/admin" className="rounded-full bg-plum-900 px-4 py-2 font-semibold text-white">
              Admin panel
            </Link>
          )}
          <form action={logOut}>
            <button type="submit" className="rounded-full px-4 py-2 font-semibold text-plum-800 ring-1 ring-plum-900/10 transition hover:bg-white">
              Log out
            </button>
          </form>
        </div>
      </div>

      <div className="px-2">
        <DeleteAccount />
      </div>
    </div>
  );
}
