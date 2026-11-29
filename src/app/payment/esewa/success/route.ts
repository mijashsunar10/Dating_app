import { NextResponse, type NextRequest } from "next/server";
import { queryOne } from "@/lib/db";
import { checkEsewaPayment, readEsewaResult } from "@/lib/payments/esewa";

// eSewa sends the user here after paying. We trust nothing in the URL until eSewa's status API confirms it.
export async function GET(request: NextRequest) {
  const back = (status: string) => NextResponse.redirect(new URL(`/premium?status=${status}`, request.nextUrl.origin));

  const result = readEsewaResult(request.nextUrl.searchParams.get("data"));
  if (!result || result.status !== "COMPLETE") return back("failed");

  if (!/^[0-9a-f-]{36}$/i.test(result.transaction_uuid)) return back("failed");
  const payment = await queryOne<{ id: string; amount: number; status: string; provider: string }>(
    "select id, amount, status, provider from payments where id = $1",
    [result.transaction_uuid],
  );
  if (!payment || payment.provider !== "esewa") return back("failed");
  if (payment.status === "paid") return back("paid");

  const check = await checkEsewaPayment(payment.id, payment.amount);
  if (!check.paid) return back("failed");

  try {
    await queryOne("select fulfill_payment($1, $2)", [payment.id, check.ref || result.transaction_code]);
    return back("paid");
  } catch {
    return back("failed");
  }
}
