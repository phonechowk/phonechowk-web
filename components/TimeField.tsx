"use client";

import { useEffect, useRef, useState } from "react";

// A themed time picker with sliding wheels: hours, minutes and AM/PM.
// Slide a wheel up or down (it snaps to a number), or tap a number.
// Posts "HH:MM" (24 hour) in a hidden field, or an empty value when no time is chosen.
// On phones it opens as a bottom sheet; on bigger screens as a small panel under the field.
const ITEM = 48; // height of one number, in pixels
const VIEW = 240; // height of a wheel (5 numbers)
const PAD = (VIEW - ITEM) / 2;

type Item<T> = { value: T; label: string };
const HOURS: Item<number>[] = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
const MINUTES: Item<number>[] = Array.from({ length: 60 }, (_, i) => ({ value: i, label: String(i).padStart(2, "0") }));
const PERIOD: Item<"AM" | "PM">[] = [
  { value: "AM", label: "AM" },
  { value: "PM", label: "PM" },
];

function parse(v?: string | null) {
  const mt = /^(\d{2}):(\d{2})$/.exec(v ?? "");
  if (!mt) return { set: false, h: 9, m: 0, ap: "AM" as const };
  const h24 = Number(mt[1]);
  return { set: true, h: ((h24 + 11) % 12) + 1, m: Number(mt[2]), ap: (h24 < 12 ? "AM" : "PM") as "AM" | "PM" };
}

function Wheel<T>({
  items,
  value,
  onChange,
  label,
  open,
  className = "",
}: {
  items: Item<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  open: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const index = Math.max(0, items.findIndex((i) => i.value === value));

  // Jump to the chosen number when the picker opens.
  useEffect(() => {
    if (open && ref.current) ref.current.scrollTop = index * ITEM;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Mouse wheel: one click = exactly one number. (A raw wheel click scrolls about 100px, which would skip 2 or 3.)
  const idxRef = useRef(index);
  idxRef.current = index;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = 0;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const now = Date.now();
      if (now - last < 90 || Math.abs(e.deltaY) < 4) return; // slow down touchpad streams
      last = now;
      const next = Math.min(items.length - 1, Math.max(0, idxRef.current + (e.deltaY > 0 ? 1 : -1)));
      idxRef.current = next;
      el!.scrollTo({ top: next * ITEM, behavior: "smooth" });
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [items.length]);

  function onScroll() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const i = Math.min(items.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM)));
      if (items[i].value !== value) onChange(items[i].value);
    }, 90);
  }

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      role="listbox"
      aria-label={label}
      tabIndex={0}
      style={{ height: VIEW, paddingTop: PAD, paddingBottom: PAD }}
      className={`no-scrollbar relative z-10 snap-y snap-mandatory overflow-y-auto overscroll-contain [mask-image:linear-gradient(transparent,black_28%,black_72%,transparent)] ${className}`}
    >
      {items.map((it, i) => (
        <button
          key={String(it.value)}
          type="button"
          role="option"
          aria-selected={i === index}
          tabIndex={-1}
          onClick={() => ref.current?.scrollTo({ top: i * ITEM, behavior: "smooth" })}
          style={{ height: ITEM }}
          className={`flex w-full snap-center items-center justify-center text-xl ${i === index ? "font-extrabold text-ink" : "font-medium text-muted"}`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

export default function TimeField({
  name,
  label,
  defaultValue,
  align = "left",
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
  align?: "left" | "right";
}) {
  const init = parse(defaultValue);
  const [isSet, setIsSet] = useState(init.set);
  const [h, setH] = useState(init.h);
  const [m, setM] = useState(init.m);
  const [ap, setAp] = useState<"AM" | "PM">(init.ap);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDetailsElement>(null);

  const h24 = (h % 12) + (ap === "PM" ? 12 : 0);
  const value = isSet ? `${String(h24).padStart(2, "0")}:${String(m).padStart(2, "0")}` : "";
  const shown = isSet ? `${h}:${String(m).padStart(2, "0")} ${ap}` : "Not set";

  useEffect(() => {
    const el = ref.current;
    function outside(e: PointerEvent) {
      if (el?.open && !el.contains(e.target as Node)) el.open = false;
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && el?.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const close = () => {
    if (ref.current) ref.current.open = false;
  };
  const pick = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setIsSet(true);
  };

  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={value} />
      <details ref={ref} className="group sm:relative" onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary
          aria-label={`${label}: ${shown}`}
          className="flex min-h-12 w-full cursor-pointer list-none items-center justify-between gap-2 rounded-[10px] border-[1.5px] border-line bg-bg px-3 text-base [&::-webkit-details-marker]:hidden"
        >
          <span className={isSet ? "" : "text-muted"}>{shown}</span>
          <span aria-hidden="true" className="text-xs">&#9662;</span>
        </summary>

        <div aria-hidden="true" className="fixed inset-0 z-30 bg-black/50 sm:hidden" onClick={close} />
        <div
          className={`fixed inset-x-0 bottom-0 z-40 border border-line bg-surface p-4 shadow-2xl max-sm:rounded-t-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:mt-2 sm:w-72 sm:rounded-2xl ${
            align === "right" ? "sm:right-0" : "sm:left-0"
          }`}
        >
          <p className="m-0 mb-2 text-base font-extrabold">{label}</p>
          <div className="relative flex items-center">
            {/* the highlighted row in the middle of the wheels */}
            <div
              aria-hidden="true"
              style={{ height: ITEM, top: PAD }}
              className="pointer-events-none absolute inset-x-0 z-0 rounded-xl border-y-2 border-brand bg-soft"
            />
            <Wheel items={HOURS} value={h} onChange={pick(setH)} label="Hour" open={open} className="flex-1" />
            <span aria-hidden="true" className="relative z-10 text-2xl font-extrabold">:</span>
            <Wheel items={MINUTES} value={m} onChange={pick(setM)} label="Minutes" open={open} className="flex-1" />
            <Wheel items={PERIOD} value={ap} onChange={pick(setAp)} label="AM or PM" open={open} className="w-20" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" className="btn-ghost" onClick={() => { setIsSet(false); close(); }}>Clear</button>
            <button type="button" className="btn" onClick={() => { setIsSet(true); close(); }}>Done</button>
          </div>
        </div>
      </details>
    </div>
  );
}
