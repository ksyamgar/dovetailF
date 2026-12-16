import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const isConfiguredUrl = Boolean(supabaseUrl && !supabaseUrl.includes('your-supabase'));
const validServiceKey =
  serviceRoleKey && !serviceRoleKey.includes('your-supabase') ? serviceRoleKey : '';
const validAnonKey =
  anonKey && !anonKey.includes('your-supabase') ? anonKey : '';

export const supabaseAdmin =
  isConfiguredUrl && (validServiceKey || validAnonKey)
    ? createClient(supabaseUrl, validServiceKey || validAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

export const hasSupabaseAdmin = Boolean(supabaseAdmin);
export const hasServiceRole = Boolean(isConfiguredUrl && validServiceKey);
