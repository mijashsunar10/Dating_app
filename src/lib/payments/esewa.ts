import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// eSewa ePay v2. Test mode uses eSewa's public test merchant, so no real money moves.
// Test login on the eSewa page: ID 9806800001, password Nepal@123, MPIN 1122, OTP 123456.
const live = process.env.ESEWA_ENV === "production";
const TEST_SECRET = "8gBm/:&EnhH.1/q"; // eSewa's published test secret for product code EPAYTEST

export const esewa = {
  live,
  productCode: process.env.ESEWA_PRODUCT_CODE || (live ? "" : "EPAYTEST"),
  secret: process.env.ESEWA_SECRET_KEY || (live ? "" : TEST_SECRET),
  formUrl: live ? "https://epay.esewa.com.np/api/epay/main/v2/form" : "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
  statusUrl: live ? "https://epay.esewa.com.np/api/epay/transaction/status/" : "https://rc.esewa.com.np/api/epay/transaction/status/",
};

export const esewaReady = Boolean(esewa.productCode && esewa.secret);

function sign(message: string) {
  return createHmac("sha256", esewa.secret).update(message).digest("base64");
}

// The fields for the form the browser posts to eSewa.
export function esewaForm(paymentId: string, amount: number, origin: string) {
  const total = String(amount);
  const fields: Record<string, string> = {
    amount: total,
    tax_amount: "0",
    product_service_charge: "0",
    product_delivery_charge: "0",
    total_amount: total,
    transaction_uuid: paymentId,
    product_code: esewa.productCode,
    success_url: `${origin}/payment/esewa/success`,
    failure_url: `${origin}/premium?status=failed`,
    signed_field_names: "total_amount,transaction_uuid,product_code",
  };
  fields.signature = sign(`total_amount=${total},transaction_uuid=${paymentId},product_code=${esewa.productCode}`);
  return { url: esewa.formUrl, fields };
}

export type EsewaResult = {
  transaction_code: string;
  status: string;
  total_amount: string;
  transaction_uuid: string;
  product_code: string;
  signed_field_names: string;
  signature: string;
};

// eSewa sends ?data=<base64 JSON> to success_url. Returns it only if eSewa's signature is valid.
export function readEsewaResult(data: string | null): EsewaResult | null {
  if (!data) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64").toString("utf8")) as Record<string, unknown>;
    const names = String(parsed.signed_field_names ?? "").split(",").filter(Boolean);
    if (!names.length) return null;
    const expected = Buffer.from(sign(names.map((n) => `${n}=${parsed[n] ?? ""}`).join(",")));
    const got = Buffer.from(String(parsed.signature ?? ""));
    if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
    return parsed as unknown as EsewaResult;
  } catch {
    return null;
  }
}

// Asks eSewa directly whether the payment really completed, for the amount we expect.
export async function checkEsewaPayment(paymentId: string, amount: number) {
  const url = `${esewa.statusUrl}?product_code=${encodeURIComponent(esewa.productCode)}&total_amount=${amount}&transaction_uuid=${encodeURIComponent(paymentId)}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return { paid: false as const };
  const body = (await res.json()) as { status?: string; ref_id?: string; total_amount?: string | number };
  const paidAmount = Number(String(body.total_amount ?? "").replace(/,/g, ""));
  return body.status === "COMPLETE" && paidAmount === amount
    ? { paid: true as const, ref: String(body.ref_id ?? "") }
    : { paid: false as const };
}
