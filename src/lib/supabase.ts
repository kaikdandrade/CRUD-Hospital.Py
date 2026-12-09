import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawPublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ??
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ??
  '';

function hasValidSupabaseEnv(url: string, key: string): boolean {
  if (!url || !key) return false;
  if (
    url.includes('SEU-PROJETO.supabase.co') ||
    key.includes('SUA_CHAVE_AQUI') ||
    key.includes('SUA-ANON-PUBLIC-KEY')
  ) {
    return false;
  }
  return url.startsWith('http://') || url.startsWith('https://');
}

export const isSupabaseConfigured = hasValidSupabaseEnv(rawUrl, rawPublishableKey);

const FORCE_LOCAL_KEY = 'dev_hospital_force_local_mode';

export function isLocalDemoModeForced(): boolean {
  try {
    return globalThis.localStorage?.getItem(FORCE_LOCAL_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setLocalDemoModeForced(forced: boolean): void {
  try {
    if (forced) {
      globalThis.localStorage?.setItem(FORCE_LOCAL_KEY, 'true');
    } else {
      globalThis.localStorage?.removeItem(FORCE_LOCAL_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export const useSupabaseBackend = isSupabaseConfigured && !isLocalDemoModeForced();

export const supabase: SupabaseClient | null = useSupabaseBackend
  ? createClient(rawUrl, rawPublishableKey)
  : null;
