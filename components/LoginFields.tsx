import PasswordField from "@/components/PasswordField";
import { SUPPORT_WHATSAPP } from "@/lib/site";
import { t } from "@/lib/strings";

// The fields shared by the shop login and the admin login.
export default function LoginFields({ showForgot = false }: { showForgot?: boolean }) {
  const s = t.shop;
  const forgotHref = `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(s.forgotMessage)}`;
  return (
    <>
      <div data-field>
        <label className="label" htmlFor="email">{s.email}</label>
        <input id="email" name="email" type="email" autoComplete="username" required maxLength={200} data-error={s.emailMissing} className="field" />
      </div>
      <PasswordField label={s.password} errorText={s.passwordMissing} />
      <label className="flex min-h-12 cursor-pointer items-center gap-3 font-semibold">
        <input type="checkbox" name="keep" defaultChecked className="h-5 w-5 accent-[#FF8A3D]" />
        {s.keepSignedIn}
      </label>
      {showForgot && (
        <p className="m-0 text-sm">
          <a href={forgotHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline">
            {s.forgot}
          </a>
        </p>
      )}
    </>
  );
}
