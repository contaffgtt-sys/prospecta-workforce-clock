import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/historico')({
  head: () => ({
    meta: [
      { title: 'Histórico — Prospecta Ponto Pro' },
      { name: 'description', content: 'Registro cronológico das ações da sua conta.' },
      { property: 'og:title', content: 'Histórico — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Registro cronológico das ações da sua conta.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Historico,
});

import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui';
import { History as HistoryIcon } from 'lucide-react';

const EVENTOS = [
  { data: '15 dez 2026 — 10:24', texto: 'Pesquisa realizada: “software — São Paulo” (48 resultados).' },
  { data: '15 dez 2026 — 09:42', texto: 'Empresa “Tecnologia Aurora Ltda.” adicionada aos leads.' },
  { data: '14 dez 2026 — 17:05', texto: 'Negócio “Comercial Vetra S.A.” movido para Proposta enviada.' },
  { data: '14 dez 2026 — 11:30', texto: 'Exportação de relatório mensal concluída.' },
  { data: '13 dez 2026 — 16:12', texto: 'Lead “Diego Fontes” qualificado.' },
];

function Historico() {
  return (
    <>
      <PageHeader
        title="Histórico"
        subtitle="Registro cronológico de todas as ações da sua conta."
      />

      <Panel title="Linha do tempo">
        <ol className="relative space-y-6 border-l border-neon-500/20 pl-6">
          {EVENTOS.map((e, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[31px] top-1 flex h-3 w-3 items-center justify-center">
                <span className="h-2 w-2 rounded-full bg-neon-500 shadow-glow-sm" />
              </span>
              <p className="text-sm text-gray-300 leading-relaxed">{e.texto}</p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-gray-500">
                <HistoryIcon size={11} />
                {e.data}
              </p>
            </li>
          ))}
        </ol>
      </Panel>
    </>
  );
}
