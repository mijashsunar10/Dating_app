import { NextResponse, type NextRequest } from "next/server";
import { query, queryOne } from "@/lib/db";
import { tokenHash } from "@/lib/auth";

// The link from the sign-up email. Marks the email confirmed, then sends the person to their profile.
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const target = request.nextUrl.clone();
  target.search = "";

  const row = token
    ? await queryOne<{ user_id: string }>(
        "delete from email_verifications where token_hash = $1 and expires_at > now() returning user_id",
        [tokenHash(token)],
      )
    : null;
  if (!row) {
    target.pathname = "/profile";
    target.searchParams.set("email", "expired");
    return NextResponse.redirect(target);
  }
  await query("update users set email_verified_at = coalesce(email_verified_at, now()) where id = $1", [row.user_id]);
  target.pathname = "/profile";
  target.searchParams.set("email", "confirmed");
  return NextResponse.redirect(target);
}
