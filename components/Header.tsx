import Link from "next/link";
import { t } from "@/lib/strings";

export default function Header() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[60rem] flex-wrap items-center justify-between gap-3 px-5 py-4">
        {/* Plain <a>: "/" is the static landing page, not a Next.js route */}
        <a href="/" aria-label={t.nav.home}>
          <picture>
            <source srcSet="/phonechowk-header-dark.svg" media="(prefers-color-scheme: dark)" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/phonechowk-header-light.svg" alt="PhoneChowk" width={175} height={40} className="block h-10 w-auto" />
          </picture>
        </a>
        <nav className="flex items-center gap-2">
          <Link href="/phones" className="btn-ghost !px-4">
            {t.nav.browse}
          </Link>
          <a href="/#join" className="btn hidden sm:inline-flex">
            {t.nav.join}
          </a>
        </nav>
      </div>
    </header>
  );
}
