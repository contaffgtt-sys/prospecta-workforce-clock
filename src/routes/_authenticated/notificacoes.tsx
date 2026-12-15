import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/notificacoes')({
  head: () => ({
    meta: [
      { title: 'Notificações — Prospecta Ponto Pro' },
      { name: 'description', content: 'Tudo que acontece na sua conta.' },
      { property: 'og:title', content: 'Notificações — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Tudo que acontece na sua conta.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Notificacoes,
});

import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui';
import { Bell, Users, FileText, AlertTriangle, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useNotificacoes, tempoRelativo } from '@/lib/notificacoes';

const ICONES: Record<string, typeof Bell> = {
  lead: Users,
  relatorio: FileText,
  alerta: AlertTriangle,
  sistema: Bell,
};

function Notificacoes() {
  const { notificacoes, carregando, erro } = useNotificacoes();

  async function marcarComoLida(id: string, lida: boolean) {
    await supabase.from('notificacoes').update({ lida }).eq('id', id);
    window.location.reload();
  }

  return (
    <>
      <PageHeader
        title="Notificações"
        subtitle="Fique por dentro de tudo que acontece na sua conta."
      />

      <Panel
        title={carregando ? 'Carregando...' : `${notificacoes.length} notificações`}
      >
        {carregando && (
          <div className="flex justify-center py-10">
            <Loader2 size={24} className="text-neon-400 animate-spin" />
          </div>
        )}

        {!carregando && erro && (
          <p className="py-8 text-center text-sm text-red-300">{erro}</p>
        )}

        {!carregando && !erro && notificacoes.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-500">
            Você não possui notificações no momento.
          </p>
        )}

        {!carregando && !erro && notificacoes.length > 0 && (
          <ul className="divide-y divide-neon-500/10">
            {notificacoes.map((n) => {
              const Icone = ICONES[n.tipo] ?? Bell;
              return (
                <li
                  key={n.id}
                  className={[
                    'flex gap-3.5 py-4 first:pt-0 last:pb-0',
                    n.lida ? 'opacity-60' : 'opacity-100',
                  ].join(' ')}
                >
                  <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neon-500/10 border border-neon-500/25 text-neon-400">
                    <Icone size={17} />
                    {!n.lida && (
                      <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-neon-500 border-2 border-base-800 animate-pulse-soft" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-white">{n.titulo}</p>
                      <span className="shrink-0 font-mono text-xs text-gray-500">
                        {tempoRelativo(n.criado_em)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-gray-400 leading-relaxed">
                      {n.mensagem}
                    </p>
                    <button
                      onClick={() => marcarComoLida(n.id, !n.lida)}
                      className="mt-2 text-xs font-medium text-neon-400 hover:text-neon-300"
                    >
                      {n.lida ? 'Marcar como não lida' : 'Marcar como lida'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
