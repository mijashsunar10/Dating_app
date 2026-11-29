import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { logOut } from "@/lib/actions/auth";
import ProfileForm from "./profile-form";

export const metadata: Metadata = { title: "My profile — Amora" };

export default function ProfilePage() {
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-plum-900 sm:text-4xl">My profile</h1>
      <p className="mt-2 text-plum-700">This is what other people will see. Photos come in the next update.</p>
      <Suspense fallback={<div className="mt-8 h-[32rem] animate-pulse rounded-[2rem] bg-white/70" />}>
        <ProfileLoader />
      </Suspense>
    </div>
  );
}

async function ProfileLoader() {
  const user = await requireUser("/profile");
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("display_name, birthdate, gender, interested_in, city, bio")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <>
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
      <div className="mt-6 flex items-center justify-between rounded-3xl bg-white/70 px-6 py-4 text-sm ring-1 ring-plum-900/5">
        <span className="text-plum-700">
          Signed in as <span className="font-semibold text-plum-900">{user.email}</span>
        </span>
        <form action={logOut}>
          <button type="submit" className="rounded-full px-4 py-2 font-semibold text-plum-800 ring-1 ring-plum-900/10 transition hover:bg-white">
            Log out
          </button>
        </form>
      </div>
    </>
  );
}
