import { createClient, SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://jldxkqbkvfgzaolqjrom.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_q5Kifw-Fh509sLyuFLXWOg_3yVEJpt5';

function sanitizeSupabaseUrl(rawUrl: unknown): string {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return DEFAULT_SUPABASE_URL;
  }
  let url = rawUrl.trim();
  // Extrai URL se veio formatada como Markdown [https://...](https://...)
  const mdMatch = url.match(/\((https?:\/\/[^\s\)]+)\)/) || url.match(/\[(https?:\/\/[^\]]+)\]/);
  if (mdMatch) {
    url = mdMatch[1];
  }
  // Remove aspas que possam ter vindo de variáveis de ambiente mal-escapadas
  url = url.replace(/^["'`]+|["'`]+$/g, '').trim();

  // Se não começa com protocolo HTTP/HTTPS válido ou é inválida, usa a URL oficial do projeto
  if (!/^https?:\/\//i.test(url)) {
    return DEFAULT_SUPABASE_URL;
  }

  try {
    new URL(url);
    return url;
  } catch {
    return DEFAULT_SUPABASE_URL;
  }
}

function sanitizeSupabaseKey(rawKey: unknown): string {
  if (!rawKey || typeof rawKey !== 'string') {
    return DEFAULT_SUPABASE_ANON_KEY;
  }
  const key = rawKey.trim().replace(/^["'`]+|["'`]+$/g, '').trim();
  return key.length > 5 ? key : DEFAULT_SUPABASE_ANON_KEY;
}

const rawEnvUrl = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_URL : undefined;
const rawEnvKey = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_ANON_KEY : undefined;

const supabaseUrl = sanitizeSupabaseUrl(rawEnvUrl);
const supabaseAnonKey = sanitizeSupabaseKey(rawEnvKey);

let clientInstance: SupabaseClient;

try {
  clientInstance = createClient(supabaseUrl, supabaseAnonKey);
} catch (err) {
  console.warn('[Supabase] Falha na inicialização com URL personalizada. Usando configuração padrão.', err);
  clientInstance = createClient(DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_ANON_KEY);
}

export const supabase = clientInstance;
export default supabase;
