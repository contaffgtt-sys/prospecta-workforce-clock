import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/lib/supabase-config';

const supabaseUrl = SUPABASE_URL;
const supabaseAnonKey = SUPABASE_PUBLISHABLE_KEY;

let cliente: SupabaseClient | undefined;

function obterCliente(): SupabaseClient {
  cliente ??= createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return cliente;
}

// Criado no primeiro uso: o servidor não pode abrir timers nem sessão ao carregar o módulo.
export const supabase = new Proxy({} as SupabaseClient, {
  get(_alvo, prop) {
    const real = obterCliente();
    const valor = Reflect.get(real, prop, real) as unknown;
    return typeof valor === 'function' ? valor.bind(real) : valor;
  },
});
