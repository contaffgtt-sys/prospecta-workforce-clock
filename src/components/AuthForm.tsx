import { useState, FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { Radar, Loader2, CheckCircle2 } from 'lucide-react';

type Modo = 'login' | 'cadastro' | 'recuperar';

const TEXTOS: Record<Modo, { titulo: string; subtitulo: string; botao: string }> = {
  login: {
    titulo: 'Entrar na plataforma',
    subtitulo: 'Acesse sua conta para continuar sua prospecção.',
    botao: 'Entrar',
  },
  cadastro: {
    titulo: 'Criar conta',
    subtitulo: 'Comece a prospectar empresas em minutos.',
    botao: 'Criar conta',
  },
  recuperar: {
    titulo: 'Recuperar senha',
    subtitulo: 'Enviaremos um link de redefinição para o seu e-mail.',
    botao: 'Enviar link',
  },
};

// Mensagens de erro em português para os códigos do Supabase Auth.
function traduzirErro(mensagem: string): string {
  const m = mensagem.toLowerCase();
  if (m.includes('invalid login credentials'))
    return 'E-mail ou senha incorretos. Verifique e tente novamente.';
  if (m.includes('user already registered') || m.includes('already been registered'))
    return 'Este e-mail já possui uma conta. Faça login.';
  if (m.includes('rate limit') || m.includes('too many'))
    return 'Muitas tentativas. Aguarde alguns instantes e tente novamente.';
  if (m.includes('password') && m.includes('at least'))
    return 'A senha deve ter no mínimo 6 caracteres.';
  if (m.includes('valid email') || m.includes('invalid email'))
    return 'Informe um e-mail válido.';
  if (m.includes('email not confirmed'))
    return 'Confirme seu e-mail antes de entrar.';
  if (m.includes('failed to fetch') || m.includes('network'))
    return 'Falha de conexão. Verifique sua internet e tente novamente.';
  return 'Não foi possível concluir a operação. Tente novamente.';
}

export function AuthForm({ modo }: { modo: Modo }) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const textos = TEXTOS[modo];

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    setEnviando(true);

    try {
      if (modo === 'login') {
        const { error } = await supabaseAuth.signInWithPassword(email, senha);
        if (error) setErro(traduzirErro(error.message));
      } else if (modo === 'cadastro') {
        const { error, data } = await supabaseAuth.signUp(nome, email, senha);
        if (error) {
          setErro(traduzirErro(error.message));
        } else if (data.session) {
          setSucesso('Conta criada com sucesso! Bem-vindo à plataforma.');
        } else {
          setSucesso('Conta criada! Verifique seu e-mail para confirmar o acesso.');
        }
      } else {
        const { error } = await supabaseAuth.resetarSenha(email);
        if (error) {
          setErro(traduzirErro(error.message));
        } else {
          setSucesso('Se este e-mail estiver cadastrado, você receberá o link em instantes.');
        }
      }
    } catch {
      setErro('Falha de conexão. Verifique sua internet e tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  const inputClass =
    'w-full rounded-lg border border-neon-500/20 bg-base-900/80 py-2.5 px-4 text-sm text-gray-200 placeholder:text-gray-500 outline-none transition-all duration-200 focus:border-neon-500/60 focus:shadow-glow-sm';

  return (
    <div className="min-h-screen bg-base-950 grid-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md animate-fade-in">
        <div className="flex flex-col items-center mb-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-neon-500/15 border border-neon-500/40 text-neon-400 shadow-glow">
            <Radar size={24} />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-white tracking-wide">
            Prospecta <span className="text-neon-400">Ponto Pro</span>
          </h1>
          <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-gray-500 mt-1">
            Prospecção inteligente
          </p>
        </div>

        <div className="rounded-xl border border-neon-500/20 bg-base-800/80 p-6 sm:p-8 shadow-glow-sm">
          <h2 className="font-display text-lg font-bold text-white">{textos.titulo}</h2>
          <p className="mt-1 text-sm text-gray-400">{textos.subtitulo}</p>

          {erro && (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {erro}
            </div>
          )}
          {sucesso && (
            <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-start gap-2">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              {sucesso}
            </div>
          )}

          <form onSubmit={aoEnviar} className="mt-6 space-y-4">
            {modo === 'cadastro' && (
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
                  placeholder="Seu nome"
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-gray-400">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@empresa.com.br"
                className={inputClass}
              />
            </div>

            {modo !== 'recuperar' && (
              <div>
                <label htmlFor="senha" className="mb-1.5 block text-xs font-medium text-gray-400">
                  Senha
                </label>
                <input
                  id="senha"
                  type="password"
                  required
                  minLength={6}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Mínimo de 6 caracteres"
                  className={inputClass}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-neon-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all duration-200 hover:bg-neon-500 hover:shadow-glow disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {enviando && <Loader2 size={16} className="animate-spin" />}
              {textos.botao}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-gray-500 space-y-2">
            {modo === 'login' && (
              <>
                <p>
                  Esqueceu a senha?{' '}
                  <Link to="/recuperar-senha" className="text-neon-400 hover:text-neon-300 font-medium">
                    Recuperar senha
                  </Link>
                </p>
                <p>
                  Ainda não tem conta?{' '}
                  <Link to="/cadastro" className="text-neon-400 hover:text-neon-300 font-medium">
                    Criar conta
                  </Link>
                </p>
              </>
            )}
            {modo === 'cadastro' && (
              <p>
                Já tem conta?{' '}
                <Link to="/login" className="text-neon-400 hover:text-neon-300 font-medium">
                  Fazer login
                </Link>
              </p>
            )}
            {modo === 'recuperar' && (
              <p>
                Lembrou a senha?{' '}
                <Link to="/login" className="text-neon-400 hover:text-neon-300 font-medium">
                  Voltar ao login
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Encapsula as chamadas de autenticação para facilitar leitura.
import { supabase } from '@/lib/supabase';

const supabaseAuth = {
  signInWithPassword: (email: string, senha: string) =>
    supabase.auth.signInWithPassword({ email, password: senha }),
  signUp: (nome: string, email: string, senha: string) =>
    supabase.auth.signUp({
      email,
      password: senha,
      options: { data: { nome } },
    }),
  resetarSenha: (email: string) =>
    supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    }),
};
