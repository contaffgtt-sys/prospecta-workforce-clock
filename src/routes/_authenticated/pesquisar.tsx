import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Search,
  Filter,
  Building2,
  MapPin,
  Plus,
  Loader2,
  CheckCircle2,
  Globe,
  Phone,
  Mail,
  Info,
  BookmarkPlus,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { criarNotificacao } from '@/lib/notificacoes';
import { registrarAtividade, registrarPesquisa } from '@/lib/atividades';
import { buscarEmpresasExternas } from '@/lib/busca-empresas.functions';
import { LISTA_UFS, type EmpresaExterna } from '@/lib/busca-empresas';
import { inputClass, normalizarTexto } from '@/lib/leads';
import { useConfigPlataforma } from '@/lib/plataforma';

export const Route = createFileRoute('/_authenticated/pesquisar')({
  head: () => ({
    meta: [
      { title: 'Pesquisar empresas — Prospecta Ponto Pro' },
      { name: 'description', content: 'Encontre empresas por cidade, setor e segmento.' },
      { property: 'og:title', content: 'Pesquisar empresas — Prospecta Ponto Pro' },
      { property: 'og:description', content: 'Encontre empresas por cidade, setor e segmento.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: PesquisarEmpresas,
});

type Empresa = {
  id: string;
  nome: string;
  setor: string | null;
  cidade: string | null;
  estado: string | null;
  porte: string | null;
  site: string | null;
  score: number;
};

type Situacao = 'salvando' | 'salva' | 'lead';

function chaveEmpresa(nome: string, cidade: string | null): string {
  return `${normalizarTexto(nome)}|${normalizarTexto(cidade)}`;
}

function observacoesDaFonte(e: EmpresaExterna): string | null {
  const partes = [
    e.endereco ? `Endereço: ${e.endereco}` : null,
    e.bairro ? `Bairro: ${e.bairro}` : null,
    e.cep ? `CEP: ${e.cep}` : null,
    e.telefone ? `Telefone: ${e.telefone}` : null,
    e.email ? `E-mail: ${e.email}` : null,
  ].filter(Boolean);
  if (partes.length === 0) return null;
  return `${partes.join(' · ')} · Fonte: OpenStreetMap`;
}

function PesquisarEmpresas() {
  const config = useConfigPlataforma();
  const buscarNoServidor = useServerFn(buscarEmpresasExternas);

  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [setor, setSetor] = useState('Todos');
  const [busca, setBusca] = useState('');
  const [leadsCriados, setLeadsCriados] = useState<Set<string>>(new Set());

  const [cidade, setCidade] = useState('');
  const [estado, setEstado] = useState('');
  const [segmento, setSegmento] = useState('');
  const [nomeExterno, setNomeExterno] = useState('');
  const [empresasExternas, setEmpresasExternas] = useState<EmpresaExterna[]>([]);
  const [pesquisou, setPesquisou] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [situacoes, setSituacoes] = useState<Record<string, Situacao>>({});

  async function carregarEmpresas() {
    const { data, error } = await supabase
      .from('empresas')
      .select('id, nome, setor, cidade, estado, porte, site, score')
      .order('criado_em', { ascending: false })
      .limit(500);
    if (error) {
      setErro('Não foi possível carregar as empresas.');
      setEmpresas([]);
    } else {
      setErro(null);
      setEmpresas((data as Empresa[] | null) ?? []);
    }
    setCarregando(false);
  }

  useEffect(() => {
    void carregarEmpresas();
  }, []);

  function marcar(id: string, situacao: Situacao | null) {
    setSituacoes((atual) => {
      const novo = { ...atual };
      if (situacao) novo[id] = situacao;
      else delete novo[id];
      return novo;
    });
  }

  async function pesquisarExternas(e: FormEvent) {
    e.preventDefault();
    if (buscando) return;
    if (cidade.trim().length < 2) {
      setErroBusca('Informe a cidade para pesquisar.');
      return;
    }

    setBuscando(true);
    setErroBusca(null);
    setEmpresasExternas([]);
    setPesquisou(false);

    try {
      const { data: sessao } = await supabase.auth.getSession();
      const token = sessao.session?.access_token;
      if (!token) {
        setErroBusca('Sua sessão expirou. Entre novamente para pesquisar.');
        return;
      }
      const resposta = await buscarNoServidor({
        data: {
          cidade: cidade.trim(),
          estado: estado.trim(),
          segmento: segmento.trim(),
          nome: nomeExterno.trim(),
          limite: config.limite_resultados_pesquisa,
        },
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resposta.ok) {
        setErroBusca(resposta.erro);
        return;
      }
      setEmpresasExternas(resposta.resultados);
      setPesquisou(true);
      const termo = [cidade.trim(), estado.trim(), segmento.trim(), nomeExterno.trim()]
        .filter(Boolean)
        .join(' · ');
      await registrarPesquisa(`Busca externa: ${termo}`, resposta.resultados.length);
    } catch {
      setErroBusca('Não foi possível pesquisar agora. Verifique sua conexão e tente novamente.');
    } finally {
      setBuscando(false);
    }
  }

  /** Devolve o UUID da empresa na conta do usuário, criando-a só se ainda não existir. */
  async function garantirEmpresa(ext: EmpresaExterna): Promise<string | null> {
    const cidadeEmpresa = ext.cidade ?? cidade.trim();
    const local = empresas.find((e) => chaveEmpresa(e.nome, e.cidade) === chaveEmpresa(ext.nome, cidadeEmpresa));
    if (local) return local.id;

    const { data: existente, error: erroConsulta } = await supabase
      .from('empresas')
      .select('id')
      .eq('nome', ext.nome)
      .eq('cidade', cidadeEmpresa)
      .limit(1)
      .maybeSingle();
    if (erroConsulta) {
      setErroBusca('Não foi possível verificar se a empresa já existe.');
      return null;
    }
    if (existente) return (existente as { id: string }).id;

    const { data: nova, error } = await supabase
      .from('empresas')
      .insert({
        nome: ext.nome,
        setor: ext.categoria,
        cidade: cidadeEmpresa,
        estado: ext.estado,
        site: ext.site,
        observacoes: observacoesDaFonte(ext),
      })
      .select('id')
      .single();
    if (error || !nova) {
      setErroBusca('Não foi possível salvar a empresa.');
      return null;
    }
    await registrarAtividade('empresa', 'Empresa adicionada', `${ext.nome} — ${cidadeEmpresa}`);
    await carregarEmpresas();
    return (nova as { id: string }).id;
  }

  async function salvarEmpresa(ext: EmpresaExterna) {
    setErroBusca(null);
    marcar(ext.id, 'salvando');
    const id = await garantirEmpresa(ext);
    marcar(ext.id, id ? 'salva' : null);
  }

  /** Cria um lead ligado à empresa, a menos que ela já tenha um contato genérico. */
  async function criarLeadDaEmpresa(
    empresaId: string,
    nomeEmpresa: string,
    contato: { telefone: string | null; email: string | null },
  ): Promise<'criado' | 'existente' | 'erro'> {
    const nomeLead = `Contato — ${nomeEmpresa}`;
    const { data: existente, error: erroConsulta } = await supabase
      .from('leads')
      .select('id')
      .eq('empresa_id', empresaId)
      .eq('nome', nomeLead)
      .limit(1)
      .maybeSingle();
    if (erroConsulta) return 'erro';
    if (existente) return 'existente';

    const { error } = await supabase.from('leads').insert({
      nome: nomeLead,
      empresa_id: empresaId,
      telefone: contato.telefone,
      email: contato.email,
      canal: contato.telefone && !contato.email ? 'telefone' : 'email',
    });
    if (error) return 'erro';

    await criarNotificacao(
      'Novo lead adicionado',
      `A empresa “${nomeEmpresa}” foi adicionada à sua lista de leads.`,
      'lead',
    );
    await registrarAtividade('lead', 'Lead criado a partir de pesquisa', nomeEmpresa);
    return 'criado';
  }

  async function adicionarExternaAosLeads(ext: EmpresaExterna) {
    setErroBusca(null);
    const anterior = situacoes[ext.id] ?? null;
    marcar(ext.id, 'salvando');
    const empresaId = await garantirEmpresa(ext);
    if (!empresaId) {
      marcar(ext.id, anterior === 'salvando' ? null : anterior);
      return;
    }
    const resultado = await criarLeadDaEmpresa(empresaId, ext.nome, {
      telefone: ext.telefone,
      email: ext.email,
    });
    if (resultado === 'erro') {
      setErroBusca('Empresa salva, mas não foi possível criar o lead.');
      marcar(ext.id, 'salva');
      return;
    }
    marcar(ext.id, 'lead');
  }

  async function adicionarAosLeads(empresa: Empresa) {
    const resultado = await criarLeadDaEmpresa(empresa.id, empresa.nome, { telefone: null, email: null });
    if (resultado === 'erro') {
      setErro('Não foi possível adicionar aos leads. Tente novamente.');
      return;
    }
    setErro(null);
    setLeadsCriados((prev) => new Set(prev).add(empresa.id));
  }

  const setoresDisponiveis = [
    'Todos',
    ...Array.from(new Set(empresas.map((e) => e.setor).filter((s): s is string => Boolean(s)))),
  ];

  const resultados = empresas.filter((r) => {
    const combinaSetor = setor === 'Todos' || r.setor === setor;
    const termo = normalizarTexto(busca);
    const combinaBusca =
      termo === '' ||
      normalizarTexto(r.nome).includes(termo) ||
      normalizarTexto(r.cidade).includes(termo);
    return combinaSetor && combinaBusca;
  });

  async function aplicarFiltros() {
    await registrarPesquisa(
      [busca.trim(), setor !== 'Todos' ? `setor: ${setor}` : null].filter(Boolean).join(' · ') ||
        'Todas as empresas',
      resultados.length,
    );
  }

  const chavesSalvas = new Set(empresas.map((e) => chaveEmpresa(e.nome, e.cidade)));

  return (
    <>
      <PageHeader
        title="Pesquisar empresas"
        subtitle="Busque empresas em fontes públicas por cidade, estado, segmento e nome, e salve as que interessam na sua conta."
      />

      <Panel title="Busca externa de empresas" action={<Globe size={16} className="text-neon-400" />}>
        {!config.pesquisa_externa_ativa ? (
          <p className="text-sm text-amber-300">
            A pesquisa externa foi desativada temporariamente pelo administrador da plataforma.
          </p>
        ) : (
          <form onSubmit={pesquisarExternas} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="busca-cidade" className="mb-1.5 block text-xs font-medium text-gray-400">
                  Cidade *
                </label>
                <input
                  id="busca-cidade"
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  placeholder="Ex.: Porto Alegre"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="busca-estado" className="mb-1.5 block text-xs font-medium text-gray-400">
                  Estado
                </label>
                <select
                  id="busca-estado"
                  value={estado}
                  onChange={(e) => setEstado(e.target.value)}
                  className={inputClass}
                >
                  <option value="" className="bg-base-800">
                    Todos os estados
                  </option>
                  {LISTA_UFS.map((uf) => (
                    <option key={uf} value={uf} className="bg-base-800">
                      {uf}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="busca-segmento" className="mb-1.5 block text-xs font-medium text-gray-400">
                  Segmento
                </label>
                <input
                  id="busca-segmento"
                  value={segmento}
                  onChange={(e) => setSegmento(e.target.value)}
                  placeholder="Ex.: restaurantes, farmácias, imobiliárias"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="busca-nome" className="mb-1.5 block text-xs font-medium text-gray-400">
                  Nome da empresa
                </label>
                <input
                  id="busca-nome"
                  value={nomeExterno}
                  onChange={(e) => setNomeExterno(e.target.value)}
                  placeholder="Opcional"
                  className={inputClass}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={buscando}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-neon-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-all duration-200 hover:bg-neon-500 hover:shadow-glow disabled:opacity-60 sm:w-auto"
            >
              {buscando ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              {buscando ? 'Pesquisando...' : 'Pesquisar empresas'}
            </button>

            {buscando && (
              <p className="text-xs text-gray-500">
                A consulta à fonte pública pode levar até um minuto em cidades grandes.
              </p>
            )}
            {erroBusca && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {erroBusca}
              </div>
            )}

            <p className="flex items-start gap-2 text-xs text-gray-500">
              <Info size={13} className="mt-0.5 shrink-0" />
              Os dados vêm do OpenStreetMap, uma base pública e colaborativa. Nem todas as empresas
              estão cadastradas nela, e telefone, e-mail e site só aparecem quando informados na fonte.
            </p>
          </form>
        )}
      </Panel>

      {pesquisou && (
        <div className="mt-6">
          <Panel title={`${empresasExternas.length} empresas encontradas na busca externa`}>
            {empresasExternas.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">
                Nenhuma empresa encontrada. Confira o nome da cidade e o estado, ou tente outro segmento.
              </p>
            ) : (
              <ul className="divide-y divide-neon-500/10">
                {empresasExternas.map((empresa) => {
                  const situacao = situacoes[empresa.id];
                  const jaSalva =
                    situacao === 'salva' ||
                    situacao === 'lead' ||
                    chavesSalvas.has(chaveEmpresa(empresa.nome, empresa.cidade));
                  return (
                    <li
                      key={empresa.id}
                      className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white">{empresa.nome}</p>
                        <div className="mt-1 space-y-1 text-xs text-gray-400">
                          {empresa.categoria && <p className="text-neon-300">{empresa.categoria}</p>}
                          <p className="flex items-start gap-1.5">
                            <MapPin size={12} className="mt-0.5 shrink-0" />
                            <span>
                              {[
                                empresa.endereco,
                                empresa.bairro,
                                [empresa.cidade, empresa.estado].filter(Boolean).join(' - '),
                                empresa.cep,
                              ]
                                .filter(Boolean)
                                .join(', ')}
                            </span>
                          </p>
                          {empresa.telefone && (
                            <p className="flex items-center gap-1.5">
                              <Phone size={12} className="shrink-0" /> {empresa.telefone}
                            </p>
                          )}
                          {empresa.email && (
                            <p className="flex items-center gap-1.5">
                              <Mail size={12} className="shrink-0" /> {empresa.email}
                            </p>
                          )}
                          {empresa.site && (
                            <p className="flex items-center gap-1.5">
                              <Globe size={12} className="shrink-0" />
                              <a
                                href={empresa.site}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="truncate text-neon-400 underline"
                              >
                                {empresa.site}
                              </a>
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                        <button
                          onClick={() => salvarEmpresa(empresa)}
                          disabled={jaSalva || situacao === 'salvando'}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-base-600 px-3 py-1.5 text-xs font-medium text-gray-300 transition-all duration-200 hover:border-neon-500/40 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {jaSalva ? <CheckCircle2 size={13} /> : <BookmarkPlus size={13} />}
                          {jaSalva ? 'Empresa salva' : 'Salvar empresa'}
                        </button>
                        <button
                          onClick={() => adicionarExternaAosLeads(empresa)}
                          disabled={situacao === 'lead' || situacao === 'salvando'}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-neon-500/30 bg-neon-500/10 px-3 py-1.5 text-xs font-medium text-neon-300 transition-all duration-200 hover:bg-neon-500/20 hover:shadow-glow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {situacao === 'salvando' ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : situacao === 'lead' ? (
                            <CheckCircle2 size={13} />
                          ) : (
                            <Plus size={13} />
                          )}
                          {situacao === 'lead' ? 'Adicionada aos leads' : 'Adicionar aos leads'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      )}

      {erro && (
        <div className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {erro}
        </div>
      )}

      <div className="mt-6">
        <Panel title="Empresas salvas na sua conta" action={<Filter size={16} className="text-neon-400" />}>
          <div className="space-y-5">
            <div className="relative">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void aplicarFiltros();
                  }
                }}
                type="text"
                aria-label="Buscar nas empresas salvas"
                placeholder="Buscar por nome ou cidade... (Enter registra a pesquisa)"
                className="w-full rounded-lg border border-neon-500/20 bg-base-900/80 py-2.5 pl-10 pr-4 text-sm text-gray-200 placeholder:text-gray-500 outline-none transition-all duration-200 focus:border-neon-500/60 focus:shadow-glow-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {setoresDisponiveis.map((s) => (
                <button
                  key={s}
                  onClick={() => setSetor(s)}
                  className={[
                    'rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 border',
                    setor === s
                      ? 'bg-neon-500/20 border-neon-500/50 text-neon-300 shadow-glow-sm'
                      : 'border-base-600 text-gray-400 hover:text-white hover:border-neon-500/40',
                  ].join(' ')}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title={carregando ? 'Carregando...' : `${resultados.length} empresas salvas`}>
          {carregando && (
            <div className="flex justify-center py-10">
              <Loader2 size={24} className="text-neon-400 animate-spin" />
            </div>
          )}

          {!carregando && resultados.length === 0 && (
            <div className="py-10 text-center">
              <CheckCircle2 size={28} className="mx-auto text-neon-500/50" />
              <p className="mt-3 text-sm text-gray-500">
                {empresas.length === 0
                  ? 'Nenhuma empresa salva ainda. Use a busca externa acima para encontrar e salvar empresas.'
                  : 'Nenhuma empresa salva corresponde aos filtros.'}
              </p>
            </div>
          )}

          {!carregando && resultados.length > 0 && (
            <ul className="divide-y divide-neon-500/10">
              {resultados.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neon-500/10 border border-neon-500/25 text-neon-400">
                      <Building2 size={17} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{r.nome}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
                        {(r.cidade || r.estado) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={11} /> {[r.cidade, r.estado].filter(Boolean).join(', ')}
                          </span>
                        )}
                        {r.setor && <span>{r.setor}</span>}
                        {r.porte && <span>{r.porte}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 sm:justify-end">
                    {r.score > 0 && (
                      <span className="rounded-full border border-neon-500/30 bg-neon-500/10 px-2.5 py-1 font-mono text-xs text-neon-300">
                        score {r.score}
                      </span>
                    )}
                    <button
                      onClick={() => adicionarAosLeads(r)}
                      disabled={leadsCriados.has(r.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neon-500/30 bg-neon-500/10 px-3 py-1.5 text-xs font-medium text-neon-300 transition-all duration-200 hover:bg-neon-500/20 hover:shadow-glow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {leadsCriados.has(r.id) ? (
                        <>
                          <CheckCircle2 size={13} /> Nos seus leads
                        </>
                      ) : (
                        <>
                          <Plus size={13} /> Adicionar aos leads
                        </>
                      )}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
