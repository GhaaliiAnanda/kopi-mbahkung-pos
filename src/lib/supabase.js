import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function validateSupabaseConfig(url, key) {
  if (!url || !key) {
    const missing = [];
    if (!url) missing.push('VITE_SUPABASE_URL');
    if (!key) missing.push('VITE_SUPABASE_ANON_KEY');
    return `Konfigurasi environment variable belum lengkap: ${missing.join(', ')}.`;
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return `Format VITE_SUPABASE_URL tidak valid (${url}). Gunakan URL polos seperti https://xxxx.supabase.co tanpa format Markdown atau tanda kurung.`;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return `Protokol VITE_SUPABASE_URL harus http:// atau https:// (saat ini: ${parsed.protocol}).`;
  }

  return null;
}

export const supabaseConfigError = validateSupabaseConfig(rawUrl, rawKey);

let client = null;
let runtimeInitError = null;

if (!supabaseConfigError) {
  try {
    client = createClient(rawUrl, rawKey);
  } catch (err) {
    runtimeInitError = err?.message || 'Gagal menginisialisasi koneksi Supabase.';
    console.error('Failed to initialize Supabase client:', err);
  }
} else {
  console.error(supabaseConfigError);
}

export const supabaseInitError = supabaseConfigError || runtimeInitError;
export const supabase = client;
