import Link from "next/link";
import type { ReactNode } from "react";

// One tappable filter pill. It is a normal link, so it works without JavaScript,
// and it is styled by the PhoneChowk theme in light and dark mode.
export default function Pill({
  href,
  selected = false,
  removable = false,
  label,
  children,
}: {
  href: string;
  selected?: boolean;
  removable?: boolean;
  label?: string; // screen-reader text, e.g. "Remove filter: Apple"
  children: ReactNode;
}) {
  const tone = selected
    ? "border-brand bg-brand text-[#14181f]"
    : "border-line bg-bg text-ink hover:border-brand";
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      aria-label={label}
      className={`inline-flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-2 px-4 text-sm font-semibold no-underline ${tone}`}
    >
      {children}
      {removable && <span aria-hidden="true">&times;</span>}
    </Link>
  );
}
