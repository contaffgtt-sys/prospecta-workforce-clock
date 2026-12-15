import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/planos')({
  head: () => ({
    meta: [
      { title: 'Planos e assinatura — Prospecta Ponto Pro' },
      { name: 'description', content: 'Escolha o plano ideal para a sua operação.' },
      { property: 'og:title', content: 'Planos e assinatura — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Escolha o plano ideal para a sua operação.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Planos,
});

import { PageHeader } from '@/components/PageHeader';
import { Check, Zap, Building2, Rocket } from 'lucide-react';

const PLANOS = [
  {
    nome: 'Starter',
    icone: Zap,
    preco: 'Grátis',
    descricao: 'Para começar a prospectar',
    recursos: ['50 pesquisas por mês', '20 leads ativos', 'Dashboard básico'],
    destaque: false,
  },
  {
    nome: 'Pro',
    icone: Building2,
    preco: 'R$ 97/mês',
    descricao: 'Para quem prospecta todo dia',
    recursos: [
      'Pesquisas ilimitadas',
      'Leads ilimitados',
      'CRM completo',
      'Relatórios avançados',
    ],
    destaque: true,
  },
  {
    nome: 'Enterprise',
    icone: Rocket,
    preco: 'Fale conosco',
    descricao: 'Para equipes de vendas',
    recursos: ['Tudo do plano Pro', 'Múltiplos usuários', 'Suporte dedicado', 'API de integração'],
    destaque: false,
  },
];

function Planos() {
  return (
    <>
      <PageHeader
        title="Planos e assinatura"
        subtitle="Escolha o plano ideal para o momento da sua operação."
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {PLANOS.map((p) => (
          <div
            key={p.nome}
            className={[
              'relative rounded-xl border p-6 animate-fade-in transition-all duration-300',
              p.destaque
                ? 'border-neon-500/60 bg-base-800/90 shadow-glow'
                : 'border-neon-500/15 bg-base-800/70 hover:border-neon-500/40',
            ].join(' ')}
          >
            {p.destaque && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-neon-600 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white shadow-glow-sm">
                Mais popular
              </span>
            )}
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-neon-500/15 border border-neon-500/35 text-neon-400">
              <p.icone size={18} />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-white">{p.nome}</h3>
            <p className="text-xs text-gray-500">{p.descricao}</p>
            <p className="mt-4 font-display text-2xl font-bold text-neon-300">
              {p.preco}
            </p>
            <ul className="mt-5 space-y-2.5">
              {p.recursos.map((r) => (
                <li key={r} className="flex items-start gap-2 text-sm text-gray-300">
                  <Check size={15} className="mt-0.5 shrink-0 text-neon-400" />
                  {r}
                </li>
              ))}
            </ul>
            <button
              className={[
                'mt-6 w-full rounded-lg py-2.5 text-sm font-semibold transition-all duration-200',
                p.destaque
                  ? 'bg-neon-600 text-white shadow-glow-sm hover:bg-neon-500 hover:shadow-glow'
                  : 'border border-neon-500/30 text-neon-300 hover:bg-neon-500/10',
              ].join(' ')}
            >
              Selecionar plano
            </button>
          </div>
        ))}
      </div>

      <p className="mt-6 text-center text-xs text-gray-500">
        Pagamentos e cobrança serão ativados em uma próxima etapa do sistema.
      </p>
    </>
  );
}
