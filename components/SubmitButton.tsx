"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";

// A submit button that SHOWS something happened: a spinner and a short "Working..." text,
// and it ignores extra taps while the request is running.
// With several buttons in one form (name + value), only the tapped one shows the spinner.
export default function SubmitButton({
  children,
  pendingText,
  className = "btn",
  name,
  value,
  confirm,
}: {
  children: React.ReactNode;
  pendingText: string;
  className?: string;
  name?: string;
  value?: string;
  confirm?: string; // ask "are you sure?" before sending
}) {
  const { pending, data } = useFormStatus();
  const btn = useRef<HTMLButtonElement>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const danger = className.includes("btn-danger");
  const mine = pending && (!name || data?.get(name) === value);
  function remember(form: HTMLFormElement | null) {
    if (form && name) {
      let h = form.querySelector<HTMLInputElement>(`input[data-submit-field="${name}"]`);
      if (!h) {
        h = document.createElement("input");
        h.type = "hidden";
        h.name = name;
        h.dataset.submitField = name;
        form.appendChild(h);
      }
      h.value = value ?? "";
    }
  }
  return (
    <>
    <button
      ref={btn}
      type="submit"
      aria-disabled={pending}
      className={`${className} ${pending && !mine ? "opacity-50" : ""} ${mine ? "cursor-wait" : ""}`}
      onClick={(e) => {
        if (pending) return e.preventDefault();
        if (confirm) {
          e.preventDefault();
          dlg.current?.showModal(); // themed "are you sure?" sheet, not the grey browser box
          return;
        }
        remember(e.currentTarget.form);
      }}
    >
      {mine ? (
        <span role="status" className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          {pendingText}
        </span>
      ) : (
        children
      )}
    </button>
    {confirm && (
      <dialog
        ref={dlg}
        aria-labelledby="confirm-title"
        className="m-0 mt-auto w-full max-w-none rounded-t-2xl border border-line bg-bg p-5 text-ink backdrop:bg-black/60 sm:m-auto sm:max-w-sm sm:rounded-2xl"
        onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }}
      >
        <p id="confirm-title" className="m-0 text-lg font-extrabold">{confirm}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" className="btn-ghost" onClick={() => dlg.current?.close()}>Cancel</button>
          <button
            type="button"
            className={danger ? "btn-danger" : "btn"}
            onClick={() => {
              dlg.current?.close();
              const form = btn.current?.form ?? null;
              remember(form);
              form?.requestSubmit(btn.current);
            }}
          >
            {danger ? "Yes, delete" : "Yes, continue"}
          </button>
        </div>
      </dialog>
    )}
    </>
  );
}
