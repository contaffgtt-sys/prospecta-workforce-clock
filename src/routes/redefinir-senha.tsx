import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/redefinir-senha')({
  head: () => ({
    meta: [
      { title: 'Definir nova senha — Prospecta Ponto Pro' },
      { name: 'description', content: 'Escolha uma nova senha para a sua conta.' },
      { property: 'og:title', content: 'Definir nova senha — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Escolha uma nova senha para a sua conta.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: RedefinirSenha,
});

import { useState, FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

function RedefinirSenha() {
  const navigate = useNavigate();
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha.length < 6) {
      setErro('A senha deve ter no mínimo 6 caracteres.');
      return;
    }
    if (senha !== confirmar) {
      setErro('As senhas não coincidem.');
      return;
    }
    setEnviando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setEnviando(false);
    if (error) {
      setErro('Não foi possível redefinir a senha. O link pode ter expirado — solicite um novo.');
      return;
    }
    setSucesso(true);
    setTimeout(() => navigate({ to: '/', replace: true }), 1800);
  }

  const inputClass =
    'w-full rounded-lg border border-neon-500/20 bg-base-900/80 py-2.5 px-4 text-sm text-gray-200 placeholder:text-gray-500 outline-none transition-all duration-200 focus:border-neon-500/60 focus:shadow-glow-sm';

  return (
    <div className="min-h-screen bg-base-950 grid-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-neon-500/20 bg-base-800/80 p-6 sm:p-8 shadow-glow-sm animate-fade-in">
        <h1 className="font-display text-lg font-bold text-white">Definir nova senha</h1>
        <p className="mt-1 text-sm text-gray-400">
          Escolha uma nova senha com no mínimo 6 caracteres.
        </p>

        {erro && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {erro}
          </div>
        )}
        {sucesso && (
          <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-start gap-2">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            Senha redefinida! Redirecionando para o sistema...
          </div>
        )}

        <form onSubmit={aoEnviar} className="mt-6 space-y-4">
          <input
            type="password"
            required
            minLength={6}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder="Nova senha"
            className={inputClass}
          />
          <input
            type="password"
            required
            minLength={6}
            value={confirmar}
            onChange={(e) => setConfirmar(e.target.value)}
            placeholder="Confirmar nova senha"
            className={inputClass}
          />
          <button
            type="submit"
            disabled={enviando || sucesso}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-neon-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all duration-200 hover:bg-neon-500 hover:shadow-glow disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {enviando && <Loader2 size={16} className="animate-spin" />}
            Redefinir senha
          </button>
        </form>
      </div>
    </div>
  );
}
