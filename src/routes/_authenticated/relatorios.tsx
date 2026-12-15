import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/relatorios')({
  head: () => ({
    meta: [
      { title: 'Relatórios — Prospecta Ponto Pro' },
      { name: 'description', content: 'Métricas de desempenho da sua prospecção.' },
      { property: 'og:title', content: 'Relatórios — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Métricas de desempenho da sua prospecção.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Relatorios,
});

import { PageHeader } from '@/components/PageHeader';
import { StatCard, Panel } from '@/components/ui';
import { BarChart3, Percent, Handshake, FileText } from 'lucide-react';

const DESEMPENHO = [
  { mes: 'Jul', valor: 42 },
  { mes: 'Ago', valor: 58 },
  { mes: 'Set', valor: 51 },
  { mes: 'Out', valor: 73 },
  { mes: 'Nov', valor: 88 },
  { mes: 'Dez', valor: 96 },
];

function Relatorios() {
  return (
    <>
      <PageHeader
        title="Relatórios"
        subtitle="Métricas de desempenho da sua operação de prospecção."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-8">
        <StatCard icon={BarChart3} label="Empresas/mês" value="217" trend="+14%" />
        <StatCard icon={Percent} label="Taxa de resposta" value="31%" trend="+4%" />
        <StatCard icon={Handshake} label="Reuniões agendadas" value="18" trend="+9%" />
        <StatCard icon={FileText} label="Propostas enviadas" value="11" trend="+6%" />
      </div>

      <Panel title="Prospecções nos últimos 6 meses">
        <div className="flex h-56 items-end gap-3 sm:gap-6">
          {DESEMPENHO.map((d) => (
            <div key={d.mes} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-full w-full items-end">
                <div
                  className="w-full rounded-t-lg bg-linear-to-t from-neon-600/60 to-neon-400 transition-all duration-700 hover:shadow-glow"
                  style={{ height: `${d.valor}%` }}
                />
              </div>
              <span className="font-mono text-xs text-gray-500">{d.mes}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-gray-500">
          Exportação em PDF e planilhas será disponibilizada em breve.
        </p>
      </Panel>
    </>
  );
}
