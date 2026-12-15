import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/leads')({
  head: () => ({
    meta: [
      { title: 'Meus leads — Prospecta Ponto Pro' },
      { name: 'description', content: 'Todos os contatos que você prospectou.' },
      { property: 'og:title', content: 'Meus leads — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Todos os contatos que você prospectou.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: MeusLeads,
});

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui';
import { Mail, Phone, Building2, Loader2, Plus, X, CheckCircle2, Star } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { registrarAtividade } from '@/lib/atividades';
import { useAuth } from '@/contexts/AuthContext';

type Lead = {
  id: string;
  nome: string;
  cargo: string | null;
  email: string | null;
  telefone: string | null;
  canal: string;
  status: string;
  favorito: boolean;
  empresa_id: string | null;
  empresas: { nome: string } | null;
};

const STATUS_LABEL: Record<string, string> = {
  novo: 'Novo',
  qualificado: 'Qualificado',
  negociacao: 'Em negociação',
  proposta: 'Proposta enviada',
  ganho: 'Ganho',
  perdido: 'Perdido',
};

const STATUS_STYLE: Record<string, string> = {
  novo: 'bg-sky-400/10 border-sky-400/30 text-sky-300',
  qualificado: 'bg-neon-500/10 border-neon-500/30 text-neon-300',
  negociacao: 'bg-emerald-400/10 border-emerald-400/30 text-emerald-300',
  proposta: 'bg-amber-400/10 border-amber-400/30 text-amber-300',
  ganho: 'bg-emerald-400/10 border-emerald-400/30 text-emerald-300',
  perdido: 'bg-red-400/10 border-red-400/30 text-red-300',
};

type Empresa = { id: string; nome: string };

function MeusLeads() {
  const { perfil } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [novo, setNovo] = useState({ nome: '', cargo: '', email: '', telefone: '', empresa_id: '' });

  async function carregar() {
    setCarregando(true);
    const { data, error } = await supabase
      .from('leads')
      .select('*, empresas(nome)')
      .order('criado_em', { ascending: false });
    if (error) {
      setErro('Não foi possível carregar seus leads.');
      setLeads([]);
    } else {
      setErro(null);
      setLeads((data as Lead[]) ?? []);
    }
    setCarregando(false);
  }

  useEffect(() => {
    (async () => {
      await carregar();
      const { data: emp } = await supabase.from('empresas').select('id, nome').order('nome');
      setEmpresas(emp ?? []);
    })();
  }, []);

  async function criarLead(e: React.FormEvent) {
    e.preventDefault();
    if (!novo.nome.trim()) return;
    setSalvando(true);
    const { error } = await supabase.from('leads').insert({
      nome: novo.nome.trim(),
      cargo: novo.cargo || null,
      email: novo.email || null,
      telefone: novo.telefone || null,
      empresa_id: novo.empresa_id || null,
    });
    setSalvando(false);
    if (error) {
      setErro('Não foi possível criar o lead. Tente novamente.');
      return;
    }
    setModalAberto(false);
    setNovo({ nome: '', cargo: '', email: '', telefone: '', empresa_id: '' });
    await registrarAtividade('lead', 'Lead cadastrado', novo.nome.trim());
    await carregar();
  }

  const inputClass =
    'w-full rounded-lg border border-neon-500/20 bg-base-900/80 py-2.5 px-4 text-sm text-gray-200 placeholder:text-gray-500 outline-none transition-all duration-200 focus:border-neon-500/60 focus:shadow-glow-sm';

  return (
    <>
      <PageHeader
        title="Meus leads"
        subtitle="Todos os contatos que você prospectou, salvos com segurança na sua conta."
        actions={
          <button
            onClick={() => setModalAberto(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-neon-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all duration-200 hover:bg-neon-500 hover:shadow-glow"
          >
            <Plus size={16} />
            Novo lead
          </button>
        }
      />

      {erro && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {erro}
        </div>
      )}

      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl border border-neon-500/25 bg-base-800 p-6 shadow-glow animate-fade-in">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-base font-bold text-white">Novo lead</h3>
              <button
                onClick={() => setModalAberto(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:text-white hover:bg-white/5"
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={criarLead} className="space-y-3">
              <input
                type="text"
                required
                minLength={2}
                value={novo.nome}
                onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
                placeholder="Nome do contato *"
                className={inputClass}
              />
              <input
                type="text"
                value={novo.cargo}
                onChange={(e) => setNovo({ ...novo, cargo: e.target.value })}
                placeholder="Cargo"
                className={inputClass}
              />
              <input
                type="email"
                value={novo.email}
                onChange={(e) => setNovo({ ...novo, email: e.target.value })}
                placeholder="E-mail"
                className={inputClass}
              />
              <input
                type="tel"
                value={novo.telefone}
                onChange={(e) => setNovo({ ...novo, telefone: e.target.value })}
                placeholder="Telefone"
                className={inputClass}
              />
              <select
                value={novo.empresa_id}
                onChange={(e) => setNovo({ ...novo, empresa_id: e.target.value })}
                className={inputClass}
              >
                <option value="">Sem empresa vinculada</option>
                {empresas.map((emp) => (
                  <option key={emp.id} value={emp.id} className="bg-base-800">
                    {emp.nome}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={salvando}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-neon-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all duration-200 hover:bg-neon-500 disabled:opacity-60"
              >
                {salvando && <Loader2 size={15} className="animate-spin" />}
                Criar lead
              </button>
            </form>
          </div>
        </div>
      )}

      <Panel title={carregando ? 'Carregando...' : `${leads.length} leads`}>
        {carregando && (
          <div className="flex justify-center py-10">
            <Loader2 size={24} className="text-neon-400 animate-spin" />
          </div>
        )}

        {!carregando && !erro && leads.length === 0 && (
          <div className="py-10 text-center">
            <CheckCircle2 size={28} className="mx-auto text-neon-500/50" />
            <p className="mt-3 text-sm text-gray-500">
              Nenhum lead ainda. Use “Pesquisar empresas” ou crie um lead manualmente.
            </p>
          </div>
        )}

        {!carregando && leads.length > 0 && (
          <ul className="divide-y divide-neon-500/10">
            {leads.map((l) => (
              <li
                key={l.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neon-500/15 border border-neon-500/30 font-display text-sm font-bold text-neon-300">
                    {l.nome
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase())
                      .join('')}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{l.nome}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
                      {l.empresas?.nome && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 size={11} /> {l.empresas.nome}
                        </span>
                      )}
                      {l.cargo && <span>{l.cargo}</span>}
                      {l.email && <span>{l.email}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 sm:justify-end">
                  {(l.email || l.telefone) && (
                    <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                      {l.canal === 'telefone' ? <Phone size={12} /> : <Mail size={12} />}
                      {l.canal === 'telefone' ? 'Telefone' : 'E-mail'}
                    </span>
                  )}
                  <select
                    value={l.status}
                    onChange={async (e) => {
                      const statusAnterior = l.status;
                      const novoStatus = e.target.value;
                      await supabase.from('leads').update({ status: novoStatus }).eq('id', l.id);
                      await registrarAtividade(
                        'status',
                        'Status alterado',
                        `${l.nome}: ${STATUS_LABEL[statusAnterior] ?? statusAnterior} → ${STATUS_LABEL[novoStatus] ?? novoStatus}`
                      );
                      await carregar();
                    }}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium outline-none cursor-pointer ${STATUS_STYLE[l.status] ?? 'bg-base-700 border-base-600 text-gray-300'}`}
                  >
                    {Object.entries(STATUS_LABEL).map(([valor, rotulo]) => (
                      <option key={valor} value={valor} className="bg-base-800">
                        {rotulo}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={async () => {
                      await supabase.from('leads').update({ favorito: !l.favorito }).eq('id', l.id);
                      await registrarAtividade(
                        'favorito',
                        l.favorito ? 'Lead removido dos favoritos' : 'Lead marcado como favorito',
                        l.nome
                      );
                      await carregar();
                    }}
                    className={`rounded-lg p-1.5 transition-colors ${
                      l.favorito
                        ? 'text-amber-300 hover:bg-amber-400/10'
                        : 'text-gray-600 hover:text-amber-300 hover:bg-amber-400/10'
                    }`}
                    aria-label={l.favorito ? 'Remover dos favoritos' : 'Marcar como favorito'}
                    title={l.favorito ? 'Remover dos favoritos' : 'Marcar como favorito'}
                  >
                    <Star size={14} fill={l.favorito ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    onClick={async () => {
                      await supabase.from('leads').delete().eq('id', l.id);
                      await carregar();
                    }}
                    className="rounded-lg p-1.5 text-gray-500 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                    aria-label="Excluir lead"
                  >
                    <X size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
