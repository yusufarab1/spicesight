import { createClient } from "@supabase/supabase-js";

// True when running inside the Capacitor native shell (Android/iOS)
export const IS_NATIVE = typeof window !== "undefined" && !!window.Capacitor?.isNativePlatform?.();

// Native builds have no server of their own, so they call the deployed one.
export const apiUrl = (path) => (IS_NATIVE ? `https://spicesight.vercel.app${path}` : path);

// These two values are SAFE to have in frontend code (unlike the Gemini key):
// they're designed to be public. Data security comes from Row Level Security
// rules in the database, not from hiding these.
const SUPABASE_URL = "https://rvubqpalotjqbtwrifhn.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_H4QHaNUJxg9oVFPs7xnahg_nltUwi-i";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { flowType: "pkce", detectSessionInUrl: true },
});
