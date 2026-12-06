import "server-only";
import { headers } from "next/headers";
import { query, queryOne } from "@/lib/db";

// The visitor's IP. On cPanel (Apache/LiteSpeed) and most hosts the real IP is the first x-forwarded-for entry.
export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim().slice(0, 64);
}

// True if `key` has been hit `max` times or more in the last `minutes`.
export async function isLimited(key: string, max: number, minutes: number) {
  const row = await queryOne<{ n: number }>(
    "select count(*)::int as n from rate_hits where key = $1 and created_at > now() - make_interval(mins => $2)",
    [key, minutes],
  );
  return (row?.n ?? 0) >= max;
}

export async function recordHit(...keys: string[]) {
  for (const key of keys) await query("insert into rate_hits (key) values ($1)", [key]);
  // Old hits are useless; clear them now and then.
  if (Math.random() < 0.02) await query("delete from rate_hits where created_at < now() - interval '1 day'");
}

export const tooMany = "Too many attempts. Please wait 15 minutes and try again.";
