import "server-only";
import path from "node:path";

// Uploaded photos and selfies live outside the code, in UPLOAD_DIR (default: ./uploads).
export const UPLOAD_ROOT = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "uploads");
export type Bucket = "photos" | "selfies";

// Resolves a stored path like "<userId>/<file>.jpg" inside a bucket, refusing anything that escapes it.
export function uploadPath(bucket: Bucket, relative: string) {
  const base = path.join(/* turbopackIgnore: true */ UPLOAD_ROOT, bucket);
  const full = path.resolve(/* turbopackIgnore: true */ base, relative);
  if (!full.startsWith(base + path.sep)) throw new Error("bad path");
  return full;
}

// Checks the file's first bytes, not just its name, so only real images are stored.
export function imageType(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
