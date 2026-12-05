"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fmt, t } from "@/lib/strings";

// Photos of one phone.
// 1) A strip you SWIPE sideways (up to 5 photos).
// 2) Tap a photo to open it full screen, where you can swipe between photos and ZOOM
//    (double-tap, the zoom button, or pinch). Zoomed photos can be dragged around.
export default function Gallery({ images, name }: { images: string[]; name: string }) {
  const g = t.listing.gallery;
  const stripRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);

  function onStripScroll() {
    const el = stripRef.current;
    const first = el?.children[0] as HTMLElement | undefined;
    if (!el || !first) return;
    const step = first.getBoundingClientRect().width + 12; // photo width + gap
    setCurrent(Math.min(images.length - 1, Math.max(0, Math.round(el.scrollLeft / step))));
  }

  // Arrow buttons (for computers; phones swipe).
  function step(dir: 1 | -1) {
    const el = stripRef.current;
    const first = el?.children[0] as HTMLElement | undefined;
    if (!el || !first) return;
    const w = first.getBoundingClientRect().width + 12;
    const next = Math.min(images.length - 1, Math.max(0, current + dir));
    el.scrollTo({ left: next * w, behavior: "smooth" });
  }
  const arrow =
    "absolute top-[calc(50%-1.5rem)] z-10 hidden h-12 w-12 items-center justify-center rounded-full bg-black/60 text-2xl font-bold text-white hover:bg-black/80 disabled:opacity-30 sm:inline-flex";

  return (
    <div>
      <div className="relative">
      {images.length > 1 && (
        <>
          <button type="button" onClick={() => step(-1)} disabled={current === 0} aria-label={g.prev} className={`${arrow} left-2`}>&lsaquo;</button>
          <button type="button" onClick={() => step(1)} disabled={current >= images.length - 1} aria-label={g.next} className={`${arrow} right-2`}>&rsaquo;</button>
        </>
      )}
      <div
        ref={stripRef}
        onScroll={onStripScroll}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2"
      >
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setViewer(i)}
            aria-label={fmt(g.open, { n: i + 1 })}
            className="relative aspect-square w-[92%] shrink-0 snap-center overflow-hidden rounded-2xl border border-line bg-soft sm:w-full"
          >
            {/* Plain <img> + lazy loading keeps the page light on slow mobile data */}
            {/* A soft blurred copy fills the empty space, so the whole phone shows with no harsh bars */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" aria-hidden="true" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={`${name}, ${fmt(g.photoOf, { n: i + 1, total: images.length })}`}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              className="relative h-full w-full object-contain"
            />
          </button>
        ))}
      </div>
      </div>

      {images.length > 1 && (
        <p role="status" className="m-0 mt-1 text-center text-sm font-semibold text-muted">
          {fmt(g.photoOf, { n: current + 1, total: images.length })}
        </p>
      )}

      {viewer !== null && (
        <Viewer
          images={images}
          name={name}
          start={viewer}
          onClose={() => setViewer(null)}
        />
      )}
    </div>
  );
}

function Viewer({
  images,
  name,
  start,
  onClose,
}: {
  images: string[];
  name: string;
  start: number;
  onClose: () => void;
}) {
  const g = t.listing.gallery;
  const rowRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);

  const goTo = useCallback(
    (i: number) => {
      const row = rowRef.current;
      if (!row) return;
      const next = Math.min(images.length - 1, Math.max(0, i));
      row.scrollTo({ left: next * row.clientWidth, behavior: "smooth" });
    },
    [images.length],
  );

  // Open on the tapped photo, lock page scrolling behind, focus the close button.
  useEffect(() => {
    const row = rowRef.current;
    if (row) row.scrollTo({ left: start * row.clientWidth, behavior: "instant" as ScrollBehavior });
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [start]);

  // Keyboard: Escape closes, arrows change photo.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") goTo(index + 1);
      if (e.key === "ArrowLeft") goTo(index - 1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, goTo, onClose]);

  // After zooming in, start in the middle of the photo.
  useEffect(() => {
    if (!zoomed) return;
    const slide = rowRef.current?.children[index] as HTMLElement | undefined;
    if (slide) {
      slide.scrollLeft = (slide.scrollWidth - slide.clientWidth) / 2;
      slide.scrollTop = (slide.scrollHeight - slide.clientHeight) / 2;
    }
  }, [zoomed, index]);

  function onRowScroll() {
    const row = rowRef.current;
    if (!row) return;
    const i = Math.round(row.scrollLeft / row.clientWidth);
    if (i !== index) {
      setIndex(i);
      setZoomed(false);
    }
  }

  const btn =
    "inline-flex h-12 min-w-12 items-center justify-center rounded-full bg-white/15 px-4 text-sm font-bold text-white hover:bg-white/25";

  return (
    <div role="dialog" aria-modal="true" aria-label={name} className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center justify-between gap-3 px-3 py-2 text-white">
        <p role="status" className="m-0 text-sm font-semibold">
          {fmt(g.photoOf, { n: index + 1, total: images.length })}
        </p>
        <button ref={closeRef} type="button" onClick={onClose} aria-label={g.close} className={btn}>
          &times;
        </button>
      </div>

      <div
        ref={rowRef}
        onScroll={onRowScroll}
        className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto"
      >
        {images.map((src, i) => (
          <div
            key={src}
            className="no-scrollbar flex h-full w-full shrink-0 snap-center overflow-auto touch-pan-x touch-pan-y touch-pinch-zoom"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={`${name}, ${fmt(g.photoOf, { n: i + 1, total: images.length })}`}
              draggable={false}
              onDoubleClick={() => i === index && setZoomed((z) => !z)}
              className={`m-auto select-none ${
                zoomed && i === index ? "max-w-none w-[250%]" : "max-h-full max-w-full object-contain"
              }`}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-3 px-3 py-3 text-white">
        {images.length > 1 && (
          <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label={g.prev} className={`${btn} disabled:opacity-30`}>
            &lsaquo;
          </button>
        )}
        <button type="button" onClick={() => setZoomed((z) => !z)} className={btn}>
          {zoomed ? g.zoomOut : g.zoomIn}
        </button>
        {images.length > 1 && (
          <button type="button" onClick={() => goTo(index + 1)} disabled={index === images.length - 1} aria-label={g.next} className={`${btn} disabled:opacity-30`}>
            &rsaquo;
          </button>
        )}
      </div>
      <p className="m-0 pb-3 text-center text-xs text-white/70">{g.hint}</p>
    </div>
  );
}
