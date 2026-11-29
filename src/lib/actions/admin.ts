"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";

// Every admin action checks again on the server that the caller is an admin.
async function requireAdmin() {
  const user = await getCurrentUser();
  const row = user ? await queryOne<{ is_admin: boolean }>("select is_admin from profiles where id = $1", [user.id]) : null;
  if (!row?.is_admin) throw new Error("Not an admin");
}

const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

export async function reviewVerification(userId: string, approve: boolean) {
  if (!isUuid(userId)) return;
  await requireAdmin();
  await query("update profiles set verified = $2, verification_status = $3 where id = $1", [userId, approve, approve ? "approved" : "rejected"]);
  revalidatePath("/admin");
}

export async function resolveReport(reportId: number) {
  await requireAdmin();
  await query("update reports set status = 'resolved' where id = $1", [Number(reportId)]);
  revalidatePath("/admin");
}

export async function setBanned(userId: string, banned: boolean) {
  if (!isUuid(userId)) return;
  await requireAdmin();
  await query("update profiles set banned = $2 where id = $1", [userId, banned]);
  if (banned) await query("delete from sessions where user_id = $1", [userId]);
  revalidatePath("/admin");
}
