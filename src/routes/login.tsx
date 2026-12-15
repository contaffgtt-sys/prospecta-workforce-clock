import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/login')({
  head: () => ({
    meta: [
      { title: 'Entrar — Prospecta Ponto Pro' },
      { name: 'description', content: 'Acesse sua conta no Prospecta Ponto Pro.' },
      { property: 'og:title', content: 'Entrar — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Acesse sua conta no Prospecta Ponto Pro.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Login,
});

import { AuthForm } from '@/components/AuthForm';
import { RotaPublica } from '@/components/RouteGuards';

function Login() {
  return (
    <RotaPublica>
      <AuthForm modo="login" />
    </RotaPublica>
  );
}
