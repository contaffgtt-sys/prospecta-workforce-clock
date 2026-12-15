import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { LIMITE_RESULTADOS } from '@/lib/busca-empresas';

// Configurações globais definidas pelo administrador (tabela configuracoes_plataforma).
export type ConfigPlataforma = {
  aviso_global: string;
  pesquisa_externa_ativa: boolean;
  limite_resultados_pesquisa: number;
};

// Valores usados enquanto a tabela ainda não existe no Supabase ou não pôde ser lida.
export const CONFIG_PADRAO: ConfigPlataforma = {
  aviso_global: '',
  pesquisa_externa_ativa: true,
  limite_resultados_pesquisa: LIMITE_RESULTADOS,
};

export const EVENTO_CONFIG = 'plataforma:atualizada';

export async function carregarConfigPlataforma(): Promise<{ config: ConfigPlataforma; disponivel: boolean }> {
  const { data, error } = await supabase
    .from('configuracoes_plataforma')
    .select('aviso_global, pesquisa_externa_ativa, limite_resultados_pesquisa')
    .maybeSingle();
  if (error || !data) return { config: CONFIG_PADRAO, disponivel: false };
  return { config: data as ConfigPlataforma, disponivel: true };
}

export function useConfigPlataforma(): ConfigPlataforma {
  const [config, setConfig] = useState<ConfigPlataforma>(CONFIG_PADRAO);

  useEffect(() => {
    let ativo = true;
    const carregar = () => {
      void carregarConfigPlataforma().then((r) => {
        if (ativo) setConfig(r.config);
      });
    };
    carregar();
    window.addEventListener(EVENTO_CONFIG, carregar);
    return () => {
      ativo = false;
      window.removeEventListener(EVENTO_CONFIG, carregar);
    };
  }, []);

  return config;
}
