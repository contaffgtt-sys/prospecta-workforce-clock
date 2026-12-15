/*
# Favoritos, pesquisas e atividades (etapa Dashboard)

1. Objetivo
   Suporte ao painel de estatísticas: leads favoritos, histórico de pesquisas
   realizadas e registro de atividades recentes — tudo por usuário, com RLS.

2. Alterações (todas aditivas, nada é removido)
   - `leads`: nova coluna `favorito boolean NOT NULL DEFAULT false`.
   - Nova tabela `pesquisas`
     - `id` (uuid, PK), `user_id` (uuid, not null, default auth.uid())
     - `termo` (text, not null) — filtros usados na pesquisa.
     - `resultados` (integer, not null default 0) — nº de empresas retornadas.
     - `criado_em` (timestamptz, default now()).
   - Nova tabela `atividades`
     - `id` (uuid, PK), `user_id` (uuid, not null, default auth.uid())
     - `tipo` (text, not null) — empresa | lead | status | favorito | pesquisa.
     - `titulo` (text, not null), `descricao` (text, null).
     - `criado_em` (timestamptz, default now()).

3. Segurança
   - RLS habilitado nas novas tabelas e política owner-scoped por verbo
     (SELECT/INSERT/UPDATE/DELETE) TO authenticated, como nas demais.
   - GRANTs explícitos para authenticated; índices em user_id e criado_em.

4. Notas
   - A coluna favorito em leads usa DEFAULT false: inserts existentes continuam válidos.
*/

ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS favorito boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.pesquisas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  termo text NOT NULL,
  resultados integer NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.atividades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  titulo text NOT NULL,
  descricao text,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pesquisas_user_id ON public.pesquisas(user_id);
CREATE INDEX IF NOT EXISTS idx_pesquisas_criado_em ON public.pesquisas(criado_em);
CREATE INDEX IF NOT EXISTS idx_atividades_user_id ON public.atividades(user_id);
CREATE INDEX IF NOT EXISTS idx_atividades_criado_em ON public.atividades(criado_em);

ALTER TABLE public.pesquisas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.atividades ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pesquisas TO authenticated;
GRANT SELECT, INSERT ON public.atividades TO authenticated;

DROP POLICY IF EXISTS "select_own" ON public.pesquisas;
CREATE POLICY "select_own" ON public.pesquisas FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.pesquisas;
CREATE POLICY "insert_own" ON public.pesquisas FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own" ON public.pesquisas;
CREATE POLICY "update_own" ON public.pesquisas FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.pesquisas;
CREATE POLICY "delete_own" ON public.pesquisas FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own" ON public.atividades;
CREATE POLICY "select_own" ON public.atividades FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.atividades;
CREATE POLICY "insert_own" ON public.atividades FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own" ON public.atividades;
CREATE POLICY "update_own" ON public.atividades FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.atividades;
CREATE POLICY "delete_own" ON public.atividades FOR DELETE TO authenticated USING (auth.uid() = user_id);
