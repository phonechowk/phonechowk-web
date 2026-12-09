"use client";

import { useEffect, useRef, useState } from "react";
import { fmt, t } from "@/lib/strings";

// Photo picker for shops on slow phones and slow data.
// Each chosen photo is shrunk and re-saved as a small JPEG in the browser BEFORE upload,
// so a 6 MB camera photo becomes roughly 150 to 300 KB.
// The small files are placed into the form's real file field, so the form posts them normally.

type Existing = { id: string; url: string };

async function shrink(file: File, maxEdge: number, maxBytes: number, square = false): Promise<File> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    // Square mode (logos): cut the biggest centered square out of the photo first.
    const side = Math.min(bmp.width, bmp.height);
    const sx = square ? Math.floor((bmp.width - side) / 2) : 0;
    const sy = square ? Math.floor((bmp.height - side) / 2) : 0;
    const sw = square ? side : bmp.width;
    const sh = square ? side : bmp.height;
    const scale = Math.min(1, maxEdge / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * scale));
    const h = Math.max(1, Math.round(sh * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
    bmp.close();
    let quality = 0.8;
    let blob: Blob | null = null;
    while (quality >= 0.4) {
      blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
      if (blob && blob.size <= maxBytes) break;
      quality -= 0.1;
    }
    if (!blob) return file;
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return file; // the server still checks size and type
  }
}

export default function ImagePicker({
  name,
  max,
  maxEdge = 1280,
  maxBytes = 500_000,
  existing = [],
  removeName = "remove",
  required = false,
  errorText,
  square = false,
  requiredOnIntent,
}: {
  name: string; // the form field name for new photos
  max: number;
  maxEdge?: number;
  maxBytes?: number;
  existing?: Existing[]; // photos already saved (edit page)
  removeName?: string; // checkbox field name for photos to delete
  required?: boolean;
  errorText?: string; // shown under the picker if a photo is missing
  square?: boolean; // crop every photo to a centered square (for logos)
  requiredOnIntent?: string; // a photo is only needed when this button is pressed (e.g. "publish"); a draft needs none
}) {
  const fileRef = useRef<HTMLInputElement>(null); // the real field that posts with the form
  const rootRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const kept = existing.length - removed.length;
  const room = max - kept - files.length;

  // Keep the real file field in step with our list.
  useEffect(() => {
    const el = fileRef.current;
    if (!el) return;
    const dt = new DataTransfer();
    files.forEach((f) => dt.items.add(f));
    el.files = dt.files;
  }, [files]);

  // Previews (and clean-up so the phone's memory is freed).
  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  // Do not let the form be sent while photos are still being prepared,
  // and (when asked) not without a photo, with a themed message instead of losing the form.
  const countRef = useRef(0);
  countRef.current = kept + files.length;
  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;
    const block = (e: Event) => {
      if (busyRef.current) e.preventDefault();
      // Which button was tapped? Our shared SubmitButton records it in a hidden field just before sending.
      const who = (e as SubmitEvent).submitter as HTMLButtonElement | null;
      const hidden = form.querySelector<HTMLInputElement>('input[data-submit-field="intent"]');
      const intent = hidden?.value || who?.value;
      if (requiredOnIntent && errorText && intent === requiredOnIntent && countRef.current === 0) {
        e.preventDefault();
        const root = rootRef.current;
        if (root && !root.querySelector("[data-photo-error]")) {
          const p = document.createElement("p");
          p.setAttribute("data-photo-error", "");
          p.setAttribute("role", "alert");
          p.className = "m-0 mt-2 text-sm font-semibold text-red-700 dark:text-red-400";
          p.textContent = errorText;
          root.appendChild(p);
        }
        rootRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };
    form.addEventListener("submit", block);
    return () => form.removeEventListener("submit", block);
  }, [requiredOnIntent, errorText]);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    rootRef.current?.querySelectorAll("[data-photo-error]").forEach((n) => n.remove());
    const picked = Array.from(e.target.files ?? []).slice(0, Math.max(0, room));
    e.target.value = ""; // allow picking the same photo again
    if (picked.length === 0) return;
    busyRef.current = true;
    setBusy(true);
    const small: File[] = [];
    for (const f of picked) small.push(await shrink(f, maxEdge, maxBytes, square));
    setFiles((cur) => [...cur, ...small].slice(0, max - kept));
    busyRef.current = false;
    setBusy(false);
  }

  const tile = "relative aspect-square overflow-hidden rounded-xl border border-line bg-soft";
  const smallBtn =
    "absolute right-1 top-1 inline-flex h-12 min-w-12 items-center justify-center rounded-full bg-black/70 px-3 text-sm font-bold text-white";

  return (
    <div ref={rootRef} data-field>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {existing.map((p) => {
          const gone = removed.includes(p.id);
          return (
            <div key={p.id} className={tile}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className={`h-full w-full object-cover ${gone ? "opacity-30" : ""}`} />
              {gone && <input type="hidden" name={removeName} value={p.id} />}
              <button
                type="button"
                className={smallBtn}
                onClick={() => setRemoved((r) => (gone ? r.filter((x) => x !== p.id) : [...r, p.id]))}
              >
                {gone ? t.shop.undoRemove : t.shop.removeExisting}
              </button>
            </div>
          );
        })}
        {previews.map((u, i) => (
          <div key={u} className={tile}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label={t.shop.removePhoto}
              className={smallBtn}
              onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}
            >
              &times;
            </button>
          </div>
        ))}
      </div>

      <input ref={fileRef} type="file" name={name} className="sr-only" tabIndex={-1} aria-hidden="true" />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className={`btn-ghost cursor-pointer ${room <= 0 || busy ? "pointer-events-none opacity-50" : ""}`}>
          {max === 1 ? t.shop.addPhoto : t.shop.addPhotos}
          <input
            type="file"
            accept="image/*"
            multiple={max > 1}
            required={required && kept + files.length === 0}
            data-error={errorText}
            className="sr-only"
            onChange={onPick}
            disabled={room <= 0 || busy}
          />
        </label>
        <p role="status" className="m-0 text-sm text-muted">
          {busy ? t.shop.working : fmt(t.shop.photosCount, { n: kept + files.length, max })}
        </p>
      </div>
    </div>
  );
}
