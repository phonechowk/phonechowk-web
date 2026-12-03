import type { Metadata } from "next";
import { hasSupabase } from "@/lib/supabase";
import { signIn } from "../actions";

export const metadata: Metadata = {
  title: "Admin login",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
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

      <form action={signIn} className="grid gap-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required maxLength={200} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={200} className="field" />
        </div>
        <button type="submit" className="btn">Log in</button>
      </form>
    </div>
  );
}
