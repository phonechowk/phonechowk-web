import { cookies } from "next/headers";
import Link from "next/link";
import RequestPhone from "@/components/RequestPhone";
import SavedLink from "@/components/SavedLink";
import { t } from "@/lib/strings";

export default async function Header() {
  // A Supabase login cookie means this device is signed in. (The page itself still checks the login for real.)
  const jar = await cookies();
  const signedIn = jar.getAll().some((c) => /^sb-.+-auth-token/.test(c.name));
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[72rem] flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
          {/* Plain <a>: "/" is the static landing page, not a Next.js route */}
          <a href="/" aria-label={t.nav.home}>
            <picture>
              <source srcSet="/phonechowk-header-dark.svg" media="(prefers-color-scheme: dark)" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/phonechowk-header-light.svg" alt="PhoneChowk" width={175} height={40} className="block h-10 w-auto" />
            </picture>
          </a>
          <div className="flex items-center gap-2 sm:hidden">
            <RequestPhone variant="icon" />
            <SavedLink />
          </div>
        </div>
        <nav className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
          <Link href="/phones" className="btn-ghost !px-4">
            {t.nav.browse}
          </Link>
          <Link href={signedIn ? "/shop" : "/shop/login"} className="btn-ghost !px-4 max-sm:!border-brand max-sm:!bg-brand max-sm:!text-[#14181f] sm:!px-4">
            {signedIn ? t.nav.myShop : t.nav.shopLogin}
          </Link>
          <RequestPhone variant="text" className="max-sm:hidden" />
          <a href="/#join" className="btn hidden sm:inline-flex !px-4">
            {t.nav.join}
          </a>
          <SavedLink className="max-sm:hidden" />
        </nav>
      </div>
    </header>
  );
}
