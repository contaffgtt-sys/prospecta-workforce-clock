/*
# Perfis, papéis e permissões

1. Objetivo
   Estrutura de perfis de usuário (1:1 com auth.users), com papel de administrador
   controlado por metadados imutáveis do usuário (app_metadata), nunca por coluna
   editável pelo próprio usuário.

2. Novas tabelas
   - `perfis`
     - `id` (uuid, PK, references auth.users, default auth.uid()) — mesmo id do usuário de autenticação.
     - `nome` (text, not null) — nome completo.
     - `email` (text, not null, unique) — e-mail de acesso.
     - `telefone` (text, null) — telefone de contato.
     - `criado_em` (timestamptz, default now()) — data de criação.
     - `atualizado_em` (timestamptz, default now()) — data da última atualização.

3. Segurança
   - RLS habilitado em `perfis`.
   - Cada usuário autenticado pode ver e editar SOMENTE o próprio perfil.
   - Colunas de papel/permissão NÃO existem em `perfis` (não podem ser alteradas pelo usuário).
   - Papel de administrador lido de `auth.jwt() -> 'app_metadata'` (imutável pelo usuário),
     via função `eh_admin()` SECURITY DEFINER com search_path fixo.
   - GRANT: SELECT/UPDATE (colunas editáveis) para `authenticated` apenas.
   - EXECUTE de `eh_admin` revogado de PUBLIC/anon e concedido a `authenticated`.

4. Notas
   - A coluna `id` tem DEFAULT auth.uid() para o cadastro do frontend funcionar
     inserindo apenas `{ nome, email }` sem passar o id.
   - Trigger `on_auth_user_created` cria o perfil automaticamente como fallback
     caso o frontend não o insira.
*/

CREATE TABLE IF NOT EXISTS public.perfis (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  email text NOT NULL UNIQUE,
  telefone text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.perfis TO authenticated;
GRANT UPDATE (nome, telefone) ON public.perfis TO authenticated;

DROP POLICY IF EXISTS "Usuarios podem ver o proprio perfil" ON public.perfis;
CREATE POLICY "Usuarios podem ver o proprio perfil"
ON public.perfis FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Usuarios podem atualizar o proprio perfil" ON public.perfis;
CREATE POLICY "Usuarios podem atualizar o proprio perfil"
ON public.perfis FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Função auxiliar: papel de admin lido do JWT (app_metadata), imutável pelo usuário.
CREATE OR REPLACE FUNCTION public.eh_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'papel') = 'admin',
    false
  );
$$;

REVOKE EXECUTE ON FUNCTION public.eh_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.eh_admin() TO authenticated;

-- Fallback: cria o perfil automaticamente quando um usuário é criado em auth.users.
CREATE OR REPLACE FUNCTION public.criar_perfil_automatico()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  INSERT INTO public.perfis (id, nome, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'nome', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.criar_perfil_automatico();
