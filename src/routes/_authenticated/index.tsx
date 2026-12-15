import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/')({
  head: () => ({
    meta: [
      { title: 'Dashboard — Prospecta Ponto Pro' },
      { name: 'description', content: 'Estatísticas reais da sua operação de prospecção.' },
      { property: 'og:title', content: 'Dashboard — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Estatísticas reais da sua operação de prospecção.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Dashboard,
});

import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  Building2,
  Users,
  Star,
  Search,
  Handshake,
  Target,
  ArrowRight,
  RefreshCw,
  Loader2,
  Building,
  UserPlus,
  Repeat,
  Heart,
  Globe,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { StatCard, Panel } from '@/components/ui';
import { GraficoLinha, GraficoDonut, GraficoBarras, GraficoFunil, SemDados, type Fatia } from '@/components/Graficos';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

type Periodo = '30' | '90' | '365';

const PERIODOS: { valor: Periodo; rotulo: string }[] = [
  { valor: '30', rotulo: '30 dias' },
  { valor: '90', rotulo: '90 dias' },
  { valor: '365', rotulo: '12 meses' },
];

const STATUS_LABEL: Record<string, string> = {
  novo: 'Novos',
  qualificado: 'Qualificados',
  negociacao: 'Em negociação',
  proposta: 'Proposta enviada',
  ganho: 'Ganhos',
  perdido: 'Perdidos',
};

const CORES_STATUS: Record<string, string> = {
  novo: '#38bdf8',
  qualificado: '#8b5cf6',
  negociacao: '#34d399',
  proposta: '#fbbf24',
  ganho: '#10b981',
  perdido: '#f87171',
};

const TIPO_ICONE = {
  empresa: Building,
  lead: UserPlus,
  status: Repeat,
  favorito: Heart,
  pesquisa: Globe,
} as const;

type Atividade = {
  id: string;
  tipo: keyof typeof TIPO_ICONE;
  titulo: string;
  descricao: string | null;
  criado_em: string;
};

function Dashboard() {
  const { perfil } = useAuth();
  const [periodo, setPeriodo] = useState<Periodo>('30');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [totalEmpresas, setTotalEmpresas] = useState(0);
  const [totalLeads, setTotalLeads] = useState(0);
  const [totalFavoritos, setTotalFavoritos] = useState(0);
  const [totalPesquisas, setTotalPesquisas] = useState<number | null>(null);
  const [emNegociacao, setEmNegociacao] = useState(0);
  const [fechados, setFechados] = useState(0);
  const [porStatus, setPorStatus] = useState<Fatia[]>([]);
  const [evolucao, setEvolucao] = useState<{ rotulo: string; valor: number }[]>([]);
  const [mensal, setMensal] = useState<{ rotulo: string; valor: number; comparacao?: number }[]>([]);
  const [atividades, setAtividades] = useState<Atividade[]>([]);

  async function carregarDados(p: Periodo) {
    setCarregando(true);
    setErro(null);

    const dias = Number(p);
    const inicio = new Date();
    inicio.setDate(inicio.getDate() - dias);
    const inicioIso = inicio.toISOString();
    const meio = new Date();
    meio.setDate(meio.getDate() - Math.floor(dias / 2));
    const meioIso = meio.toISOString();

    // Todas as consultas respeitam automaticamente as políticas RLS do usuário logado.
    const [empresasRes, leadsRes, favoritosRes, pesquisasRes, negociacaoRes, ganhosRes, atividadesRes] =
      await Promise.all([
        supabase.from('empresas').select('id', { count: 'exact', head: true }),
        supabase.from('leads').select('status, criado_em').order('criado_em', { ascending: false }),
        supabase.from('leads').select('id', { count: 'exact', head: true }).eq('favorito', true),
        supabase.from('pesquisas').select('id', { count: 'exact', head: true }),
        supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'negociacao'),
        supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'ganho'),
        supabase
          .from('atividades')
          .select('*')
          .order('criado_em', { ascending: false })
          .limit(8),
      ]);

    if (empresasRes.error || leadsRes.error || favoritosRes.error || pesquisasRes.error ||
        negociacaoRes.error || ganhosRes.error || atividadesRes.error) {
      setErro('Não foi possível carregar as estatísticas. Tente atualizar.');
      setCarregando(false);
      return;
    }

    const todosLeads = (leadsRes.data ?? []) as { status: string; criado_em: string }[];
    setTotalEmpresas(empresasRes.count ?? 0);
    setTotalLeads(todosLeads.length);
    setTotalFavoritos(favoritosRes.count ?? 0);
    setTotalPesquisas(pesquisasRes.count ?? 0);
    setEmNegociacao(negociacaoRes.count ?? 0);
    setFechados(ganhosRes.count ?? 0);
    setAtividades((atividadesRes.data as Atividade[]) ?? []);

    // Distribuição por status (todos os leads da conta)
    const contagem: Record<string, number> = {};
    for (const l of todosLeads) contagem[l.status] = (contagem[l.status] ?? 0) + 1;
    setPorStatus(
      Object.entries(STATUS_LABEL)
        .filter(([chave]) => contagem[chave] !== undefined)
        .map(([chave, rotulo]) => ({ rotulo, valor: contagem[chave] ?? 0, cor: CORES_STATUS[chave] ?? '#8b5cf6' }))
    );

    // Evolução: leads criados no período, agrupados por dia (30/90) ou mês (12 meses)
    const noPeriodo = todosLeads.filter((l) => l.criado_em >= inicioIso);
    const buckets = new Map<string, number>();
    if (dias <= 90) {
      for (let i = dias - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        buckets.set(d.toISOString().slice(0, 10), 0);
      }
      for (const l of noPeriodo) {
        const chave = l.criado_em.slice(0, 10);
        buckets.set(chave, (buckets.get(chave) ?? 0) + 1);
      }
      setEvolucao(
        Array.from(buckets.entries())
          .filter((_, i, arr) => arr.length <= 30 || i % Math.ceil(arr.length / 30) === 0)
          .map(([chave, valor]) => ({
            rotulo: chave.slice(8, 10) + '/' + chave.slice(5, 7),
            valor,
          }))
      );
    } else {
      for (let i = 11; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        buckets.set(d.toISOString().slice(0, 7), 0);
      }
      for (const l of noPeriodo) {
        const chave = l.criado_em.slice(0, 7);
        buckets.set(chave, (buckets.get(chave) ?? 0) + 1);
      }
      const nomesMes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
      setEvolucao(
        Array.from(buckets.entries()).map(([chave, valor]) => ({
          rotulo: nomesMes[Number(chave.slice(5, 7)) - 1] ?? '',
          valor,
        }))
      );
    }

    // Comparação mensal: metade atual vs. metade anterior do período
    const metadeAtual = todosLeads.filter((l) => l.criado_em >= meioIso).length;
    const metadeAnterior = todosLeads.filter((l) => l.criado_em >= inicioIso && l.criado_em < meioIso).length;
    setMensal([{ rotulo: 'Período atual', valor: metadeAtual, comparacao: metadeAnterior }]);

    setCarregando(false);
  }

  useEffect(() => {
    carregarDados(periodo);
  }, [periodo]);

  const funil = [
    { etapa: 'Prospecção', valor: (porStatus.find((s) => s.rotulo === 'Novos')?.valor ?? 0) },
    { etapa: 'Qualificação', valor: (porStatus.find((s) => s.rotulo === 'Qualificados')?.valor ?? 0) },
    { etapa: 'Negociação', valor: emNegociacao },
    { etapa: 'Proposta', valor: (porStatus.find((s) => s.rotulo === 'Proposta enviada')?.valor ?? 0) },
    { etapa: 'Fechados', valor: fechados },
  ];

  const temDados = totalEmpresas > 0 || totalLeads > 0 || (totalPesquisas ?? 0) > 0;

  return (
    <>
      <PageHeader
        title={`Olá, ${perfil?.nome?.split(' ')[0] ?? 'usuário'}`}
        subtitle="Estatísticas reais da sua operação de prospecção, atualizadas do banco de dados."
        actions={
          <>
            <div className="flex rounded-lg border border-neon-500/20 bg-base-800/80 overflow-hidden">
              {PERIODOS.map((p) => (
                <button
                  key={p.valor}
                  onClick={() => setPeriodo(p.valor)}
                  className={[
                    'px-3.5 py-2 text-xs font-medium transition-all duration-200',
                    periodo === p.valor
                      ? 'bg-neon-500/20 text-neon-300 shadow-glow-sm'
                      : 'text-gray-400 hover:text-white',
                  ].join(' ')}
                >
                  {p.rotulo}
                </button>
              ))}
            </div>
            <button
              onClick={() => carregarDados(periodo)}
              disabled={carregando}
              className="inline-flex items-center gap-2 rounded-lg border border-neon-500/30 bg-neon-500/10 px-3.5 py-2 text-xs font-medium text-neon-300 transition-all duration-200 hover:bg-neon-500/20 disabled:opacity-60"
              aria-label="Atualizar dados"
            >
              <RefreshCw size={14} className={carregando ? 'animate-spin' : ''} />
              Atualizar
            </button>
          </>
        }
      />

      {erro && (
        <div className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="flex justify-center py-24">
          <Loader2 size={30} className="text-neon-400 animate-spin" />
        </div>
      ) : !temDados ? (
        <Panel title="Sem dados ainda">
          <div className="flex flex-col items-center py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-neon-500/10 border border-neon-500/30 text-neon-400 shadow-glow-sm">
              <Target size={24} />
            </div>
            <h3 className="mt-5 font-display text-lg font-bold text-white">
              Sua prospecção começa aqui
            </h3>
            <p className="mt-2 max-w-sm text-sm text-gray-400">
              Nenhuma empresa, lead ou pesquisa foi registrada ainda. Comece
              pesquisando empresas para ver suas estatísticas aqui.
            </p>
            <Link
              to="/pesquisar"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-neon-600 px-5 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all duration-200 hover:bg-neon-500 hover:shadow-glow"
            >
              <Search size={16} />
              Pesquisar empresas
            </Link>
          </div>
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 mb-8">
            <StatCard icon={Building2} label="Empresas cadastradas" value={String(totalEmpresas)} />
            <StatCard icon={Users} label="Leads salvos" value={String(totalLeads)} />
            <StatCard icon={Star} label="Leads favoritos" value={String(totalFavoritos)} />
            {totalPesquisas !== null && totalPesquisas > 0 && (
              <StatCard icon={Search} label="Pesquisas realizadas" value={String(totalPesquisas)} />
            )}
            <StatCard icon={Handshake} label="Em negociação" value={String(emNegociacao)} />
            <StatCard icon={Target} label="Clientes fechados" value={String(fechados)} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 mb-6">
            <div className="lg:col-span-3">
              <Panel title={`Evolução de leads — últimos ${PERIODOS.find((p) => p.valor === periodo)?.rotulo}`}>
                {evolucao.every((e) => e.valor === 0) ? (
                  <SemDados mensagem="Nenhum lead foi criado neste período." />
                ) : (
                  <GraficoLinha dados={evolucao} />
                )}
              </Panel>
            </div>
            <div className="lg:col-span-2">
              <Panel title="Distribuição por status">
                {totalLeads === 0 ? (
                  <SemDados mensagem="Nenhum lead cadastrado ainda." />
                ) : (
                  <GraficoDonut fatias={porStatus} />
                )}
              </Panel>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 mb-6">
            <div className="lg:col-span-3">
              <Panel title="Comparação por período">
                {metadeSemMovimento(mensal) ? (
                  <SemDados mensagem="Dados insuficientes para comparação. Cadastre leads para ver o comparativo." />
                ) : (
                  <GraficoBarras dados={mensal} />
                )}
              </Panel>
            </div>
            <div className="lg:col-span-2">
              <Panel
                title="Funil de vendas"
                action={
                  <Link
                    to="/crm"
                    className="inline-flex items-center gap-1 text-xs font-medium text-neon-400 hover:text-neon-300"
                  >
                    Abrir CRM <ArrowRight size={13} />
                  </Link>
                }
              >
                {totalLeads === 0 ? (
                  <SemDados mensagem="O funil aparece quando houver leads cadastrados." />
                ) : (
                  <GraficoFunil etapas={funil} />
                )}
              </Panel>
            </div>
          </div>

          <Panel title="Atividades recentes" action={
            <Link to="/historico" className="inline-flex items-center gap-1 text-xs font-medium text-neon-400 hover:text-neon-300">
              Ver histórico completo <ArrowRight size={13} />
            </Link>
          }>
            {atividades.length === 0 ? (
              <p className="text-sm text-gray-500">
                Nenhuma atividade registrada ainda. As ações (empresas adicionadas,
                leads criados, mudanças de status e favoritos) aparecem aqui.
              </p>
            ) : (
              <ul className="divide-y divide-neon-500/10">
                {atividades.map((a) => {
                  const Icone = TIPO_ICONE[a.tipo] ?? Globe;
                  return (
                    <li key={a.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neon-500/10 border border-neon-500/25 text-neon-400">
                        <Icone size={15} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-x-3">
                          <p className="text-sm font-medium text-white">{a.titulo}</p>
                          <span className="font-mono text-[11px] text-gray-500">
                            {new Date(a.criado_em).toLocaleString('pt-BR', {
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        {a.descricao && (
                          <p className="mt-0.5 text-sm text-gray-400 leading-relaxed">{a.descricao}</p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </>
      )}
    </>
  );
}

function metadeSemMovimento(mensal: { valor: number; comparacao?: number }[]): boolean {
  if (mensal.length === 0) return true;
  const atual = mensal[0]?.valor ?? 0;
  const anterior = mensal[0]?.comparacao ?? 0;
  return atual === 0 && anterior === 0;
}
