"use client";

import { useRef } from "react";
import SubmitButton from "@/components/SubmitButton";

// Admin: remove a listing, with a box that asks for a short reason first.
export default function RemoveListing({
  id,
  name,
  back,
  action,
  label = "Remove",
}: {
  id: string;
  name: string;
  back: string;
  action: (fd: FormData) => void | Promise<void>;
  label?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700">
        {label}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`rm-${id}`}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-line bg-bg p-0 text-ink backdrop:bg-black/60"
      >
        <form action={action} className="grid gap-3 p-5">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="back" value={back} />
          <div className="flex items-start justify-between gap-3">
            <h2 id={`rm-${id}`} className="m-0 text-xl font-extrabold">Remove this phone?</h2>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="-mr-2 -mt-2 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl hover:bg-surface">&times;</button>
          </div>
          <p className="m-0 font-semibold">{name}</p>
          <p className="m-0 text-sm text-muted">It disappears from the site now. The shop cannot bring it back. You can restore it later from the Removed tab.</p>
          <label htmlFor={`rr-${id}`} className="font-semibold">Reason (saved for your records)</label>
          <input id={`rr-${id}`} name="reason" maxLength={300} placeholder="For example: fake photos" className="field w-full" />
          <SubmitButton pendingText="Removing..." className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-red-600 px-4 text-base font-bold text-white hover:bg-red-700">
            Remove phone
          </SubmitButton>
          <button type="button" onClick={() => ref.current?.close()} className="min-h-12 font-semibold underline">Cancel</button>
        </form>
      </dialog>
    </>
  );
}
