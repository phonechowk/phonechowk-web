import { cookies } from "next/headers";
import InstallApp from "./InstallApp";
import { t } from "@/lib/strings";

export default async function Footer() {
  const jar = await cookies();
  const signedIn = jar.getAll().some((c) => /^sb-.+-auth-token/.test(c.name));
  return (
    <footer className="border-t border-line py-7 text-sm text-muted">
      <div className="mx-auto max-w-[72rem] px-5">
        <p className="my-1.5">{t.footer.disclaimer}</p>
        <p className="my-1.5">
          <a className="text-ink underline" href="/">{t.footer.home}</a> &middot;{" "}
          <a className="text-ink underline" href="/saved">{t.saved.link}</a> &middot;{" "}
          <a className="text-ink underline" href="/terms">{t.footer.terms}</a> &middot;{" "}
          <a className="text-ink underline" href="/privacy">{t.footer.privacy}</a> &middot;{" "}
          <a className="text-ink underline" href={signedIn ? "/shop" : "/shop/login"}>{signedIn ? t.nav.myShop : t.nav.shopLogin}</a>
        </p>
        <p className="my-1.5">&copy; {new Date().getFullYear()} {t.footer.copyright}</p>
        <InstallApp />
      </div>
    </footer>
  );
}
