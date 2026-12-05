import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/session";
import Form from "@/components/Form";
import LoginFields from "@/components/LoginFields";
import SubmitButton from "@/components/SubmitButton";
import { hasSupabase } from "@/lib/supabase";
import { t } from "@/lib/strings";
import { signIn } from "../actions";

export const metadata: Metadata = {
  title: "Admin login",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  if (hasSupabase) {
    const supabase = await createSessionClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect("/admin");
  }
  const error = sp.error;

  return (
    <div className="mx-auto max-w-sm px-5 py-12">
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Admin login</h1>
      <p className="mb-6 mt-2 text-muted">Only for the PhoneChowk team.</p>

      {!hasSupabase && (
        <p role="alert" className="mb-4 rounded-xl border border-dashed border-brand bg-soft p-4 font-semibold">
          Supabase is not connected yet. Add the environment variables first.
        </p>
      )}
      {error && hasSupabase && (
        <p role="alert" className="mb-4 rounded-xl border border-line bg-surface p-4 font-semibold">
          Wrong email or password.
        </p>
      )}

      <Form action={signIn} className="grid gap-4">
        <LoginFields />
        <SubmitButton pendingText={t.shop.saving}>{t.shop.logIn}</SubmitButton>
      </Form>
    </div>
  );
}
