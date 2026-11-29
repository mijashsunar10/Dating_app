import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkEsewaPayment, readEsewaResult } from "@/lib/payments/esewa";

// eSewa sends the user here after paying. We trust nothing in the URL until eSewa's status API confirms it.
export async function GET(request: NextRequest) {
  const back = (status: string) => NextResponse.redirect(new URL(`/premium?status=${status}`, request.nextUrl.origin));

  const result = readEsewaResult(request.nextUrl.searchParams.get("data"));
  if (!result || result.status !== "COMPLETE") return back("failed");

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("payments")
    .select("id, amount, status, provider")
    .eq("id", result.transaction_uuid)
    .maybeSingle();
  if (!payment || payment.provider !== "esewa") return back("failed");
  if (payment.status === "paid") return back("paid");

  const check = await checkEsewaPayment(payment.id, payment.amount);
  if (!check.paid) return back("failed");

  const { error } = await admin.rpc("fulfill_payment", { p_payment: payment.id, p_ref: check.ref || result.transaction_code });
  return back(error ? "failed" : "paid");
}
