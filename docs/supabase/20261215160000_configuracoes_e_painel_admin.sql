/*
# Preferências do usuário e Painel Administrativo — Prospecta Ponto Pro

COMO APLICAR
  Painel do Supabase -> SQL Editor -> cole este arquivo inteiro -> Run.
  É aditivo e pode ser executado mais de uma vez: não apaga tabelas, colunas nem dados.

1. Preferências (tabela existente `configuracoes`)
   - Faltava permissão de INSERT: nenhum usuário conseguia criar a própria linha de preferências.
   - Adiciona GRANT INSERT e a política `insert_own` (só a própria linha).

2. Configurações da plataforma (nova tabela `configuracoes_plataforma`, linha única)
   - `aviso_global` (texto mostrado a todos os usuários; vazio = sem aviso)
   - `pesquisa_externa_ativa` (liga/desliga a pesquisa externa de empresas)
   - `limite_resultados_pesquisa` (máximo de empresas por pesquisa externa, 10 a 300)
   - RLS: qualquer usuário autenticado lê; SÓ administradores alteram.

3. Painel Administrativo (funções SECURITY DEFINER)
   Todas conferem `public.eh_admin()` no servidor (papel lido do JWT, em app_metadata,
   que o usuário não consegue alterar) e recusam com erro 42501 quem não é administrador.
   - admin_resumo()                         indicadores reais da plataforma
   - admin_listar_usuarios()                usuários com papel, bloqueio e totais
   - admin_atividades_recentes(limite)      atividades de todos os usuários
   - admin_empresas_recentes(limite)        empresas cadastradas por todos os usuários
   - admin_leads_recentes(limite)           leads cadastrados por todos os usuários
   - admin_definir_papel(alvo, novo_papel)  promove/rebaixa administrador
   - admin_definir_bloqueio(alvo, bloquear) bloqueia/desbloqueia o acesso de um usuário

4. Primeiro administrador
   Ninguém vira administrador pelo aplicativo sem que já exista um. Defina o primeiro aqui,
   trocando o e-mail, e depois saia e entre de novo no aplicativo:

     UPDATE auth.users
        SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"papel":"admin"}'::jsonb
      WHERE email = 'seu-email@exemplo.com';
*/

-- 1. Preferências ---------------------------------------------------------------------------
GRANT INSERT ON public.configuracoes TO authenticated;

DROP POLICY IF EXISTS "insert_own" ON public.configuracoes;
CREATE POLICY "insert_own" ON public.configuracoes
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- 2. Configurações da plataforma --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.configuracoes_plataforma (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  aviso_global text NOT NULL DEFAULT '',
  pesquisa_externa_ativa boolean NOT NULL DEFAULT true,
  limite_resultados_pesquisa integer NOT NULL DEFAULT 300
    CHECK (limite_resultados_pesquisa BETWEEN 10 AND 300),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

INSERT INTO public.configuracoes_plataforma (id) VALUES (true) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.configuracoes_plataforma ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.configuracoes_plataforma FROM anon, PUBLIC;
GRANT SELECT ON public.configuracoes_plataforma TO authenticated;
GRANT UPDATE (aviso_global, pesquisa_externa_ativa, limite_resultados_pesquisa, atualizado_em, atualizado_por)
  ON public.configuracoes_plataforma TO authenticated;

DROP POLICY IF EXISTS "leitura_autenticados" ON public.configuracoes_plataforma;
CREATE POLICY "leitura_autenticados" ON public.configuracoes_plataforma
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "alteracao_admin" ON public.configuracoes_plataforma;
CREATE POLICY "alteracao_admin" ON public.configuracoes_plataforma
  FOR UPDATE TO authenticated
  USING ((select public.eh_admin()))
  WITH CHECK ((select public.eh_admin()));

-- 3. Painel Administrativo ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.exigir_admin()
RETURNS void
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.eh_admin() THEN
    RAISE EXCEPTION 'Acesso restrito a administradores.' USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_resumo()
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  PERFORM public.exigir_admin();
  RETURN json_build_object(
    'usuarios', (SELECT count(*) FROM public.perfis),
    'usuarios_30_dias', (SELECT count(*) FROM public.perfis WHERE criado_em >= now() - interval '30 days'),
    'administradores', (SELECT count(*) FROM auth.users WHERE raw_app_meta_data ->> 'papel' = 'admin'),
    'bloqueados', (SELECT count(*) FROM auth.users WHERE banned_until IS NOT NULL AND banned_until > now()),
    'empresas', (SELECT count(*) FROM public.empresas),
    'leads', (SELECT count(*) FROM public.leads),
    'leads_ganhos', (SELECT count(*) FROM public.leads WHERE status = 'ganho'),
    'pesquisas', (SELECT count(*) FROM public.pesquisas),
    'pesquisas_hoje', (SELECT count(*) FROM public.pesquisas WHERE criado_em >= date_trunc('day', now())),
    'atividades_7_dias', (SELECT count(*) FROM public.atividades WHERE criado_em >= now() - interval '7 days')
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_listar_usuarios()
RETURNS TABLE (
  id uuid,
  nome text,
  email text,
  telefone text,
  criado_em timestamptz,
  ultimo_acesso timestamptz,
  papel text,
  bloqueado boolean,
  total_empresas bigint,
  total_leads bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  PERFORM public.exigir_admin();
  RETURN QUERY
  SELECT
    p.id,
    p.nome,
    p.email,
    p.telefone,
    p.criado_em,
    u.last_sign_in_at,
    COALESCE(u.raw_app_meta_data ->> 'papel', 'usuario'),
    (u.banned_until IS NOT NULL AND u.banned_until > now()),
    (SELECT count(*) FROM public.empresas e WHERE e.user_id = p.id),
    (SELECT count(*) FROM public.leads l WHERE l.user_id = p.id)
  FROM public.perfis p
  JOIN auth.users u ON u.id = p.id
  ORDER BY p.criado_em DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_atividades_recentes(limite integer DEFAULT 50)
RETURNS TABLE (
  id uuid,
  tipo text,
  titulo text,
  descricao text,
  criado_em timestamptz,
  usuario_nome text,
  usuario_email text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  PERFORM public.exigir_admin();
  RETURN QUERY
  SELECT a.id, a.tipo, a.titulo, a.descricao, a.criado_em, p.nome, p.email
  FROM public.atividades a
  LEFT JOIN public.perfis p ON p.id = a.user_id
  ORDER BY a.criado_em DESC
  LIMIT LEAST(GREATEST(limite, 1), 200);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_empresas_recentes(limite integer DEFAULT 50)
RETURNS TABLE (
  id uuid,
  nome text,
  setor text,
  cidade text,
  estado text,
  criado_em timestamptz,
  usuario_nome text,
  usuario_email text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  PERFORM public.exigir_admin();
  RETURN QUERY
  SELECT e.id, e.nome, e.setor, e.cidade, e.estado, e.criado_em, p.nome, p.email
  FROM public.empresas e
  LEFT JOIN public.perfis p ON p.id = e.user_id
  ORDER BY e.criado_em DESC
  LIMIT LEAST(GREATEST(limite, 1), 200);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_leads_recentes(limite integer DEFAULT 50)
RETURNS TABLE (
  id uuid,
  nome text,
  status text,
  empresa_nome text,
  criado_em timestamptz,
  usuario_nome text,
  usuario_email text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  PERFORM public.exigir_admin();
  RETURN QUERY
  SELECT l.id, l.nome, l.status, e.nome, l.criado_em, p.nome, p.email
  FROM public.leads l
  LEFT JOIN public.empresas e ON e.id = l.empresa_id
  LEFT JOIN public.perfis p ON p.id = l.user_id
  ORDER BY l.criado_em DESC
  LIMIT LEAST(GREATEST(limite, 1), 200);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_definir_papel(alvo uuid, novo_papel text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  PERFORM public.exigir_admin();
  IF novo_papel NOT IN ('admin', 'usuario') THEN
    RAISE EXCEPTION 'Papel inválido.' USING ERRCODE = '22023';
  END IF;
  IF alvo = auth.uid() THEN
    RAISE EXCEPTION 'Você não pode alterar o próprio papel.' USING ERRCODE = '42501';
  END IF;
  UPDATE auth.users
     SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('papel', novo_papel)
   WHERE id = alvo;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuário não encontrado.' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_definir_bloqueio(alvo uuid, bloquear boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  PERFORM public.exigir_admin();
  IF alvo = auth.uid() THEN
    RAISE EXCEPTION 'Você não pode bloquear a própria conta.' USING ERRCODE = '42501';
  END IF;
  UPDATE auth.users
     SET banned_until = CASE WHEN bloquear THEN 'infinity'::timestamptz ELSE NULL END
   WHERE id = alvo;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuário não encontrado.' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

-- Ninguém além de usuários autenticados chama as funções; dentro delas, só administradores passam.
REVOKE EXECUTE ON FUNCTION public.exigir_admin() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_resumo() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_listar_usuarios() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_atividades_recentes(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_empresas_recentes(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_leads_recentes(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_definir_papel(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_definir_bloqueio(uuid, boolean) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_resumo() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_listar_usuarios() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_atividades_recentes(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_empresas_recentes(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_leads_recentes(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_definir_papel(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_definir_bloqueio(uuid, boolean) TO authenticated;

NOTIFY pgrst, 'reload schema';
