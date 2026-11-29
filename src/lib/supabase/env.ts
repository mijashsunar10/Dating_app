export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

// Lets the site keep working (as a demo) before .env.local is filled in.
export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const notConfiguredMessage = "Login isn't set up yet. Add the Supabase keys to .env.local (see .env.example).";

// Only allow redirects to our own pages, never to another site.
export function safeNext(next: string | null | undefined, fallback = "/profile") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
