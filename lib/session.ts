import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

// A Supabase client that acts AS THE LOGGED-IN PERSON (their login is kept in cookies).
// Row Level Security in the database then decides what that person may read or change,
// so even a bug in this code cannot give an ordinary user admin powers.
// It uses only the public key. Use it in server code only (pages, server actions).
export async function createSessionClient(opts?: { browserSession?: boolean }) {
  const cookieStore = await cookies();
  // "Keep me signed in" unticked: the login cookie ends when the browser is closed.
  const browserSession = opts?.browserSession ?? cookieStore.get("pc-session")?.value === "browser";
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(list: { name: string; value: string; options: CookieOptions }[]) {
          try {
            list.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, browserSession ? { ...options, maxAge: undefined, expires: undefined } : options),
            );
          } catch {
            // Called from a page (not an action): the middleware refreshes the cookies instead.
          }
        },
      },
    },
  );
}
