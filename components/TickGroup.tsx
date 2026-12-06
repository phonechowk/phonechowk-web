import type { Check } from "@/lib/phoneDetails";
import { CHECKS } from "@/lib/phoneDetails";
import { t } from "@/lib/strings";

// Tick marks a shop can switch on. Each one is a big tappable chip (works without JavaScript).
export default function TickGroup({ selected = [] }: { selected?: Check[] }) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="label">{t.details.ticks}</legend>
      <p className="m-0 mb-2 text-sm text-muted">{t.details.ticksHint}</p>
      <div className="flex flex-wrap gap-2">
        {CHECKS.map((c) => (
          <label key={c} className="relative cursor-pointer">
            <input type="checkbox" name="checks" value={c} defaultChecked={selected.includes(c)} className="peer sr-only" />
            <span className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-line bg-bg px-4 text-sm font-semibold peer-checked:border-brand peer-checked:bg-soft peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand [&>i]:peer-checked:border-brand [&>i]:peer-checked:bg-brand [&>i]:peer-checked:text-[#14181f]">
              <i aria-hidden="true" className="inline-flex h-5 w-5 items-center justify-center rounded-md border-2 border-line text-xs not-italic text-transparent">&#10003;</i>
              {t.details.checks[c]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
