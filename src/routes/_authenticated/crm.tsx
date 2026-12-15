import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/crm')({
  head: () => ({
    meta: [
      { title: 'CRM — Prospecta Ponto Pro' },
      { name: 'description', content: 'Acompanhe cada negociação etapa por etapa do funil.' },
      { property: 'og:title', content: 'CRM — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Acompanhe cada negociação etapa por etapa do funil.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: CRM,
});

import { PageHeader } from '@/components/PageHeader';

const COLUNAS = [
  {
    titulo: 'Prospecção',
    cartoes: [
      { empresa: 'Tecnologia Aurora Ltda.', contato: 'Ana Duarte', valor: 'R$ 4.200/mês' },
      { empresa: 'Agência Nortelo', contato: 'Diego Fontes', valor: 'R$ 1.800/mês' },
    ],
  },
  {
    titulo: 'Qualificação',
    cartoes: [
      { empresa: 'Indústria Kaléo ME', contato: 'Marcos Kaléo', valor: 'R$ 2.600/mês' },
    ],
  },
  {
    titulo: 'Reunião agendada',
    cartoes: [
      { empresa: 'Grupo Hélion', contato: 'Carla Menezes', valor: 'R$ 9.500/mês' },
    ],
  },
  {
    titulo: 'Proposta enviada',
    cartoes: [
      { empresa: 'Comercial Vetra S.A.', contato: 'Bruno Salles', valor: 'R$ 6.300/mês' },
    ],
  },
];

function CRM() {
  return (
    <>
      <PageHeader
        title="CRM"
        subtitle="Acompanhe cada negociação etapa por etapa do funil."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {COLUNAS.map((col) => (
          <div
            key={col.titulo}
            className="rounded-xl border border-neon-500/15 bg-base-800/70 p-4 animate-fade-in"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-gray-300">
                {col.titulo}
              </h3>
              <span className="rounded-full bg-base-600 px-2 py-0.5 font-mono text-[11px] text-gray-400">
                {col.cartoes.length}
              </span>
            </div>
            <div className="space-y-3">
              {col.cartoes.map((c) => (
                <div
                  key={c.empresa}
                  className="rounded-lg border border-neon-500/15 bg-base-900/80 p-3.5 transition-all duration-200 hover:border-neon-500/40 hover:shadow-glow-sm cursor-default"
                >
                  <p className="text-sm font-medium text-white">{c.empresa}</p>
                  <p className="mt-0.5 text-xs text-gray-500">{c.contato}</p>
                  <p className="mt-2 font-mono text-xs text-neon-300">{c.valor}</p>
                </div>
              ))}
              <button className="w-full rounded-lg border border-dashed border-base-600 py-2 text-xs text-gray-500 transition-colors hover:border-neon-500/40 hover:text-neon-400">
                + Novo negócio
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
