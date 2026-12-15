/*
# Otimizar políticas RLS e índices

1. Objetivo
   Corrige avisos de desempenho do linter: chamadas de auth.uid() reavaliadas
   linha a linha nas políticas e índice ausente para a chave estrangeira
   leads.empresa_id.

2. Mudanças
   - Todas as políticas das tabelas perfis, empresas, leads, notificacoes,
     configuracoes, pesquisas e atividades passam a usar
     `(select auth.uid())` (avaliado uma única vez por consulta).
   - Novo índice `idx_leads_empresa_id` em `leads(empresa_id)`.

3. Segurança
   - Nenhum comportamento de acesso muda: mesmos predicates, mesmas regras.
   - Avisos de "unused_index" são esperados (base recém-criada) e ignorados.
*/

DROP POLICY IF EXISTS "Usuarios podem ver o proprio perfil" ON public.perfis;
CREATE POLICY "Usuarios podem ver o proprio perfil"
ON public.perfis FOR SELECT TO authenticated
USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Usuarios podem atualizar o proprio perfil" ON public.perfis;
CREATE POLICY "Usuarios podem atualizar o proprio perfil"
ON public.perfis FOR UPDATE TO authenticated
USING ((select auth.uid()) = id)
WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "select_own" ON public.empresas;
CREATE POLICY "select_own" ON public.empresas FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.empresas;
CREATE POLICY "insert_own" ON public.empresas FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "update_own" ON public.empresas;
CREATE POLICY "update_own" ON public.empresas FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.empresas;
CREATE POLICY "delete_own" ON public.empresas FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "select_own" ON public.leads;
CREATE POLICY "select_own" ON public.leads FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.leads;
CREATE POLICY "insert_own" ON public.leads FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "update_own" ON public.leads;
CREATE POLICY "update_own" ON public.leads FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.leads;
CREATE POLICY "delete_own" ON public.leads FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "select_own" ON public.notificacoes;
CREATE POLICY "select_own" ON public.notificacoes FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.notificacoes;
CREATE POLICY "insert_own" ON public.notificacoes FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "update_own" ON public.notificacoes;
CREATE POLICY "update_own" ON public.notificacoes FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.notificacoes;
CREATE POLICY "delete_own" ON public.notificacoes FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "select_own" ON public.configuracoes;
CREATE POLICY "select_own" ON public.configuracoes FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "update_own" ON public.configuracoes;
CREATE POLICY "update_own" ON public.configuracoes FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "select_own" ON public.pesquisas;
CREATE POLICY "select_own" ON public.pesquisas FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.pesquisas;
CREATE POLICY "insert_own" ON public.pesquisas FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "update_own" ON public.pesquisas;
CREATE POLICY "update_own" ON public.pesquisas FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.pesquisas;
CREATE POLICY "delete_own" ON public.pesquisas FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "select_own" ON public.atividades;
CREATE POLICY "select_own" ON public.atividades FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "insert_own" ON public.atividades;
CREATE POLICY "insert_own" ON public.atividades FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "update_own" ON public.atividades;
CREATE POLICY "update_own" ON public.atividades FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "delete_own" ON public.atividades;
CREATE POLICY "delete_own" ON public.atividades FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE INDEX IF NOT EXISTS idx_leads_empresa_id ON public.leads(empresa_id);
