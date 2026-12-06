import { getCurrentUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import ResendButton from "./resend-button";

// Shown at the top of every app page until the person confirms their email.
export default async function EmailBanner() {
  const user = await getCurrentUser();
  if (!user) return null;
  const row = await queryOne<{ ok: boolean }>("select email_verified_at is not null as ok from users where id = $1", [user.id]);
  if (!row || row.ok) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-amber-50 px-5 py-4 text-sm ring-1 ring-amber-200">
      <p className="text-plum-800">
        📧 Confirm your email to start liking and chatting. We sent a link to <span className="font-semibold">{user.email}</span>.
      </p>
      <ResendButton />
    </div>
  );
}
