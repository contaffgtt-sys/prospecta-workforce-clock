import { Link } from '@tanstack/react-router';
import { Radar, ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui';

export function NaoEncontrado() {
  return (
    <>
      <PageHeader
        title="Página não encontrada"
        subtitle="O endereço acessado não existe ou foi movido."
      />
      <Panel title="Erro 404">
        <div className="flex flex-col items-center py-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-neon-500/10 border border-neon-500/30 text-neon-400 shadow-glow-sm">
            <Radar size={24} />
          </div>
          <p className="mt-5 max-w-sm text-sm text-gray-400">
            Verifique o endereço ou volte ao dashboard para continuar sua
            prospecção.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-neon-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all duration-200 hover:bg-neon-500 hover:shadow-glow"
          >
            <ArrowLeft size={15} />
            Voltar ao dashboard
          </Link>
        </div>
      </Panel>
    </>
  );
}
