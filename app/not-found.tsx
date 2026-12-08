import Link from "next/link";
import { t } from "@/lib/strings";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[72rem] px-5 py-16 text-center">
      <h1 className="m-0 text-3xl font-extrabold">{t.errors.notFoundTitle}</h1>
      <p className="mb-6 mt-2 text-muted">{t.errors.notFoundBody}</p>
      <Link href="/phones" className="btn">{t.errors.notFoundCta}</Link>
    </div>
  );
}
