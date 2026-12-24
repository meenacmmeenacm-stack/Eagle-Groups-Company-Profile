import { createClient } from '@supabase/supabase-js';

// Public project configuration. The publishable key is designed for browser
// use and is safe to ship in frontend code; Row Level Security protects data.
// Environment variables still take precedence so another Supabase project can
// be used without changing code.
const DEFAULT_SUPABASE_URL = 'https://sdlirghqmiimmifkbfiu.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_7KPkcobwlxG2IwmqaPiBxA_wMPFMTw4';

const envSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const envSupabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

const supabaseUrl =
  envSupabaseUrl && !envSupabaseUrl.includes('YOUR_PROJECT_ID')
    ? envSupabaseUrl
    : DEFAULT_SUPABASE_URL;
const supabasePublishableKey =
  envSupabaseKey && !envSupabaseKey.includes('YOUR_SUPABASE_ANON')
    ? envSupabaseKey
    : DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);
export { supabaseUrl, supabasePublishableKey };

/**
 * Browser Supabase client using ONLY the public publishable/anon key.
 * All privileged reads/writes and role checks (super_admin vs editor)
 * are strictly enforced by PostgreSQL Row Level Security policies.
 */
export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // Enabled so Supabase "Forgot password" recovery email links work on /admin
    detectSessionInUrl: true,
  },
});
