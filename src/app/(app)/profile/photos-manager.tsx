"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { addPhotoAction, removePhotoAction } from "@/lib/actions/app";
import { createClient, photoUrl } from "@/lib/supabase/browser";
import { MAX_PHOTOS } from "@/lib/catalog";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function PhotosManager({ userId, photos }: { userId: string; photos: { id: string; path: string }[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function upload(file: File) {
    if (!TYPES.includes(file.type)) return setError("Use a JPG, PNG or WebP photo.");
    if (file.size > MAX_BYTES) return setError("Photos can be at most 5 MB.");
    setError(null);
    start(async () => {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const supabase = createClient();
      const { error: upErr } = await supabase.storage.from("photos").upload(path, file, { contentType: file.type });
      if (upErr) return setError("Upload failed. Please try again.");
      const r = await addPhotoAction(path);
      if (!r.ok) {
        await supabase.storage.from("photos").remove([path]);
        setError(r.error);
      }
    });
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {photos.map((p, i) => (
          <div key={p.id} className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-rose-100">
            <Image src={photoUrl(p.path)} alt={`Photo ${i + 1}`} fill sizes="160px" className="object-cover" />
            {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-plum-800">Main</span>}
            <button
              type="button"
              aria-label="Remove photo"
              disabled={pending}
              onClick={() => start(async () => void (await removePhotoAction(p.id)))}
              className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-sm text-plum-800 shadow"
            >
              ✕
            </button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button
            type="button"
            disabled={pending}
            onClick={() => input.current?.click()}
            className="grid aspect-[3/4] place-items-center rounded-2xl border-2 border-dashed border-rose-200 bg-rose-50/50 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
          >
            {pending ? "Uploading…" : "+ Add"}
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = "";
        }}
      />
      <p className="mt-2 text-xs text-plum-500">Up to {MAX_PHOTOS} photos, 5 MB each. The first one is your main photo.</p>
      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
    </div>
  );
}
