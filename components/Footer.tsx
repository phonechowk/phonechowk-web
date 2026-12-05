import { t } from "@/lib/strings";

export default function Footer() {
  return (
    <footer className="border-t border-line py-7 text-sm text-muted">
      <div className="mx-auto max-w-[60rem] px-5">
        <p className="my-1.5">{t.footer.disclaimer}</p>
        <p className="my-1.5">
          <a className="text-ink underline" href="/">{t.footer.home}</a> &middot;{" "}
          <a className="text-ink underline" href="/terms">{t.footer.terms}</a> &middot;{" "}
          <a className="text-ink underline" href="/privacy">{t.footer.privacy}</a> &middot;{" "}
          <a className="text-ink underline" href="/shop/login">{t.nav.shopLogin}</a>
        </p>
        <p className="my-1.5">&copy; {new Date().getFullYear()} {t.footer.copyright}</p>
      </div>
    </footer>
  );
}
