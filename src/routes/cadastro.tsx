import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/cadastro')({
  head: () => ({
    meta: [
      { title: 'Criar conta — Prospecta Ponto Pro' },
      { name: 'description', content: 'Crie sua conta e comece a prospectar empresas.' },
      { property: 'og:title', content: 'Criar conta — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Crie sua conta e comece a prospectar empresas.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Cadastro,
});

import { AuthForm } from '@/components/AuthForm';
import { RotaPublica } from '@/components/RouteGuards';

function Cadastro() {
  return (
    <RotaPublica>
      <AuthForm modo="cadastro" />
    </RotaPublica>
  );
}
