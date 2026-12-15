import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type Notificacao = {
  id: string;
  titulo: string;
  mensagem: string;
  tipo: string;
  lida: boolean;
  criado_em: string;
};

export function useNotificacoes() {
  const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    (async () => {
      const { data, error } = await supabase
        .from('notificacoes')
        .select('*')
        .order('criado_em', { ascending: false })
        .limit(50);
      if (!ativo) return;
      if (error) {
        setErro('Não foi possível carregar as notificações.');
        setNotificacoes([]);
      } else {
        setNotificacoes(data ?? []);
      }
      setCarregando(false);
    })();

    return () => {
      ativo = false;
    };
  }, []);

  return { notificacoes, carregando, erro };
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
  await supabase.from('notificacoes').insert({ titulo, mensagem, tipo });
}
