"use client";

import { useState } from "react";
import { discount, formatPkr } from "@/lib/format";
import { fmt, t } from "@/lib/strings";

// Price and "earlier price" side by side, with a live preview of what the buyer will see.
export default function PriceFields({ price, compare }: { price?: number | null; compare?: number | null }) {
  const s = t.shop;
  const [p, setP] = useState(price ? String(price) : "");
  const [c, setC] = useState(compare ? String(compare) : "");
  const info = Number(p) > 0 && Number(c) > 0 ? discount(Number(p), Number(c)) : null;
  const tooHigh = Number(p) > 0 && Number(c) > 0 && Number(c) <= Number(p);

  return (
    <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
      <div data-field>
        <label className="label" htmlFor="price">{s.price}</label>
        <input id="price" name="price" type="number" inputMode="numeric" required min={1} max={100000000}
          value={p} onChange={(e) => setP(e.target.value)} data-error={s.errors.ph_price} className="field" />
      </div>
      <div data-field>
        <label className="label" htmlFor="compare_price">{s.comparePrice}</label>
        <input id="compare_price" name="compare_price" type="number" inputMode="numeric" min={1} max={100000000}
          value={c} onChange={(e) => setC(e.target.value)} data-error={s.errors.ph_compare} className="field" />
      </div>
      <div className="sm:col-span-2" aria-live="polite">
        <p className="m-0 text-sm text-muted">{s.compareHint}</p>
        {info && (
          <p className="m-0 mt-2 rounded-xl border border-brand bg-soft p-3 text-sm font-semibold">
            {fmt(s.previewDiscount, { percent: info.percent, amount: formatPkr(info.saves) })}
          </p>
        )}
        {tooHigh && <p className="m-0 mt-2 text-sm font-semibold text-red-700 dark:text-red-400">{s.errors.ph_compare}</p>}
      </div>
    </div>
  );
}
