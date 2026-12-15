import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Mesmo projeto Supabase do repositório original (chave publicável, segura no navegador).
const supabaseUrl = 'https://neexvcumkcjoieofhcvy.supabase.co';
const supabaseAnonKey = 'sb_publishable_DdwGZLtrg1Ih82CnvSKFFA_av1f5WHM';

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
