import type { Metadata } from "next";
import Form from "@/components/Form";
import SubmitButton from "@/components/SubmitButton";
import { shopSignIn } from "../actions";
import { hasSupabase } from "@/lib/supabase";
import { t } from "@/lib/strings";

export const metadata: Metadata = { title: "Shop login", robots: { index: false, follow: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ShopLogin({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const s = t.shop;
  return (
    <div className="mx-auto max-w-sm px-5 py-12">
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">{s.loginTitle}</h1>
      <p className="mb-6 mt-2 text-muted">{s.loginSub}</p>
      {!hasSupabase && (
        <p role="alert" className="mb-4 rounded-xl border border-dashed border-brand bg-soft p-4 font-semibold">{s.loginSetup}</p>
      )}
      {sp.error && hasSupabase && (
        <p role="alert" className="mb-4 rounded-xl border border-line bg-surface p-4 font-semibold">{s.loginError}</p>
      )}
      <Form action={shopSignIn} className="grid gap-4">
        <div>
          <label className="label" htmlFor="email">{s.email}</label>
          <input id="email" name="email" type="email" autoComplete="username" required maxLength={200} data-error={s.emailMissing} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="password">{s.password}</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={200} data-error={s.passwordMissing} className="field" />
        </div>
        <SubmitButton pendingText={s.saving}>{s.logIn}</SubmitButton>
      </Form>
      <p className="mt-6 text-sm text-muted">{s.needAccount}</p>
    </div>
  );
}
