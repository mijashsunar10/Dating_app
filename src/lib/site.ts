import "server-only";
import { headers } from "next/headers";

// The site's public address, used in payment and email links. Set NEXT_PUBLIC_SITE_URL in production.
export async function siteOrigin() {
  return (process.env.NEXT_PUBLIC_SITE_URL || (await headers()).get("origin") || "http://localhost:3000").replace(/\/$/, "");
}
