import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import { LIMITE_RESULTADOS } from './busca-empresas';
import { buscarEmpresasOsm, usuarioAutenticado, type ResultadoBusca } from './busca-empresas.server';

const filtrosSchema = z.object({
  cidade: z.string().trim().min(2, 'Informe a cidade para pesquisar.').max(80),
  estado: z.string().trim().max(40),
  segmento: z.string().trim().max(60),
  nome: z.string().trim().max(80),
  limite: z.number().int().min(1).max(LIMITE_RESULTADOS),
});

// Pesquisa externa de empresas. Só responde a usuários autenticados no Supabase do projeto.
export const buscarEmpresasExternas = createServerFn({ method: 'POST' })
  .inputValidator((dados) => filtrosSchema.parse(dados))
  .handler(async ({ data }): Promise<ResultadoBusca> => {
    const autorizado = await usuarioAutenticado(getRequestHeader('authorization'));
    if (!autorizado) {
      return { ok: false, erro: 'Sua sessão expirou. Entre novamente para pesquisar.' };
    }
    const { limite, ...filtros } = data;
    return buscarEmpresasOsm(filtros, limite);
  });
