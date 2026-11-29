import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkKhaltiPayment } from "@/lib/payments/khalti";

// Khalti sends the user here after paying. We confirm with Khalti's lookup API before giving anything.
export async function GET(request: NextRequest) {
  const back = (status: string) => NextResponse.redirect(new URL(`/premium?status=${status}`, request.nextUrl.origin));
  const params = request.nextUrl.searchParams;
  const pidx = params.get("pidx");
  const paymentId = params.get("purchase_order_id");
  if (!pidx || !paymentId || !/^[0-9a-f-]{36}$/i.test(paymentId)) return back("failed");

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("payments")
    .select("id, amount, status, provider, provider_ref")
    .eq("id", paymentId)
    .maybeSingle();
  if (!payment || payment.provider !== "khalti") return back("failed");
  if (payment.status === "paid") return back("paid");
  if (payment.provider_ref !== pidx) return back("failed");

  const check = await checkKhaltiPayment(pidx, payment.amount);
  if (!check.paid) {
    if (params.get("status") === "User canceled") await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
    return back("failed");
  }

  const { error } = await admin.rpc("fulfill_payment", { p_payment: payment.id, p_ref: check.ref });
  return back(error ? "failed" : "paid");
}
