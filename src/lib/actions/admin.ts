"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getAccount } from "@/lib/account";
import { createAdminClient } from "@/lib/supabase/admin";

// Every admin action checks again on the server that the caller is an admin.
async function adminClient() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in");
  const account = await getAccount();
  if (!account.is_admin) throw new Error("Not an admin");
  return createAdminClient();
}

const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

export async function reviewVerification(userId: string, approve: boolean) {
  if (!isUuid(userId)) return;
  const admin = await adminClient();
  await admin
    .from("profiles")
    .update({ verified: approve, verification_status: approve ? "approved" : "rejected" })
    .eq("id", userId);
  revalidatePath("/admin");
}

export async function resolveReport(reportId: number) {
  const admin = await adminClient();
  await admin.from("reports").update({ status: "resolved" }).eq("id", Number(reportId));
  revalidatePath("/admin");
}

export async function setBanned(userId: string, banned: boolean) {
  if (!isUuid(userId)) return;
  const admin = await adminClient();
  await admin.from("profiles").update({ banned }).eq("id", userId);
  revalidatePath("/admin");
}
