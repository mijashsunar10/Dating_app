import { NextResponse, type NextRequest } from "next/server";
import { query, queryOne } from "@/lib/db";
import { checkKhaltiPayment } from "@/lib/payments/khalti";

// Khalti sends the user here after paying. We confirm with Khalti's lookup API before giving anything.
export async function GET(request: NextRequest) {
  const back = (status: string) => NextResponse.redirect(new URL(`/premium?status=${status}`, request.nextUrl.origin));
  const params = request.nextUrl.searchParams;
  const pidx = params.get("pidx");
  const paymentId = params.get("purchase_order_id");
  if (!pidx || !paymentId || !/^[0-9a-f-]{36}$/i.test(paymentId)) return back("failed");

  const payment = await queryOne<{ id: string; amount: number; status: string; provider: string; provider_ref: string | null }>(
    "select id, amount, status, provider, provider_ref from payments where id = $1",
    [paymentId],
  );
  if (!payment || payment.provider !== "khalti") return back("failed");
  if (payment.status === "paid") return back("paid");
  if (payment.provider_ref !== pidx) return back("failed");

  const check = await checkKhaltiPayment(pidx, payment.amount);
  if (!check.paid) {
    if (params.get("status") === "User canceled") await query("update payments set status = 'failed' where id = $1", [payment.id]);
    return back("failed");
  }

  try {
    await queryOne("select fulfill_payment($1, $2)", [payment.id, check.ref]);
    return back("paid");
  } catch {
    return back("failed");
  }
}
