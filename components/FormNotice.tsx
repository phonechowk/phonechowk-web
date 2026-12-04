import { fmt, t } from "@/lib/strings";

// Shows the message for an error code in the address (?err=...), in plain words.
// The technical detail (?d=...) is the database's own text; it helps us find the cause.
export default function FormNotice({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  if (typeof sp.err !== "string") return null;
  const errors = t.shop.errors as Record<string, string>;
  const text = errors[sp.err] ?? errors.failed;
  const detail = typeof sp.d === "string" ? sp.d.slice(0, 160) : null;
  return (
    <div role="alert" className="mb-4 rounded-xl border border-line bg-surface p-4">
      <p className="m-0 font-semibold">{text}</p>
      {detail && <p className="m-0 mt-2 break-words text-xs text-muted">{fmt(errors.technical, { detail })}</p>}
    </div>
  );
}
