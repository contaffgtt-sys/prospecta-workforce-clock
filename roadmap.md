# Roadmap — auditoria Prospecta Ponto Pro

- [x] Pesquisa externa de empresas a funcionar (nova pesquisa no servidor do app; testada com dados reais, falta testar pela tela com login)
- [x] Pesquisar empresas: salvar sem duplicar, registrar atividades e notificações (escrito, não testado com login)
- [ ] (peças partilhadas prontas: formulário, confirmação, regra de duplicados — falta ligar às páginas) Meus leads: editar, excluir com confirmação, pesquisar, filtrar, evitar duplicados
- [ ] CRM real ligado aos leads
- [ ] Histórico e Relatórios com dados reais
- [ ] Notificações (lidas/não lidas, preferências) e Perfil (senha, configurações)
- [ ] Painel Administrativo: acesso só de administradores verificado no servidor, ver e gerenciar usuários, acompanhar empresas/leads/atividades, configurações administrativas reais, sem dados fictícios (script SQL escrito em docs/supabase, não testado; página ainda com dados demonstrativos)
- [ ] Planos: cobrança indisponível, sem simulação
- [ ] Dashboard: revisar consultas
- [ ] Conta de teste no Supabase (autorizado): cadastro recusado pelo Supabase, exige e-mail confirmado — aguarda o usuário
- [ ] Lint, verificação de tipos, testes e relatório final
