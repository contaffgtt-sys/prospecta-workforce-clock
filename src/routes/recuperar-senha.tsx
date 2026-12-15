import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/recuperar-senha')({
  head: () => ({
    meta: [
      { title: 'Recuperar senha — Prospecta Ponto Pro' },
      { name: 'description', content: 'Receba um link para redefinir sua senha.' },
      { property: 'og:title', content: 'Recuperar senha — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Receba um link para redefinir sua senha.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: RecuperarSenha,
});

import { AuthForm } from '@/components/AuthForm';
import { RotaPublica } from '@/components/RouteGuards';

function RecuperarSenha() {
  return (
    <RotaPublica>
      <AuthForm modo="recuperar" />
    </RotaPublica>
  );
}
