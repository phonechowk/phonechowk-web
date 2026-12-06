"use client";

import { useRef } from "react";
import SubmitButton from "@/components/SubmitButton";

// Delete button with a proper "are you sure?" box. Three ways out: hide instead, delete forever, or close.
export default function DeletePhone({
  id,
  name,
  hideAction,
  deleteAction,
  labels,
  fullWidth,
}: {
  id: string;
  name: string;
  hideAction: (fd: FormData) => void | Promise<void>;
  deleteAction: (fd: FormData) => void | Promise<void>;
  fullWidth?: boolean;
  labels: {
    open: string;
    title: string;
    body: string;
    hide: string;
    hideNote: string;
    del: string;
    close: string;
    cancel: string;
    working: string;
  };
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className={`inline-flex min-h-12 items-center justify-center rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 ${fullWidth ? "w-full" : ""}`}
      >
        {labels.open}
      </button>

      <dialog
        ref={ref}
        aria-labelledby={`del-${id}`}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close(); // tap on the dark area closes it
        }}
        className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-line bg-bg p-0 text-ink backdrop:bg-black/60"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id={`del-${id}`} className="m-0 text-xl font-extrabold">{labels.title}</h2>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label={labels.close}
              className="-mr-2 -mt-2 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl hover:bg-surface"
            >
              &times;
            </button>
          </div>
          <p className="m-0 mt-1 font-semibold">{name}</p>
          <p className="mb-4 mt-2 text-muted">{labels.body}</p>

          <div className="grid gap-3">
            <form action={hideAction} className="grid gap-1">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="status" value="draft" />
              <SubmitButton pendingText={labels.working} className="btn-ghost w-full">{labels.hide}</SubmitButton>
              <span className="text-xs text-muted">{labels.hideNote}</span>
            </form>
            <form action={deleteAction}>
              <input type="hidden" name="id" value={id} />
              <SubmitButton
                pendingText={labels.working}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-red-600 px-4 text-base font-bold text-white hover:bg-red-700"
              >
                {labels.del}
              </SubmitButton>
            </form>
            <button type="button" onClick={() => ref.current?.close()} className="min-h-12 font-semibold underline">
              {labels.cancel}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
