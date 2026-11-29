import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

// Used in the browser for photo uploads and live chat. Every read and write is still checked by database rules.
export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}

export function photoUrl(path: string) {
  return `${supabaseUrl}/storage/v1/object/public/photos/${path}`;
}
