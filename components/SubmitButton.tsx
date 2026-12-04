"use client";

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
  const mine = pending && (!name || data?.get(name) === value);
  return (
    <button
      type="submit"
      aria-disabled={pending}
      className={`${className} ${pending && !mine ? "opacity-50" : ""} ${mine ? "cursor-wait" : ""}`}
      onClick={(e) => {
        if (pending) return e.preventDefault();
        if (confirm && !window.confirm(confirm)) return e.preventDefault();
        // Remember WHICH button was tapped. (The browser's own button name/value is not passed on
        // reliably to server actions, so we copy it into a hidden field of the form.)
        const form = e.currentTarget.form;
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
  );
}
