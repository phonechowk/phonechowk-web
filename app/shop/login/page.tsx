import type { Metadata } from "next";
import Form from "@/components/Form";
import LoginFields from "@/components/LoginFields";
import SubmitButton from "@/components/SubmitButton";
import { shopSignIn } from "../actions";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/session";
import { hasSupabase } from "@/lib/supabase";
import { t } from "@/lib/strings";

export const metadata: Metadata = { title: "Shop login", robots: { index: false, follow: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ShopLogin({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  // Already signed in on this device? Go straight to the shop.
  if (hasSupabase) {
    const supabase = await createSessionClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect("/shop");
  }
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
        <LoginFields showForgot />
        <SubmitButton pendingText={s.saving}>{s.logIn}</SubmitButton>
      </Form>
      <p className="mt-6 text-sm text-muted">{s.needAccount}</p>
    </div>
  );
}
