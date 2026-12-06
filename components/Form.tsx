"use client";

import type { FormEvent } from "react";
import UnsavedGuard from "@/components/UnsavedGuard";
import { t } from "@/lib/strings";

// A form that checks itself with PhoneChowk's own messages, instead of the grey browser bubble.
// Put data-error="..." on a field to give it its own message. The message appears right under
// the field, the field gets a red outline, and the page scrolls to the first problem.
// (The server checks everything again, so this is only for a friendlier experience.)
const MARK = "data-form-error";

function boxOf(el: Element): HTMLElement {
  return (el.closest("[data-field]") as HTMLElement | null) ?? (el.parentElement as HTMLElement);
}

function clearOne(el: Element) {
  const box = boxOf(el);
  box.querySelectorAll(`[${MARK}]`).forEach((n) => n.remove());
  box.querySelectorAll("[aria-invalid]").forEach((n) => n.removeAttribute("aria-invalid"));
}

export default function Form({
  action,
  className,
  warnUnsaved = false,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  className?: string;
  warnUnsaved?: boolean; // ask "Leave without saving?" when there are unsaved changes
  children: React.ReactNode;
}) {
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    form.querySelectorAll(`[${MARK}]`).forEach((n) => n.remove());
    form.querySelectorAll("[aria-invalid]").forEach((n) => n.removeAttribute("aria-invalid"));

    const bad = Array.from(form.elements).filter(
      (el): el is HTMLInputElement | HTMLTextAreaElement =>
        (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.willValidate && !el.validity.valid,
    );
    if (bad.length === 0) return; // all good: the form is sent

    e.preventDefault();
    let first: HTMLElement | null = null;
    for (const el of bad) {
      const box = boxOf(el);
      if (box.querySelector(`[${MARK}]`)) continue; // one message per field
      const v = el.validity;
      const msg =
        el.dataset.error ||
        (v.valueMissing ? t.form.required : v.rangeUnderflow || v.rangeOverflow ? t.form.range : t.form.invalid);
      const p = document.createElement("p");
      p.setAttribute(MARK, "");
      p.setAttribute("role", "alert");
      p.className = "m-0 mt-1 text-sm font-semibold text-red-700 dark:text-red-400";
      p.textContent = msg;
      box.appendChild(p);
      if (el.type !== "file") el.setAttribute("aria-invalid", "true");
      first ??= p;
    }
    first?.scrollIntoView({ block: "center", behavior: "smooth" });
    const firstEl = bad[0];
    if (firstEl.type !== "file") firstEl.focus({ preventScroll: true });
  }

  // As soon as someone fixes a field, its message goes away.
  function onChange(e: React.SyntheticEvent<HTMLFormElement>) {
    clearOne(e.target as Element);
  }

  return (
    <form action={action} noValidate onSubmit={onSubmit} onInput={onChange} onChange={onChange} className={className}>
      {warnUnsaved && <UnsavedGuard />}
      {children}
    </form>
  );
}
