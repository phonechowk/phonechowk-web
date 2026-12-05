"use client";

import { SUPPORT_WHATSAPP } from "@/lib/site";
import { fmt, t } from "@/lib/strings";

// "Forgot password" opens WhatsApp with a ready message.
// If the shopkeeper already typed their email in the login box, it is filled in for them.
function url(email: string) {
  const text = fmt(t.shop.forgotMessage, { email: email.trim() });
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

export default function ForgotLink() {
  return (
    <a
      href={url("")}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-link underline"
      onClick={(e) => {
        const typed = (document.getElementById("email") as HTMLInputElement | null)?.value ?? "";
        e.currentTarget.href = url(typed); // updated just before the link opens
      }}
    >
      {t.shop.forgot}
    </a>
  );
}
