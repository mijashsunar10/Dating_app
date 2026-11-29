"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { errorCode, friendlyError } from "@/lib/errors";

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; code: string; error: string };

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<Result<T>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, code: errorCode(error.message), error: friendlyError(error.message) };
  return { ok: true, data: data as T };
}

const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);
const bad: Result<never> = { ok: false, code: "bad_request", error: "Something went wrong. Please try again." };

// ── Discover ──
export async function swipeAction(targetId: string, kind: "like" | "pass" | "super") {
  if (!isUuid(targetId) || !["like", "pass", "super"].includes(kind)) return bad;
  return rpc<{ matched: boolean; match_id?: string }>("swipe", { p_target: targetId, p_kind: kind });
}

export async function rewindAction() {
  return rpc<string>("rewind");
}

export async function boostAction() {
  const r = await rpc<string>("boost");
  if (r.ok) revalidatePath("/premium");
  return r;
}

export async function startChatAction(targetId: string) {
  if (!isUuid(targetId)) return bad;
  return rpc<string>("start_chat", { p_target: targetId });
}

// ── Chat ──
export async function sendMessageAction(matchId: string, body: string) {
  if (!isUuid(matchId) || typeof body !== "string") return bad;
  return rpc<number>("send_message", { p_match: matchId, p_body: body.slice(0, 1000) });
}

export async function unlockChatAction(matchId: string) {
  if (!isUuid(matchId)) return bad;
  return rpc<null>("unlock_chat", { p_match: matchId });
}

// ── Profile ──
export async function setIncognitoAction(on: boolean) {
  const r = await rpc<null>("set_incognito", { p_on: Boolean(on) });
  if (r.ok) revalidatePath("/profile");
  return r;
}

export async function addPhotoAction(path: string) {
  if (typeof path !== "string" || path.length > 200) return bad;
  const r = await rpc<string>("add_photo", { p_path: path });
  if (r.ok) revalidatePath("/profile");
  return r;
}

export async function removePhotoAction(photoId: string): Promise<Result> {
  if (!isUuid(photoId)) return bad;
  const supabase = await createClient();
  // Database rules only let people see and delete their own photos.
  const { data } = await supabase.from("photos").delete().eq("id", photoId).select("path").maybeSingle();
  if (data?.path) await supabase.storage.from("photos").remove([data.path]);
  revalidatePath("/profile");
  return { ok: true, data: undefined };
}

export async function submitSelfieAction(path: string) {
  if (typeof path !== "string" || path.length > 200) return bad;
  const r = await rpc<null>("submit_selfie", { p_path: path });
  if (r.ok) revalidatePath("/profile");
  return r;
}

// ── Safety ──
const reasons = ["fake", "harassment", "inappropriate", "scam", "underage", "other"];

export async function reportAction(reportedId: string, reason: string, details: string, alsoBlock: boolean): Promise<Result> {
  if (!isUuid(reportedId) || !reasons.includes(reason)) return bad;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const me = auth?.claims?.sub;
  if (!me) return { ok: false, code: "not_signed_in", error: friendlyError("not_signed_in") };

  const { error } = await supabase
    .from("reports")
    .insert({ reporter_id: me, reported_id: reportedId, reason, details: String(details ?? "").slice(0, 500) || null });
  if (error) return { ok: false, code: "unknown", error: "Couldn't send the report. Please try again." };
  if (alsoBlock) await blockAction(reportedId);
  return { ok: true, data: undefined };
}

export async function blockAction(blockedId: string): Promise<Result> {
  if (!isUuid(blockedId)) return bad;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const me = auth?.claims?.sub;
  if (!me) return { ok: false, code: "not_signed_in", error: friendlyError("not_signed_in") };
  const { error } = await supabase.from("blocks").upsert({ blocker_id: me, blocked_id: blockedId }, { ignoreDuplicates: true });
  if (error) return { ok: false, code: "unknown", error: "Couldn't block. Please try again." };
  revalidatePath("/chat");
  revalidatePath("/matches");
  return { ok: true, data: undefined };
}
