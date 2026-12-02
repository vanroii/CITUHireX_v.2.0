import { createBrowserClient } from '@supabase/ssr';

let client;
export function supabase() {
  if (!client) {
    client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }
  return client;
}

// Unwraps a Supabase response: returns data or throws the error.
export function ok(res) {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}
