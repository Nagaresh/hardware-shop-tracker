import { createClient } from '@supabase/supabase-js';

const env = import.meta.env || {};
const supabaseUrl = (env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (env.VITE_SUPABASE_ANON_KEY || '').trim();

const hasValidUrl =
  /^https?:\/\/.+/.test(supabaseUrl) && !supabaseUrl.includes('your-project-id');
const hasValidKey =
  supabaseAnonKey.length > 20 && !supabaseAnonKey.includes('your-supabase-anon-key');

export const isSupabaseConfigured = Boolean(hasValidUrl && hasValidKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
