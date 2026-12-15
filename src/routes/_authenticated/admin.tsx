import { createFileRoute } from '@tanstack/react-router';
import { NaoEncontrado } from '@/components/NaoEncontrado';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/PageHeader';
import { StatCard, Panel } from '@/components/ui';
import { ShieldCheck, Users, Building2, Activity } from 'lucide-react';

export const Route = createFileRoute('/_authenticated/admin')({
  head: () => ({
    meta: [
      { title: 'Administração — Prospecta Ponto Pro' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: PaginaAdmin,
});

function PaginaAdmin() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Administracao /> : <NaoEncontrado />;
}


function Administracao() {
  return (
    <>
      <PageHeader
        title="Administração"
        subtitle="Painel restrito: visível somente para administradores autorizados."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-8">
        <StatCard icon={Users} label="Usuários ativos" value="36" />
        <StatCard icon={Building2} label="Empresas na base" value="12.480" />
        <StatCard icon={Activity} label="Pesquisas hoje" value="1.912" />
        <StatCard icon={ShieldCheck} label="Alertas de segurança" value="0" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Gestão de usuários">
          <p className="text-sm text-gray-400">
            Convites, permissões e bloqueio de contas serão gerenciados aqui
            quando a autenticação for ativada.
          </p>
        </Panel>
        <Panel title="Parâmetros do sistema">
          <p className="text-sm text-gray-400">
            Configurações globais da plataforma (fontes de dados, limites de
            plano e integrações) ficarão disponíveis nesta seção.
          </p>
        </Panel>
      </div>
    </>
  );
}
