import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/perfil')({
  head: () => ({
    meta: [
      { title: 'Meu perfil — Prospecta Ponto Pro' },
      { name: 'description', content: 'Gerencie suas informações pessoais.' },
      { property: 'og:title', content: 'Meu perfil — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Gerencie suas informações pessoais.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: MeuPerfil,
});

import { useState, FormEvent } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui';
import { Mail, Calendar, ShieldCheck, Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

function MeuPerfil() {
  const { perfil, usuario, recarregarPerfil } = useAuth();
  const [nome, setNome] = useState(perfil?.nome ?? '');
  const [telefone, setTelefone] = useState(perfil?.telefone ?? '');
  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function aoSalvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(false);
    setSalvando(true);
    const { error } = await supabase
      .from('perfis')
      .update({ nome, telefone: telefone || null })
      .eq('id', perfil!.id);
    setSalvando(false);
    if (error) {
      setErro('Não foi possível salvar. Tente novamente.');
      return;
    }
    await recarregarPerfil();
    setSucesso(true);
    setTimeout(() => setSucesso(false), 3000);
  }

  const inputClass =
    'w-full rounded-lg border border-neon-500/20 bg-base-900/80 py-2.5 px-4 text-sm text-gray-200 placeholder:text-gray-500 outline-none transition-all duration-200 focus:border-neon-500/60 focus:shadow-glow-sm';

  if (!perfil) return null;

  return (
    <>
      <PageHeader
        title="Meu perfil"
        subtitle="Gerencie suas informações pessoais e preferências."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Panel title="Identidade">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-neon-500/15 border-2 border-neon-500/40 font-display text-2xl font-bold text-neon-300 shadow-glow-sm">
                {perfil.nome
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase())
                  .join('')}
              </div>
              <p className="mt-4 font-display text-lg font-bold text-white">
                {perfil.nome}
              </p>
              <p className="text-sm text-gray-500">{perfil.email}</p>
              <span className="mt-3 rounded-full border border-neon-500/30 bg-neon-500/10 px-3 py-1 font-mono text-xs text-neon-300">
                Plano Starter
              </span>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Panel title="Dados da conta">
            <dl className="space-y-4">
              {[
                { icone: Mail, rotulo: 'E-mail', valor: perfil.email },
                {
                  icone: Calendar,
                  rotulo: 'Membro desde',
                  valor: new Date(perfil.criado_em).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  }),
                },
                {
                  icone: ShieldCheck,
                  rotulo: 'Nível de acesso',
                  valor: usuario?.app_metadata?.['papel'] === 'admin' ? 'Administrador' : 'Usuário padrão',
                },
              ].map((d) => (
                <div
                  key={d.rotulo}
                  className="flex items-center gap-3 rounded-lg border border-neon-500/10 bg-base-900/60 px-4 py-3"
                >
                  <d.icone size={16} className="text-neon-400" />
                  <div>
                    <dt className="text-xs text-gray-500">{d.rotulo}</dt>
                    <dd className="text-sm text-gray-200">{d.valor}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Editar perfil">
            {erro && (
              <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {erro}
              </div>
            )}
            {sucesso && (
              <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-start gap-2">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                Perfil atualizado com sucesso.
              </div>
            )}
            <form onSubmit={aoSalvar} className="space-y-4">
              <div>
                <label htmlFor="nome" className="mb-1.5 block text-xs font-medium text-gray-400">
                  Nome completo
                </label>
                <input
                  id="nome"
                  type="text"
                  required
                  minLength={2}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="telefone" className="mb-1.5 block text-xs font-medium text-gray-400">
                  Telefone (opcional)
                </label>
                <input
                  id="telefone"
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(11) 99999-0000"
                  className={inputClass}
                />
              </div>
              <button
                type="submit"
                disabled={salvando}
                className="inline-flex items-center gap-2 rounded-lg bg-neon-600 px-5 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all duration-200 hover:bg-neon-500 hover:shadow-glow disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {salvando && <Loader2 size={15} className="animate-spin" />}
                Salvar alterações
              </button>
            </form>
          </Panel>
        </div>
      </div>
    </>
  );
}
