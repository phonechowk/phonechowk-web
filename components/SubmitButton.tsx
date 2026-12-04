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
      name={name}
      value={value}
      aria-disabled={pending}
      className={`${className} ${pending && !mine ? "opacity-50" : ""} ${mine ? "cursor-wait" : ""}`}
      onClick={(e) => {
        if (pending) return e.preventDefault();
        if (confirm && !window.confirm(confirm)) e.preventDefault();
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
