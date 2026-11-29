import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { friendlyError } from "@/lib/errors";
import { MAX_UPLOAD_BYTES, imageType, uploadPath, type Bucket } from "@/lib/uploads";

// Uploads a profile photo (?kind=photo) or a verification selfie (?kind=selfie) for the signed-in user.
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: friendlyError("not_signed_in") }, { status: 401 });

  const kind = request.nextUrl.searchParams.get("kind");
  if (kind !== "photo" && kind !== "selfie") return NextResponse.json({ error: "Unknown upload type." }, { status: 400 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a photo first." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Photos can be at most 5 MB." }, { status: 400 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = imageType(bytes);
  if (!ext) return NextResponse.json({ error: "Use a JPG, PNG or WebP photo." }, { status: 400 });

  const bucket: Bucket = kind === "photo" ? "photos" : "selfies";
  const relative = `${user.id}/${randomUUID()}.${ext}`;
  const full = uploadPath(bucket, relative);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes);

  try {
    if (kind === "photo") {
      await queryOne("select add_photo($1, $2)", [user.id, relative]);
    } else {
      await query("update profiles set selfie_path = $2, verification_status = 'pending' where id = $1 and not banned", [user.id, relative]);
    }
  } catch (e) {
    await unlink(full).catch(() => {});
    return NextResponse.json({ error: friendlyError(e instanceof Error ? e.message : "") }, { status: 400 });
  }

  revalidatePath("/profile");
  return NextResponse.json({ ok: true });
}
