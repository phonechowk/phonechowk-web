import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Demo mode: with no Supabase keys the site shows sample listings from lib/seed.ts.
export const hasSupabase = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

// Only the public anon key is used here. Row Level Security in the database
// decides what this key can read or write.
export function getSupabase(): SupabaseClient | null {
  if (!hasSupabase) return null;
  if (!client) {
    client = createClient(url as string, anonKey as string, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export function listingImageUrl(path: string): string {
  return `${url}/storage/v1/object/public/listing-images/${path}`;
}
