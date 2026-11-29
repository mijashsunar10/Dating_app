import { readFile } from "node:fs/promises";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { uploadPath, type Bucket } from "@/lib/uploads";

const types: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Serves uploaded images. Profile photos are public; selfies only to their owner and admins.
export async function GET(_request: NextRequest, ctx: RouteContext<"/media/[...path]">) {
  const [bucket, ...rest] = (await ctx.params).path;
  if ((bucket !== "photos" && bucket !== "selfies") || rest.length !== 2) return new Response("Not found", { status: 404 });

  if (bucket === "selfies") {
    const user = await getCurrentUser();
    const owner = rest[0];
    const admin = user ? await queryOne<{ is_admin: boolean }>("select is_admin from profiles where id = $1", [user.id]) : null;
    if (!user || (user.id !== owner && !admin?.is_admin)) return new Response("Not found", { status: 404 });
  }

  try {
    const file = await readFile(uploadPath(bucket as Bucket, rest.join("/")));
    const ext = rest[1].split(".").pop() ?? "";
    return new Response(file, {
      headers: {
        "Content-Type": types[ext] ?? "application/octet-stream",
        "Cache-Control": bucket === "photos" ? "public, max-age=31536000, immutable" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
