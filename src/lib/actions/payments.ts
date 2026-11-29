"use server";

import { getCurrentUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { isProductId, products } from "@/lib/catalog";
import { siteOrigin } from "@/lib/site";
import { esewaForm, esewaReady } from "@/lib/payments/esewa";
import { khaltiReady, startKhaltiPayment } from "@/lib/payments/khalti";
import type { Result } from "./app";

export type Checkout = { kind: "form"; url: string; fields: Record<string, string> } | { kind: "redirect"; url: string };

const fail = (error: string): Result<never> => ({ ok: false, code: "payment", error });

// Records a pending payment with the price from our catalog (never from the browser), then hands off to eSewa or Khalti.
export async function startCheckout(productId: string, provider: string): Promise<Result<Checkout>> {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in again.");
  if (!isProductId(productId)) return fail("Unknown product.");
  if (provider !== "esewa" && provider !== "khalti") return fail("Unknown payment method.");
  if (provider === "esewa" && !esewaReady) return fail("eSewa isn't set up yet.");
  if (provider === "khalti" && !khaltiReady) return fail("Khalti isn't set up yet. Add KHALTI_SECRET_KEY to .env.local.");

  const product = products[productId];
  const payment = await queryOne<{ id: string }>(
    "insert into payments (user_id, provider, product, amount) values ($1, $2, $3, $4) returning id",
    [user.id, provider, productId, product.price],
  ).catch(() => null);
  if (!payment) return fail("Couldn't start the payment. Please try again.");

  const origin = await siteOrigin();
  if (provider === "esewa") {
    const { url, fields } = esewaForm(payment.id, product.price, origin);
    return { ok: true, data: { kind: "form", url, fields } };
  }

  const started = await startKhaltiPayment(payment.id, product.price, product.name, origin);
  if (!started) {
    await query("update payments set status = 'failed' where id = $1", [payment.id]);
    return fail("Khalti didn't accept the payment request. Please try again.");
  }
  // Remember Khalti's id so the return page can match it to this payment.
  await query("update payments set provider_ref = $2 where id = $1", [payment.id, started.pidx]);
  return { ok: true, data: { kind: "redirect", url: started.payment_url } };
}
