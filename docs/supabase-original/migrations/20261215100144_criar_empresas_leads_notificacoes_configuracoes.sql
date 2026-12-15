/*
# Empresas, leads, notificações e configurações (escopo por usuário)

1. Objetivo
   Tabelas de dados operacionais do SaaS, todas pertencentes a um usuário
   (proprietário), com isolamento garantido por RLS.

2. Novas tabelas
   - `empresas`
     - `id` (uuid, PK)
     - `user_id` (uuid, not null, default auth.uid()) — proprietário.
     - `nome`, `setor`, `cidade`, `estado`, `porte` (text)
     - `site` (text), `observacoes` (text)
     - `score` (integer, default 0) — pontuação de aderência.
     - `criado_em` (timestamptz, default now())
   - `leads`
     - `id` (uuid, PK)
     - `user_id` (uuid, not null, default auth.uid()) — proprietário.
     - `empresa_id` (uuid, null, references empresas ON DELETE SET NULL) — empresa relacionada.
     - `nome` (text, not null), `cargo`, `email`, `telefone` (text)
     - `canal` (text, default 'email') — canal de contato preferido.
     - `status` (text, default 'novo') — novo | qualificado | negociacao | proposta | ganho | perdido.
     - `observacoes` (text)
     - `criado_em` (timestamptz, default now())
   - `notificacoes`
     - `id` (uuid, PK)
     - `user_id` (uuid, not null, default auth.uid()) — proprietário.
     - `titulo` (text, not null), `mensagem` (text, not null)
     - `tipo` (text, default 'sistema') — sistema | lead | alerta.
     - `lida` (boolean, default false)
     - `criado_em` (timestamptz, default now())
   - `configuracoes`
     - `id` (uuid, PK)
     - `user_id` (uuid, not null, unique, default auth.uid()) — uma linha por usuário.
     - `notificacoes_email` (boolean, default true)
     - `notificacoes_push` (boolean, default true)
     - `tema` (text, default 'escuro')
     - `atualizado_em` (timestamptz, default now())

3. Segurança
   - RLS habilitado em todas as tabelas.
   - Políticas owner-scoped (auth.uid() = user_id) para SELECT/INSERT/UPDATE/DELETE,
     separadas por verbo, TO authenticated.
   - `user_id` com DEFAULT auth.uid() para inserts do frontend sem passar o dono.
   - GRANTs explícitos para `authenticated` (service_role não é usado ainda).
   - Índices em user_id para performance das consultas por proprietário.

4. Notas
   - Nenhuma coluna de permissão é editável pelo usuário.
   - `leads.empresa_id` usa ON DELETE SET NULL para não perder leads ao excluir empresa.
*/

CREATE TABLE IF NOT EXISTS public.empresas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  setor text,
  cidade text,
  estado text,
  porte text,
  site text,
  score integer NOT NULL DEFAULT 0,
  observacoes text,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  empresa_id uuid REFERENCES public.empresas(id) ON DELETE SET NULL,
  nome text NOT NULL,
  cargo text,
  email text,
  telefone text,
  canal text NOT NULL DEFAULT 'email',
  status text NOT NULL DEFAULT 'novo',
  observacoes text,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notificacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  mensagem text NOT NULL,
  tipo text NOT NULL DEFAULT 'sistema',
  lida boolean NOT NULL DEFAULT false,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.configuracoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  notificacoes_email boolean NOT NULL DEFAULT true,
  notificacoes_push boolean NOT NULL DEFAULT true,
  tema text NOT NULL DEFAULT 'escuro',
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_empresas_user_id ON public.empresas(user_id);
CREATE INDEX IF NOT EXISTS idx_leads_user_id ON public.leads(user_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_user_id ON public.notificacoes(user_id);
CREATE INDEX IF NOT EXISTS idx_configuracoes_user_id ON public.configuracoes(user_id);

ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notificacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuracoes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.empresas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notificacoes TO authenticated;
GRANT SELECT, UPDATE ON public.configuracoes TO authenticated;

-- Políticas owner-scoped por verbo para cada tabela.
DROP POLICY IF EXISTS "select_own" ON public.empresas;
CREATE POLICY "select_own" ON public.empresas FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.empresas;
CREATE POLICY "insert_own" ON public.empresas FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own" ON public.empresas;
CREATE POLICY "update_own" ON public.empresas FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.empresas;
CREATE POLICY "delete_own" ON public.empresas FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own" ON public.leads;
CREATE POLICY "select_own" ON public.leads FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.leads;
CREATE POLICY "insert_own" ON public.leads FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own" ON public.leads;
CREATE POLICY "update_own" ON public.leads FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.leads;
CREATE POLICY "delete_own" ON public.leads FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own" ON public.notificacoes;
CREATE POLICY "select_own" ON public.notificacoes FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.notificacoes;
CREATE POLICY "insert_own" ON public.notificacoes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own" ON public.notificacoes;
CREATE POLICY "update_own" ON public.notificacoes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.notificacoes;
CREATE POLICY "delete_own" ON public.notificacoes FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own" ON public.configuracoes;
CREATE POLICY "select_own" ON public.configuracoes FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own" ON public.configuracoes;
CREATE POLICY "update_own" ON public.configuracoes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
