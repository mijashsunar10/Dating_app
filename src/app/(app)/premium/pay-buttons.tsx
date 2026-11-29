"use client";

import { useState, useTransition } from "react";
import { startCheckout } from "@/lib/actions/payments";
import type { ProductId } from "@/lib/catalog";

export default function PayButtons({ product, providers }: { product: ProductId; providers: { esewa: boolean; khalti: boolean } }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function pay(provider: "esewa" | "khalti") {
    start(async () => {
      const r = await startCheckout(product, provider);
      if (!r.ok) return setError(r.error);
      if (r.data.kind === "redirect") {
        window.location.assign(r.data.url);
        return;
      }
      // eSewa takes a signed form POST.
      const form = document.createElement("form");
      form.method = "POST";
      form.action = r.data.url;
      for (const [name, value] of Object.entries(r.data.fields)) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
      }
      document.body.appendChild(form);
      form.submit();
    });
  }

  return (
    <div className="mt-5 space-y-2">
      <button
        type="button"
        disabled={pending || !providers.esewa}
        onClick={() => pay("esewa")}
        className="w-full rounded-full bg-[#60bb46] px-5 py-3 text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-50"
      >
        {pending ? "Opening…" : "Pay with eSewa"}
      </button>
      <button
        type="button"
        disabled={pending || !providers.khalti}
        onClick={() => pay("khalti")}
        title={providers.khalti ? undefined : "Khalti isn't set up yet"}
        className="w-full rounded-full bg-[#5c2d91] px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
      >
        Pay with Khalti
      </button>
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
