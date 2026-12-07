"use client";

// Opens the phone's print dialog. On a phone this also offers "Save as PDF".
export default function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn">
      {label}
    </button>
  );
}
