import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { registrarAtividade } from '@/lib/atividades';
import {
  ETAPA_LABEL,
  SELECT_LEAD,
  STATUS_ORDEM,
  emailValido,
  encontrarDuplicado,
  inputClass,
  type EmpresaResumo,
  type Lead,
  type StatusLead,
} from '@/lib/leads';

type LeadFormModalProps = {
  lead?: Lead;
  leads: Lead[];
  empresas: EmpresaResumo[];
  statusInicial?: StatusLead;
  titulo?: string;
  onFechar: () => void;
  onSalvo: (lead: Lead) => void;
};

export function LeadFormModal({
  lead,
  leads,
  empresas,
  statusInicial = 'novo',
  titulo,
  onFechar,
  onSalvo,
}: LeadFormModalProps) {
  const [form, setForm] = useState({
    nome: lead?.nome ?? '',
    cargo: lead?.cargo ?? '',
    email: lead?.email ?? '',
    telefone: lead?.telefone ?? '',
    canal: lead?.canal ?? 'email',
    empresa_id: lead?.empresa_id ?? '',
    status: lead?.status ?? statusInicial,
    observacoes: lead?.observacoes ?? '',
  });
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    const nome = form.nome.trim();
    const email = form.email.trim();
    const telefone = form.telefone.trim();
    if (nome.length < 2) {
      setErro('Informe o nome do contato (mínimo de 2 caracteres).');
      return;
    }
    if (email && !emailValido(email)) {
      setErro('Informe um e-mail válido ou deixe o campo em branco.');
      return;
    }
    const duplicado = encontrarDuplicado(
      leads,
      { nome, email, telefone, empresa_id: form.empresa_id || null },
      lead?.id,
    );
    if (duplicado) {
      setErro(`Já existe um lead com esses dados: “${duplicado.nome}”. Edite o lead existente.`);
      return;
    }

    const dados = {
      nome,
      cargo: form.cargo.trim() || null,
      email: email || null,
      telefone: telefone || null,
      canal: form.canal,
      empresa_id: form.empresa_id || null,
      status: form.status,
      observacoes: form.observacoes.trim() || null,
    };

    setSalvando(true);
    const consulta = lead
      ? supabase.from('leads').update(dados).eq('id', lead.id)
      : supabase.from('leads').insert(dados);
    const { data, error } = await consulta.select(SELECT_LEAD).single();
    setSalvando(false);

    if (error || !data) {
      setErro('Não foi possível salvar o lead. Tente novamente.');
      return;
    }

    if (!lead) {
      await registrarAtividade('lead', 'Lead cadastrado', nome);
    } else if (lead.status !== dados.status) {
      await registrarAtividade(
        'status',
        'Etapa alterada',
        `${nome}: ${ETAPA_LABEL[lead.status as StatusLead] ?? lead.status} → ${ETAPA_LABEL[dados.status as StatusLead] ?? dados.status}`,
      );
    } else {
      await registrarAtividade('lead', 'Lead atualizado', nome);
    }
    onSalvo(data as Lead);
  }

  const tituloModal = titulo ?? (lead ? 'Editar lead' : 'Novo lead');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={tituloModal}
    >
      <div className="w-full max-w-md rounded-xl border border-neon-500/25 bg-base-800 p-6 shadow-glow animate-fade-in my-auto">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display text-base font-bold text-white">{tituloModal}</h3>
          <button
            onClick={onFechar}
            className="rounded-lg p-1.5 text-gray-400 hover:text-white hover:bg-white/5"
            aria-label="Fechar"
          >
            <X size={17} />
          </button>
        </div>

        {erro && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {erro}
          </div>
        )}

        <form onSubmit={aoEnviar} className="space-y-3" noValidate>
          <div>
            <label htmlFor="lead-nome" className="mb-1.5 block text-xs font-medium text-gray-400">
              Nome do contato *
            </label>
            <input
              id="lead-nome"
              type="text"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="lead-cargo" className="mb-1.5 block text-xs font-medium text-gray-400">
              Cargo
            </label>
            <input
              id="lead-cargo"
              type="text"
              value={form.cargo}
              onChange={(e) => setForm({ ...form, cargo: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-email" className="mb-1.5 block text-xs font-medium text-gray-400">
                E-mail
              </label>
              <input
                id="lead-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="lead-telefone" className="mb-1.5 block text-xs font-medium text-gray-400">
                Telefone
              </label>
              <input
                id="lead-telefone"
                type="tel"
                value={form.telefone}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-canal" className="mb-1.5 block text-xs font-medium text-gray-400">
                Canal preferido
              </label>
              <select
                id="lead-canal"
                value={form.canal}
                onChange={(e) => setForm({ ...form, canal: e.target.value })}
                className={inputClass}
              >
                <option value="email" className="bg-base-800">
                  E-mail
                </option>
                <option value="telefone" className="bg-base-800">
                  Telefone
                </option>
              </select>
            </div>
            <div>
              <label htmlFor="lead-status" className="mb-1.5 block text-xs font-medium text-gray-400">
                Etapa
              </label>
              <select
                id="lead-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputClass}
              >
                {STATUS_ORDEM.map((s) => (
                  <option key={s} value={s} className="bg-base-800">
                    {ETAPA_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="lead-empresa" className="mb-1.5 block text-xs font-medium text-gray-400">
              Empresa
            </label>
            <select
              id="lead-empresa"
              value={form.empresa_id}
              onChange={(e) => setForm({ ...form, empresa_id: e.target.value })}
              className={inputClass}
            >
              <option value="" className="bg-base-800">
                Sem empresa vinculada
              </option>
              {empresas.map((emp) => (
                <option key={emp.id} value={emp.id} className="bg-base-800">
                  {emp.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="lead-observacoes" className="mb-1.5 block text-xs font-medium text-gray-400">
              Observações
            </label>
            <textarea
              id="lead-observacoes"
              rows={3}
              value={form.observacoes}
              onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={salvando}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-neon-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all duration-200 hover:bg-neon-500 disabled:opacity-60"
          >
            {salvando && <Loader2 size={15} className="animate-spin" />}
            {lead ? 'Salvar alterações' : 'Criar lead'}
          </button>
        </form>
      </div>
    </div>
  );
}
