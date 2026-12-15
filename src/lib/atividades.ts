import { supabase } from '@/lib/supabase';

export type TipoAtividade = 'empresa' | 'lead' | 'status' | 'favorito' | 'pesquisa';

export type Atividade = {
  id: string;
  tipo: TipoAtividade;
  titulo: string;
  descricao: string | null;
  criado_em: string;
};

export async function registrarAtividade(
  tipo: TipoAtividade,
  titulo: string,
  descricao?: string
): Promise<void> {
  await supabase.from('atividades').insert({
    tipo,
    titulo,
    descricao: descricao ?? null,
  });
}

export async function registrarPesquisa(
  termo: string,
  resultados: number
): Promise<void> {
  await supabase.from('pesquisas').insert({ termo, resultados });
  await registrarAtividade('pesquisa', 'Pesquisa realizada', `${termo} (${resultados} resultados)`);
}
