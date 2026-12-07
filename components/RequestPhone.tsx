"use client";

import { useEffect, useId, useRef, useState } from "react";
import BudgetSlider from "@/components/BudgetSlider";
import SelectField from "@/components/SelectField";
import { STORAGES } from "@/lib/requests";
import { REQUEST_DAYS } from "@/lib/format";
import { fmt, t } from "@/lib/strings";

type Options = { brands: { id: number; name: string }[]; cities: { id: number; name: string; slug: string }[] };
let cached: Options | null = null; // the lists are fetched once per visit

// "Can't find your phone?": a button that opens a pop-up (bottom sheet on phones) where a customer
// describes the phone they want, their budget and WhatsApp number. Admins see it in /admin/requests.
export default function RequestPhone({
  variant = "text",
  className = "",
  defaultModel = "",
}: {
  variant?: "icon" | "text" | "card";
  className?: string;
  defaultModel?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const uid = useId();
  const [opts, setOpts] = useState<Options | null>(cached);
  const [loadFailed, setLoadFailed] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [formKey, setFormKey] = useState(0);
  const [cityDefault, setCityDefault] = useState("");

  function open() {
    setSent(false);
    setErrs({});
    dialog.current?.showModal();
    if (!cached) {
      fetch("/api/request-options")
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad"))))
        .then((o: Options) => { cached = o; setOpts(o); })
        .catch(() => setLoadFailed(true));
    }
  }

  // Start on the area the visitor already chose on the phones page.
  useEffect(() => {
    if (!opts) return;
    try {
      const saved = localStorage.getItem("pc-city") ?? "";
      const c = opts.cities.find((x) => x.slug === saved);
      setCityDefault(c ? String(c.id) : "");
    } catch {
      /* no storage: start on "any area" */
    }
  }, [opts]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const model = String(fd.get("model") ?? "").trim();
    const whatsapp = String(fd.get("whatsapp") ?? "").replace(/[\s-]/g, "").replace(/^\+?92/, "0");
    const next: Record<string, string> = {};
    if (model.length < 2) next.model = t.request.errModel;
    if (!/^03[0-9]{9}$/.test(whatsapp)) next.whatsapp = t.request.errWhatsapp;
    if (fd.get("consent") !== "on") next.consent = t.request.errConsent;
    setErrs(next);
    const first = Object.keys(next)[0];
    if (first) {
      (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    const num = (k: string) => (fd.get(k) ? Number(fd.get(k)) : null);
    setBusy(true);
    try {
      const res = await fetch("/api/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          whatsapp,
          consent: true,
          brandId: num("brand"),
          storageGb: num("storage"),
          cityId: num("city"),
          budgetMin: Number(fd.get("budget_min")),
          budgetMax: Number(fd.get("budget_max")),
          website: fd.get("website"),
        }),
      });
      if (res.ok) {
        setSent(true);
        setFormKey((k) => k + 1);
      } else {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setErrs({ form: body.error === "limit" ? t.request.errLimit : t.request.errFailed });
      }
    } catch {
      setErrs({ form: t.request.errFailed });
    }
    setBusy(false);
  }

  const bell = (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </svg>
  );

  const trigger =
    variant === "icon" ? (
      <button type="button" onClick={open} aria-label={t.request.open} title={t.request.open}
        className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-line text-ink hover:bg-surface ${className}`}>
        {bell}
      </button>
    ) : (
      <button type="button" onClick={open} className={`${variant === "card" ? "btn" : "btn-ghost !px-4"} ${className}`}>
        {t.request.open}
      </button>
    );

  const err = (k: string) => (errs[k] ? <p role="alert" className="m-0 mt-1 text-sm font-semibold text-red-700 dark:text-red-400">{errs[k]}</p> : null);
  const bad = (k: string) => (errs[k] ? "!border-red-600" : "");

  return (
    <>
      {trigger}
      <dialog
        ref={dialog}
        aria-labelledby={`${uid}-title`}
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-line bg-bg p-0 text-ink backdrop:bg-black/60 sm:m-auto sm:max-h-[90dvh] sm:max-w-lg sm:rounded-2xl"
      >
        <div className="grid gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id={`${uid}-title`} className="m-0 text-2xl font-extrabold leading-tight">{sent ? t.request.doneTitle : t.request.title}</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label={t.request.close}
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl text-muted">&times;</button>
          </div>

          {sent ? (
            <>
              <p className="m-0">{fmt(t.request.doneText, { days: REQUEST_DAYS })}</p>
              <button type="button" className="btn" onClick={() => dialog.current?.close()}>{t.request.done}</button>
            </>
          ) : loadFailed ? (
            <p role="alert" className="m-0">{t.request.errFailed}</p>
          ) : !opts ? (
            <p className="m-0 text-muted">{t.request.loading}</p>
          ) : (
            <form key={formKey} onSubmit={submit} noValidate className="grid gap-4">
              <p className="m-0 text-muted">{t.request.intro}</p>

              <SelectField name="brand" label={t.request.brand} options={[{ value: "", label: t.request.anyBrand }, ...opts.brands.map((b) => ({ value: String(b.id), label: b.name }))]} />

              <div data-field>
                <label className="label" htmlFor={`${uid}-model`}>{t.request.model}</label>
                <input id={`${uid}-model`} name="model" maxLength={60} autoComplete="off" defaultValue={defaultModel} aria-invalid={errs.model ? true : undefined}
                  className={`field ${bad("model")}`} />
                <p className="m-0 mt-1 text-sm text-muted">{t.request.modelHint}</p>
                {err("model")}
              </div>

              <SelectField name="storage" label={t.request.storage} options={[{ value: "", label: t.request.anyStorage }, ...STORAGES.map((s) => ({ value: String(s), label: s >= 1024 ? "1 TB" : `${s} GB` }))]} />

              <BudgetSlider idBase={uid} />

              <SelectField key={`c-${cityDefault}`} name="city" label={t.request.city} defaultValue={cityDefault}
                options={[{ value: "", label: t.request.anyCity }, ...opts.cities.map((c) => ({ value: String(c.id), label: c.name }))]} />

              <div data-field>
                <label className="label" htmlFor={`${uid}-wa`}>{t.request.whatsapp}</label>
                <input id={`${uid}-wa`} name="whatsapp" inputMode="tel" autoComplete="tel" placeholder="03XX XXXXXXX" maxLength={16}
                  aria-invalid={errs.whatsapp ? true : undefined} className={`field ${bad("whatsapp")}`} />
                <p className="m-0 mt-1 text-sm text-muted">{t.request.whatsappHint}</p>
                {err("whatsapp")}
              </div>

              {/* Bots fill this hidden box, people never see it */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
              </div>

              <div data-field>
                <label className="relative flex cursor-pointer items-start gap-3">
                  <input type="checkbox" name="consent" className="peer sr-only" />
                  <span aria-hidden="true" className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 border-line bg-bg text-sm text-transparent peer-checked:border-brand peer-checked:bg-brand peer-checked:text-[#14181f] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">&#10003;</span>
                  <span className="min-h-12 text-sm leading-snug">{t.request.consent}</span>
                </label>
                {err("consent")}
              </div>

              {err("form")}
              <button type="submit" className="btn" disabled={busy}>{busy ? t.request.sending : t.request.send}</button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
