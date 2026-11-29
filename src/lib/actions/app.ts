"use server";

import { revalidatePath } from "next/cache";
import { unlink } from "node:fs/promises";
import { getCurrentUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { errorCode, friendlyError } from "@/lib/errors";
import { uploadPath } from "@/lib/uploads";

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; code: string; error: string };

const fail = (message: string): Result<never> => ({ ok: false, code: errorCode(message), error: friendlyError(message) });
const bad = fail("bad_request");
const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

// Runs a database function as the signed-in user. The user id always comes from the session, never the browser.
async function call<T>(sql: string, params: unknown[]): Promise<Result<T>> {
  const user = await getCurrentUser();
  if (!user) return fail("not_signed_in");
  try {
    const row = await queryOne<{ r: T }>(sql, [user.id, ...params]);
    return { ok: true, data: row?.r as T };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "");
  }
}

// ── Discover ──
export async function swipeAction(targetId: string, kind: "like" | "pass" | "super") {
  if (!isUuid(targetId) || !["like", "pass", "super"].includes(kind)) return bad;
  return call<{ matched: boolean; match_id?: string }>("select swipe($1, $2, $3) as r", [targetId, kind]);
}

export async function rewindAction() {
  return call<string>("select rewind($1) as r", []);
}

export async function boostAction() {
  const r = await call<string>("select boost($1) as r", []);
  if (r.ok) revalidatePath("/premium");
  return r;
}

export async function startChatAction(targetId: string) {
  if (!isUuid(targetId)) return bad;
  return call<string>("select start_chat($1, $2) as r", [targetId]);
}

// ── Chat ──
export type ChatMessage = { id: number; sender_id: string; body: string; created_at: string };

export async function sendMessageAction(matchId: string, body: string) {
  if (!isUuid(matchId) || typeof body !== "string") return bad;
  return call<number>("select send_message($1, $2, $3) as r", [matchId, body.slice(0, 1000)]);
}

// New messages since the last one the browser has (the chat page asks every few seconds).
export async function newMessagesAction(matchId: string, afterId: number): Promise<Result<ChatMessage[]>> {
  if (!isUuid(matchId)) return bad;
  const user = await getCurrentUser();
  if (!user) return fail("not_signed_in");
  const rows = await query<ChatMessage>(
    `select msg.id::int as id, msg.sender_id, msg.body, msg.created_at
     from messages msg join matches m on m.id = msg.match_id
     where msg.match_id = $1 and $2 in (m.user_a, m.user_b) and msg.id > $3
     order by msg.id limit 100`,
    [matchId, user.id, Number(afterId) || 0],
  );
  return { ok: true, data: rows };
}

export async function unlockChatAction(matchId: string) {
  if (!isUuid(matchId)) return bad;
  return call<null>("select unlock_chat($1, $2) as r", [matchId]);
}

// ── Profile ──
export async function setIncognitoAction(on: boolean) {
  const r = await call<null>("select set_incognito($1, $2) as r", [Boolean(on)]);
  if (r.ok) revalidatePath("/profile");
  return r;
}

export async function removePhotoAction(photoId: string): Promise<Result> {
  if (!isUuid(photoId)) return bad;
  const user = await getCurrentUser();
  if (!user) return fail("not_signed_in");
  const row = await queryOne<{ path: string }>("delete from photos where id = $1 and user_id = $2 returning path", [photoId, user.id]);
  if (row) await unlink(uploadPath("photos", row.path)).catch(() => {});
  revalidatePath("/profile");
  return { ok: true, data: undefined };
}

// ── Safety ──
const reasons = ["fake", "harassment", "inappropriate", "scam", "underage", "other"];

export async function reportAction(reportedId: string, reason: string, details: string, alsoBlock: boolean): Promise<Result> {
  if (!isUuid(reportedId) || !reasons.includes(reason)) return bad;
  const user = await getCurrentUser();
  if (!user) return fail("not_signed_in");
  if (reportedId === user.id) return bad;
  try {
    await query("insert into reports (reporter_id, reported_id, reason, details) values ($1, $2, $3, $4)", [
      user.id,
      reportedId,
      reason,
      String(details ?? "").slice(0, 500) || null,
    ]);
  } catch {
    return { ok: false, code: "unknown", error: "Couldn't send the report. Please try again." };
  }
  if (alsoBlock) await blockAction(reportedId);
  return { ok: true, data: undefined };
}

export async function blockAction(blockedId: string): Promise<Result> {
  if (!isUuid(blockedId)) return bad;
  const user = await getCurrentUser();
  if (!user) return fail("not_signed_in");
  if (blockedId === user.id) return bad;
  try {
    await query("insert into blocks (blocker_id, blocked_id) values ($1, $2) on conflict do nothing", [user.id, blockedId]);
  } catch {
    return { ok: false, code: "unknown", error: "Couldn't block. Please try again." };
  }
  revalidatePath("/chat");
  revalidatePath("/matches");
  return { ok: true, data: undefined };
}
