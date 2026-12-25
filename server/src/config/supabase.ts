import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseAdminConfigured } from './env.js';

export const supabaseAdmin: SupabaseClient | null = isSupabaseAdminConfigured
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;
