import { createClient } from "@supabase/supabase-js";

// A client with the SERVICE ROLE key. It skips all security rules, so it is used ONLY in
// server actions that first check the caller is an admin. Never import this in client code.
export function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
