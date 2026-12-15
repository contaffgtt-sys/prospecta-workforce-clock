import { createFileRoute } from '@tanstack/react-router';
import { NaoEncontrado } from '@/components/NaoEncontrado';

export const Route = createFileRoute('/_authenticated/$')({
  head: () => ({
    meta: [
      { title: 'Página não encontrada — Prospecta Ponto Pro' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: NaoEncontrado,
});
