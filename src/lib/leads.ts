// Tipos e regras compartilhadas entre Meus leads, CRM, Dashboard e Relatórios.

export const STATUS_ORDEM = ['novo', 'qualificado', 'negociacao', 'proposta', 'ganho', 'perdido'] as const;
export type StatusLead = (typeof STATUS_ORDEM)[number];

export const STATUS_LABEL: Record<string, string> = {
  novo: 'Novo',
  qualificado: 'Qualificado',
  negociacao: 'Em negociação',
  proposta: 'Proposta enviada',
  ganho: 'Ganho',
  perdido: 'Perdido',
};

// Nome de cada etapa no funil do CRM.
export const ETAPA_LABEL: Record<StatusLead, string> = {
  novo: 'Prospecção',
  qualificado: 'Qualificação',
  negociacao: 'Negociação',
  proposta: 'Proposta enviada',
  ganho: 'Ganho',
  perdido: 'Perdido',
};

export const STATUS_STYLE: Record<string, string> = {
  novo: 'bg-sky-400/10 border-sky-400/30 text-sky-300',
  qualificado: 'bg-neon-500/10 border-neon-500/30 text-neon-300',
  negociacao: 'bg-emerald-400/10 border-emerald-400/30 text-emerald-300',
  proposta: 'bg-amber-400/10 border-amber-400/30 text-amber-300',
  ganho: 'bg-emerald-400/10 border-emerald-400/30 text-emerald-300',
  perdido: 'bg-red-400/10 border-red-400/30 text-red-300',
};

export type Lead = {
  id: string;
  nome: string;
  cargo: string | null;
  email: string | null;
  telefone: string | null;
  canal: string;
  status: string;
  favorito: boolean;
  observacoes: string | null;
  empresa_id: string | null;
  criado_em: string;
  empresas: { nome: string } | null;
};

export type EmpresaResumo = { id: string; nome: string };

export const SELECT_LEAD = '*, empresas(nome)';

export const inputClass =
  'w-full rounded-lg border border-neon-500/20 bg-base-900/80 py-2.5 px-4 text-sm text-gray-200 placeholder:text-gray-500 outline-none transition-all duration-200 focus:border-neon-500/60 focus:shadow-glow-sm';

export function iniciais(nome?: string | null): string {
  if (!nome) return '?';
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function normalizarTexto(valor: string | null | undefined): string {
  return (valor ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function soDigitos(valor: string | null | undefined): string {
  return (valor ?? '').replace(/\D/g, '');
}

export function emailValido(valor: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim());
}

type CandidatoLead = {
  nome: string;
  email?: string | null;
  telefone?: string | null;
  empresa_id?: string | null;
};

/**
 * Um lead é duplicado quando já existe outro com o mesmo e-mail, o mesmo telefone
 * (8 dígitos ou mais) ou o mesmo nome na mesma empresa.
 */
export function encontrarDuplicado<T extends CandidatoLead & { id: string }>(
  existentes: T[],
  candidato: CandidatoLead,
  ignorarId?: string,
): T | undefined {
  const email = normalizarTexto(candidato.email);
  const telefone = soDigitos(candidato.telefone);
  const nome = normalizarTexto(candidato.nome);
  const empresa = candidato.empresa_id ?? null;

  return existentes.find((l) => {
    if (l.id === ignorarId) return false;
    if (email && normalizarTexto(l.email) === email) return true;
    if (telefone.length >= 8 && soDigitos(l.telefone) === telefone) return true;
    return nome !== '' && normalizarTexto(l.nome) === nome && (l.empresa_id ?? null) === empresa;
  });
}

export function dataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
