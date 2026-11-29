import "server-only";

// Khalti ePayment (KPG-2). For testing, get a secret key from https://test-admin.khalti.com.
const live = process.env.KHALTI_ENV === "production";
const base = live ? "https://khalti.com/api/v2" : "https://dev.khalti.com/api/v2";
const secret = process.env.KHALTI_SECRET_KEY ?? "";

export const khaltiReady = Boolean(secret);

async function call<T>(path: string, body: unknown): Promise<T | null> {
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { Authorization: `Key ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

// Starts a payment and returns the Khalti page to send the user to.
export async function startKhaltiPayment(paymentId: string, amount: number, name: string, origin: string) {
  return call<{ pidx: string; payment_url: string }>("/epayment/initiate/", {
    return_url: `${origin}/payment/khalti/return`,
    website_url: origin,
    amount: amount * 100, // paisa
    purchase_order_id: paymentId,
    purchase_order_name: name,
  });
}

// Asks Khalti directly whether the payment completed, for the amount we expect.
export async function checkKhaltiPayment(pidx: string, amount: number) {
  const body = await call<{ status?: string; total_amount?: number; transaction_id?: string }>("/epayment/lookup/", { pidx });
  return body?.status === "Completed" && body.total_amount === amount * 100
    ? { paid: true as const, ref: String(body.transaction_id ?? pidx) }
    : { paid: false as const };
}
