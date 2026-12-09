"use client";

import Form from "@/components/Form";
import { useActionState, useState } from "react";
import SubmitButton from "@/components/SubmitButton";
import { shopLogin, type LoginState } from "@/app/admin/(panel)/logins/actions";

const ERRORS: Record<string, string> = {
  nokey: "The server key is not set yet. Add SUPABASE_SERVICE_ROLE_KEY in Vercel (see the steps I sent), then redeploy.",
  bad_email: "That email does not look right.",
  short_password: "A typed password needs at least 8 characters. Leave it empty to make a strong one.",
  nosql: "Run sql/009_revoke_sessions.sql in Supabase first, then try again.",
  exists: "This email already has a login. Use the Reset password tab.",
  notfound: "No login found for this email. Use the New login tab.",
  is_admin: "That is an admin account. Admin passwords are not reset here.",
  failed: "Could not save. Please try again.",
};

function intl(n: string) {
  const d = n.replace(/\D/g, "");
  return d.startsWith("0") ? `92${d.slice(1)}` : d;
}

export default function ShopLoginTool({ origin }: { origin: string }) {
  const [state, action] = useActionState<LoginState, FormData>(shopLogin, { ok: false });
  const [mode, setMode] = useState<"create" | "reset" | "logout">("create");
  const [wa, setWa] = useState("");
  const [copied, setCopied] = useState(false);

  const message = state.ok && state.mode !== "logout"
    ? `Assalam o Alaikum! Your PhoneChowk shop login is ready.\n\nLogin page: ${origin}/shop/login\nEmail: ${state.email}\nPassword: ${state.password}\n\nPlease keep this private.`
    : "";
  const waHref = `https://wa.me/${wa ? intl(wa) : ""}?text=${encodeURIComponent(message)}`;

  const tab = (m: "create" | "reset" | "logout", label: string) => (
    <button
      type="button"
      onClick={() => setMode(m)}
      aria-pressed={mode === m}
      className={`min-h-12 flex-1 rounded-full border-2 px-4 text-sm font-semibold ${mode === m ? "border-brand bg-soft" : "border-line"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="max-w-xl">
      <div className="flex gap-2 [&>button]:px-2">
        {tab("create", "New login")}
        {tab("reset", "Reset password")}
        {tab("logout", "Log out")}
      </div>

      <Form action={action} className="mt-4 grid gap-3">
        <input type="hidden" name="mode" value={mode} />
        {state.err && (
          <p role="alert" className="m-0 rounded-xl border border-line bg-surface p-3 font-semibold">{ERRORS[state.err]}</p>
        )}
        <div>
          <label htmlFor="sl-email" className="mb-1 block font-semibold">Shopkeeper email</label>
          <input id="sl-email" name="email" type="email" required autoComplete="off" maxLength={120} className="field w-full" />
        </div>
        {mode !== "logout" && (
        <div>
          <label htmlFor="sl-pass" className="mb-1 block font-semibold">Password (optional)</label>
          <input id="sl-pass" name="password" type="text" autoComplete="off" maxLength={72} placeholder="Leave empty to make a strong one" className="field w-full" />
        </div>
        )}
        {mode === "reset" && (
          <label className="flex min-h-12 items-center gap-3 font-semibold">
            <input type="checkbox" name="logout_all" defaultChecked className="h-5 w-5 accent-[#FF8A3D]" />
            Also log this shopkeeper out of all devices
          </label>
        )}
        {mode === "logout" && (
          <p className="m-0 text-sm text-muted">The shopkeeper is signed out on every phone and computer. They can log in again with their password.</p>
        )}
        {mode !== "logout" && (
        <div>
          <label htmlFor="sl-wa" className="mb-1 block font-semibold">Shopkeeper WhatsApp number (optional)</label>
          <input id="sl-wa" type="tel" inputMode="tel" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="03XXXXXXXXX" className="field w-full" />
          <p className="m-0 mt-1 text-xs text-muted">Only used to open WhatsApp with the message ready. It is not saved.</p>
        </div>
        )}
        <SubmitButton pendingText="Working..." className="btn w-full">{mode === "create" ? "Create login" : mode === "reset" ? "Set new password" : "Log out everywhere"}</SubmitButton>
      </Form>

      {state.ok && state.mode === "logout" && (
        <p role="status" className="mt-5 rounded-2xl border border-brand bg-soft p-4 font-bold">
          Done. {state.email} is signed out on all devices.
        </p>
      )}
      {state.ok && state.mode !== "logout" && (
        <div role="status" className="mt-5 rounded-2xl border border-brand bg-soft p-4">
          <p className="m-0 font-bold">{state.mode === "create" ? "Login created." : "Password changed."}{state.loggedOut ? " Signed out on all devices." : ""}</p>
          <p className="m-0 mt-2 text-sm">Email: <strong className="break-all">{state.email}</strong></p>
          <p className="m-0 text-sm">Password: <strong className="font-mono text-base">{state.password}</strong></p>
          <p className="m-0 mt-2 text-xs text-muted">Shown only now. We do not save it. Send it before you leave this page.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a className="btn-wa" href={waHref} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a>
            <button
              type="button"
              className="btn-ghost"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(message);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  /* ignore */
                }
              }}
            >
              {copied ? "Copied" : "Copy message"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
