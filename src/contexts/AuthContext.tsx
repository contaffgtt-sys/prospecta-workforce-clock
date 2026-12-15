import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export type Perfil = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  criado_em: string;
  atualizado_em: string;
};

type AuthContextValue = {
  session: Session | null;
  usuario: User | null;
  perfil: Perfil | null;
  carregando: boolean;
  isAdmin: boolean;
  recarregarPerfil: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({
  session: null,
  usuario: null,
  perfil: null,
  carregando: true,
  isAdmin: false,
  recarregarPerfil: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [carregando, setCarregando] = useState(true);

  const carregarPerfil = async (userId: string) => {
    const { data, error } = await supabase
      .from('perfis')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (!error) setPerfil(data);
  };

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        setSession(data.session);
        if (data.session?.user) await carregarPerfil(data.session.user.id);
        setCarregando(false);
      })
      .catch(() => setCarregando(false));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, novaSessao) => {
      setSession(novaSessao);
      if (novaSessao?.user) {
        (async () => {
          await carregarPerfil(novaSessao.user.id);
        })();
      } else {
        setPerfil(null);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const isAdmin =
    session?.user?.app_metadata?.['papel'] === 'admin' ||
    session?.user?.app_metadata?.['role'] === 'admin';

  return (
    <AuthContext.Provider
      value={{
        session,
        usuario: session?.user ?? null,
        perfil,
        carregando,
        isAdmin,
        recarregarPerfil: async () => {
          if (session?.user) await carregarPerfil(session.user.id);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
