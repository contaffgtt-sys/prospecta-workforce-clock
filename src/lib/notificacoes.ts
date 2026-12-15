import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type Notificacao = {
  id: string;
  titulo: string;
  mensagem: string;
  tipo: string;
  lida: boolean;
  criado_em: string;
};

export const EVENTO_NOTIFICACOES = 'notificacoes:atualizadas';

function avisarMudanca() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_NOTIFICACOES));
}

export function useNotificacoes() {
  const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    const { data, error } = await supabase
      .from('notificacoes')
      .select('*')
      .order('criado_em', { ascending: false })
      .limit(100);
    if (error) {
      setErro('Não foi possível carregar as notificações.');
      setNotificacoes([]);
    } else {
      setErro(null);
      setNotificacoes((data as Notificacao[] | null) ?? []);
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  async function marcarLida(id: string, lida: boolean): Promise<boolean> {
    const { error } = await supabase.from('notificacoes').update({ lida }).eq('id', id);
    if (error) return false;
    setNotificacoes((atual) => atual.map((n) => (n.id === id ? { ...n, lida } : n)));
    avisarMudanca();
    return true;
  }

  async function marcarTodasLidas(): Promise<boolean> {
    const { error } = await supabase.from('notificacoes').update({ lida: true }).eq('lida', false);
    if (error) return false;
    setNotificacoes((atual) => atual.map((n) => ({ ...n, lida: true })));
    avisarMudanca();
    return true;
  }

  async function excluir(id: string): Promise<boolean> {
    const { error } = await supabase.from('notificacoes').delete().eq('id', id);
    if (error) return false;
    setNotificacoes((atual) => atual.filter((n) => n.id !== id));
    avisarMudanca();
    return true;
  }

  return { notificacoes, carregando, erro, recarregar, marcarLida, marcarTodasLidas, excluir };
}

/** Quantidade de notificações não lidas do usuário, atualizada quando alguma muda. */
export function useNaoLidas(): number {
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let ativo = true;
    const contar = () => {
      void supabase
        .from('notificacoes')
        .select('id', { count: 'exact', head: true })
        .eq('lida', false)
        .then(({ count, error }) => {
          if (ativo && !error) setTotal(count ?? 0);
        });
    };
    contar();
    window.addEventListener(EVENTO_NOTIFICACOES, contar);
    return () => {
      ativo = false;
      window.removeEventListener(EVENTO_NOTIFICACOES, contar);
    };
  }, []);

  return total;
}

export function tempoRelativo(dataIso: string): string {
  const diff = Date.now() - new Date(dataIso).getTime();
  const minutos = Math.floor(diff / 60000);
  if (minutos < 1) return 'agora mesmo';
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  return `há ${dias} dia${dias > 1 ? 's' : ''}`;
}

export async function criarNotificacao(
  titulo: string,
  mensagem: string,
  tipo: string = 'sistema'
): Promise<void> {
  const { error } = await supabase.from('notificacoes').insert({ titulo, mensagem, tipo });
  if (!error) avisarMudanca();
}
