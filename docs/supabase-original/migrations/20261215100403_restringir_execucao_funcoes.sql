/*
# Restringir execução de funções

1. Segurança
   - `criar_perfil_automatico()` (trigger SECURITY DEFINER) não deve ser chamável via RPC:
     revoga EXECUTE de PUBLIC, anon e authenticated. O trigger continua funcionando,
     pois dispara no evento de INSERT em auth.users com privilégios do dono da função.
   - `eh_admin()` também não é mais usada via RPC do frontend (o papel vem do JWT no
     cliente); revoga EXECUTE de PUBLIC e anon, mantendo apenas para authenticated
     por ser usada em políticas internas. Nenhuma permissão de dados é alterada.

2. Notas
   - Somente permissões de execução; nenhuma tabela, coluna ou política de linha é alterada.
*/

REVOKE EXECUTE ON FUNCTION public.criar_perfil_automatico() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.eh_admin() FROM PUBLIC, anon;
