import "server-only";
import { queryOne } from "./db";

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
  email_verified: boolean;
};

// Premium status, coins and limits for the signed-in user.
export async function getAccount(userId: string): Promise<Account> {
  const row = await queryOne<{ a: Account }>("select my_account($1) as a", [userId]);
  if (!row) throw new Error("Couldn't load your account");
  return row.a;
}
