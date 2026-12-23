import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('YOUR_PROJECT_ID') &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON')
);

/**
 * Browser Supabase client using ONLY the public anon key.
 * All privileged reads/writes and role checks (super_admin vs editor)
 * are strictly enforced by PostgreSQL Row Level Security policies.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Enabled so Supabase "Forgot password" recovery email links work on /admin
        detectSessionInUrl: true,
      },
    })
  : null;
