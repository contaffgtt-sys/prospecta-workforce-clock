import { converterElementos, montarConsulta, type EmpresaExterna, type FiltrosBusca } from './busca-empresas';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './supabase-config';

// Servidores públicos do Overpass (OpenStreetMap). Tentados em ordem, um pedido por vez,
// para respeitar a política de uso: sem paralelismo e com identificação do aplicativo.
const SERVIDORES = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const IDENTIFICACAO = 'ProspectaPontoPro/1.0 (pesquisa de empresas; OpenStreetMap)';

export type ResultadoBusca =
  | { ok: true; resultados: EmpresaExterna[]; fonte: string }
  | { ok: false; erro: string };

/** Confirma no Supabase que o token pertence a um usuário autenticado. */
export async function usuarioAutenticado(cabecalho: string | undefined): Promise<boolean> {
  const token = cabecalho?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return false;
  try {
    const resposta = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!resposta.ok) return false;
    const usuario = (await resposta.json()) as { id?: unknown };
    return typeof usuario.id === 'string';
  } catch {
    return false;
  }
}

export async function buscarEmpresasOsm(filtros: FiltrosBusca, limite: number): Promise<ResultadoBusca> {
  let consulta: string;
  try {
    consulta = montarConsulta(filtros, limite);
  } catch (erro) {
    return { ok: false, erro: erro instanceof Error ? erro.message : 'Filtros inválidos.' };
  }

  for (const servidor of SERVIDORES) {
    try {
      const resposta = await fetch(servidor, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
          'User-Agent': IDENTIFICACAO,
        },
        body: new URLSearchParams({ data: consulta }),
        signal: AbortSignal.timeout(40000),
      });
      if (!resposta.ok) {
        console.error(`Overpass ${servidor} respondeu ${resposta.status}`);
        continue;
      }
      const texto = await resposta.text();
      let dados: { elements?: unknown; remark?: unknown };
      try {
        dados = JSON.parse(texto) as { elements?: unknown; remark?: unknown };
      } catch {
        console.error(`Overpass ${servidor} devolveu uma resposta que não é JSON`);
        continue;
      }
      if (!Array.isArray(dados.elements)) continue;
      // Sem resultados e com aviso do servidor (tempo esgotado): tenta o próximo.
      if (dados.elements.length === 0 && typeof dados.remark === 'string') {
        console.error(`Overpass ${servidor}: ${dados.remark}`);
        continue;
      }
      return { ok: true, resultados: converterElementos(dados.elements, filtros), fonte: 'OpenStreetMap' };
    } catch (erro) {
      console.error(`Overpass ${servidor} falhou`, erro);
    }
  }

  return {
    ok: false,
    erro: 'A fonte pública de empresas (OpenStreetMap) está indisponível ou sobrecarregada. Tente novamente em instantes.',
  };
}
