import "server-only";
import { createClient } from "./supabase/server";

export type Account = {
  premium_until: string | null;
  coins: number;
  swipes_today: number;
  boost_until: string | null;
  photo_count: number;
  profile_complete: boolean;
  verified: boolean;
  verification_status: "none" | "pending" | "approved" | "rejected";
  incognito: boolean;
  is_admin: boolean;
  banned: boolean;
};

// Premium status, coins and limits for the signed-in user.
export async function getAccount(): Promise<Account> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_account");
  if (error || !data) throw new Error(`Couldn't load your account: ${error?.message ?? "no data"}`);
  return data as Account;
}
