"use client";

import { useCallback, useRef, useState } from "react";
import { BUDGET_MAX, BUDGET_MIN, BUDGET_STEP } from "@/lib/requests";
import { t } from "@/lib/strings";

// A themed two-dot price slider (not the grey browser one) plus two typed boxes that stay in sync.
// Dots can be dragged, or moved with the arrow keys. 48px tap areas.
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const snap = (n: number) => Math.round(n / BUDGET_STEP) * BUDGET_STEP;
const fmtNum = (n: number) => n.toLocaleString("en-US");

export default function BudgetSlider({ idBase }: { idBase: string }) {
  const [lo, setLo] = useState(20000);
  const [hi, setHi] = useState(60000);
  const [loText, setLoText] = useState(fmtNum(20000));
  const [hiText, setHiText] = useState(fmtNum(60000));
  const track = useRef<HTMLDivElement>(null);

  // Curved scale: cheap prices get more room on the bar, so 20,000 and 60,000 are not squashed together.
  const pct = (v: number) => Math.sqrt((v - BUDGET_MIN) / (BUDGET_MAX - BUDGET_MIN)) * 100;
  const setLow = useCallback((v: number) => { const n = clamp(snap(v), BUDGET_MIN, hi - BUDGET_STEP); setLo(n); setLoText(fmtNum(n)); }, [hi]);
  const setHigh = useCallback((v: number) => { const n = clamp(snap(v), lo + BUDGET_STEP, BUDGET_MAX); setHi(n); setHiText(fmtNum(n)); }, [lo]);

  function fromPointer(e: React.PointerEvent): number {
    const r = track.current!.getBoundingClientRect();
    const p = clamp((e.clientX - r.left) / r.width, 0, 1);
    return BUDGET_MIN + p * p * (BUDGET_MAX - BUDGET_MIN);
  }
  // Click or tap anywhere on the bar: the nearest dot jumps there.
  function jump(e: React.PointerEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).hasAttribute("data-bar")) return;
    const v = fromPointer(e);
    (Math.abs(v - lo) <= Math.abs(v - hi) ? setLow : setHigh)(v);
  }
  function drag(which: "lo" | "hi") {
    return {
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); },
      onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        (which === "lo" ? setLow : setHigh)(fromPointer(e));
      },
    };
  }
  function keys(which: "lo" | "hi") {
    return (e: React.KeyboardEvent) => {
      const cur = which === "lo" ? lo : hi;
      const big = BUDGET_STEP * 10;
      const next = e.key === "ArrowRight" || e.key === "ArrowUp" ? cur + BUDGET_STEP
        : e.key === "ArrowLeft" || e.key === "ArrowDown" ? cur - BUDGET_STEP
        : e.key === "PageUp" ? cur + big : e.key === "PageDown" ? cur - big
        : e.key === "Home" ? BUDGET_MIN : e.key === "End" ? BUDGET_MAX : null;
      if (next === null) return;
      e.preventDefault();
      (which === "lo" ? setLow : setHigh)(next);
    };
  }
  function commit(which: "lo" | "hi", text: string) {
    const n = Number(text.replace(/[^0-9]/g, ""));
    if (!Number.isFinite(n) || n === 0) return which === "lo" ? setLoText(fmtNum(lo)) : setHiText(fmtNum(hi));
    (which === "lo" ? setLow : setHigh)(n);
    if (which === "lo" && n > hi - BUDGET_STEP) setLoText(fmtNum(clamp(snap(n), BUDGET_MIN, hi - BUDGET_STEP)));
    if (which === "hi" && n < lo + BUDGET_STEP) setHiText(fmtNum(clamp(snap(n), lo + BUDGET_STEP, BUDGET_MAX)));
  }

  const thumb = "absolute cursor-grab active:cursor-grabbing top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full outline-none focus-visible:[&>span]:ring-4 focus-visible:[&>span]:ring-[#FF8A3D]/50";
  const dot = "block h-7 w-7 rounded-full border-4 border-brand bg-white shadow";

  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="label">{t.request.budget}</legend>
      <input type="hidden" name="budget_min" value={lo} />
      <input type="hidden" name="budget_max" value={hi} />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor={`${idBase}-min`}>{t.request.budgetFrom}</label>
          <div className="flex min-h-12 items-center gap-2 rounded-[10px] border-[1.5px] border-line bg-bg px-3">
            <span aria-hidden="true" className="text-muted">Rs</span>
            <input
              id={`${idBase}-min`}
              inputMode="numeric"
              autoComplete="off"
              value={loText}
              onChange={(e) => setLoText(e.target.value.replace(/[^0-9,]/g, ""))}
              onBlur={(e) => commit("lo", e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit("lo", e.currentTarget.value); } }}
              className="w-full min-w-0 bg-transparent py-3 text-base outline-none"
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor={`${idBase}-max`}>{t.request.budgetTo}</label>
          <div className="flex min-h-12 items-center gap-2 rounded-[10px] border-[1.5px] border-line bg-bg px-3">
            <span aria-hidden="true" className="text-muted">Rs</span>
            <input
              id={`${idBase}-max`}
              inputMode="numeric"
              autoComplete="off"
              value={hiText}
              onChange={(e) => setHiText(e.target.value.replace(/[^0-9,]/g, ""))}
              onBlur={(e) => commit("hi", e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit("hi", e.currentTarget.value); } }}
              className="w-full min-w-0 bg-transparent py-3 text-base outline-none"
            />
          </div>
        </div>
      </div>

      <div className="px-6 pb-1 pt-3">
        <div ref={track} onPointerDown={jump} className="relative h-12 cursor-pointer">
          <div aria-hidden="true" data-bar className="absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-line" />
          <div aria-hidden="true" data-bar className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-brand" style={{ left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%` }} />
          <button
            type="button"
            role="slider"
            aria-label={t.request.budgetFrom}
            aria-valuemin={BUDGET_MIN}
            aria-valuemax={hi - BUDGET_STEP}
            aria-valuenow={lo}
            aria-valuetext={`Rs ${fmtNum(lo)}`}
            className={thumb}
            style={{ left: `${pct(lo)}%` }}
            onKeyDown={keys("lo")}
            {...drag("lo")}
          >
            <span className={dot} />
          </button>
          <button
            type="button"
            role="slider"
            aria-label={t.request.budgetTo}
            aria-valuemin={lo + BUDGET_STEP}
            aria-valuemax={BUDGET_MAX}
            aria-valuenow={hi}
            aria-valuetext={`Rs ${fmtNum(hi)}`}
            className={thumb}
            style={{ left: `${pct(hi)}%` }}
            onKeyDown={keys("hi")}
            {...drag("hi")}
          >
            <span className={dot} />
          </button>
        </div>
      </div>
      <p className="m-0 text-sm text-muted">{t.request.budgetNote}</p>
    </fieldset>
  );
}
