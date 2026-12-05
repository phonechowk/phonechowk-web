import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Runs only on /admin and /shop pages. It keeps the login fresh (refreshes the session cookie),
// otherwise the admin would be logged out every hour.
export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(list: { name: string; value: string; options: CookieOptions }[]) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        const browserSession = request.cookies.get("pc-session")?.value === "browser";
        list.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, browserSession ? { ...options, maxAge: undefined, expires: undefined } : options),
        );
      },
    },
  });

  // getUser() checks the login with Supabase (it is not just read from the cookie).
  await supabase.auth.getUser();
  return response;
}

export const config = { matcher: ["/admin/:path*", "/shop/:path*"] };
