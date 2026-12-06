"use client";

import { useActionState, useRef } from "react";
import SelectField from "@/components/SelectField";
import SubmitButton from "@/components/SubmitButton";
import { reportListing, type ReportState } from "@/app/phones/actions";

// "Report this listing": a small link that opens a box. Buyers need no account.
export default function ReportListing({ id }: { id: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<ReportState, FormData>(reportListing, { ok: false });
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="inline-flex min-h-12 items-center text-sm font-semibold text-muted underline">
        Report this listing
      </button>
      <dialog
        ref={ref}
        aria-labelledby="rep-title"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-line bg-bg p-0 text-ink backdrop:bg-black/60"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id="rep-title" className="m-0 text-xl font-extrabold">Report this listing</h2>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="-mr-2 -mt-2 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl hover:bg-surface">&times;</button>
          </div>
          {state.ok ? (
            <>
              <p role="status" className="mb-4 mt-3 rounded-xl border border-line bg-surface p-4 font-semibold">Thank you. We will check this listing.</p>
              <button type="button" onClick={() => ref.current?.close()} className="btn w-full">Close</button>
            </>
          ) : (
            <form action={action} className="mt-3 grid gap-3">
              <input type="hidden" name="id" value={id} />
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
              {state.err && (
                <p role="alert" className="m-0 rounded-xl border border-line bg-surface p-3 text-sm font-semibold">
                  {state.err === "bad" ? "Please choose a reason." : state.err === "limit" ? "Too many reports from this phone. Please try again later." : "Could not send. Please try again."}
                </p>
              )}
              <SelectField
                name="reason"
                label="What is wrong?"
                defaultValue=""
                options={[
                  { value: "", label: "Choose a reason" },
                  { value: "scam", label: "Looks fake or a scam" },
                  { value: "wrong_info", label: "Wrong price or details" },
                  { value: "sold", label: "Phone is already sold" },
                  { value: "photos", label: "Photos are not of this phone" },
                  { value: "other", label: "Something else" },
                ]}
              />
              <div>
                <label htmlFor="rep-details" className="mb-1 block font-semibold">Details (optional)</label>
                <textarea id="rep-details" name="details" rows={3} maxLength={500} className="field w-full" />
              </div>
              <div>
                <label htmlFor="rep-contact" className="mb-1 block font-semibold">Your phone number (optional)</label>
                <input id="rep-contact" name="contact" type="tel" inputMode="tel" maxLength={60} className="field w-full" />
              </div>
              <SubmitButton pendingText="Sending..." className="btn w-full">Send report</SubmitButton>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
