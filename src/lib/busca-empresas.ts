// Lógica pura da pesquisa externa de empresas (OpenStreetMap / Overpass).
// Sem acesso à rede aqui: este arquivo é seguro para o navegador e para testes.

export type EmpresaExterna = {
  id: string;
  nome: string;
  categoria: string | null;
  endereco: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  cep: string | null;
  telefone: string | null;
  email: string | null;
  site: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type FiltrosBusca = {
  cidade: string;
  estado: string;
  segmento: string;
  nome: string;
};

export const LIMITE_RESULTADOS = 300;

export function normalizar(valor: string): string {
  return valor
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const UFS: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins',
};

export const LISTA_UFS = Object.keys(UFS);

/** Aceita a sigla ("rs") ou o nome ("Rio Grande do Sul") e devolve a sigla, ou null. */
export function resolverUf(estado: string): string | null {
  const alvo = normalizar(estado);
  if (!alvo) return null;
  for (const [sigla, nome] of Object.entries(UFS)) {
    if (alvo === sigla.toLowerCase() || alvo === normalizar(nome)) return sigla;
  }
  return null;
}

type Seletor = { chave: string; valores: string[] };

// Segmentos em português -> marcações do OpenStreetMap.
const SEGMENTOS: { termos: string[]; seletores: Seletor[] }[] = [
  { termos: ['restaurante', 'restaurantes', 'comida'], seletores: [{ chave: 'amenity', valores: ['restaurant', 'fast_food'] }] },
  { termos: ['lanchonete', 'lanchonetes', 'hamburgueria', 'pizzaria', 'pizzarias'], seletores: [{ chave: 'amenity', valores: ['fast_food', 'restaurant'] }] },
  { termos: ['cafe', 'cafes', 'cafeteria', 'cafeterias'], seletores: [{ chave: 'amenity', valores: ['cafe'] }] },
  { termos: ['bar', 'bares', 'pub', 'pubs'], seletores: [{ chave: 'amenity', valores: ['bar', 'pub'] }] },
  { termos: ['padaria', 'padarias', 'confeitaria', 'confeitarias'], seletores: [{ chave: 'shop', valores: ['bakery', 'pastry', 'confectionery'] }] },
  { termos: ['mercado', 'mercados', 'supermercado', 'supermercados', 'mercearia'], seletores: [{ chave: 'shop', valores: ['supermarket', 'convenience', 'greengrocer'] }] },
  { termos: ['farmacia', 'farmacias', 'drogaria', 'drogarias'], seletores: [{ chave: 'amenity', valores: ['pharmacy'] }, { chave: 'shop', valores: ['chemist'] }] },
  { termos: ['hotel', 'hoteis', 'pousada', 'pousadas', 'hospedagem'], seletores: [{ chave: 'tourism', valores: ['hotel', 'guest_house', 'hostel', 'motel'] }] },
  { termos: ['academia', 'academias'], seletores: [{ chave: 'leisure', valores: ['fitness_centre', 'sports_centre'] }] },
  { termos: ['clinica', 'clinicas', 'medico', 'medicos', 'saude'], seletores: [{ chave: 'amenity', valores: ['clinic', 'doctors', 'hospital'] }] },
  { termos: ['dentista', 'dentistas', 'odontologia'], seletores: [{ chave: 'amenity', valores: ['dentist'] }] },
  { termos: ['veterinario', 'veterinarios', 'veterinaria', 'pet shop', 'petshop', 'pet'], seletores: [{ chave: 'amenity', valores: ['veterinary'] }, { chave: 'shop', valores: ['pet'] }] },
  { termos: ['salao', 'saloes', 'cabeleireiro', 'cabeleireiros', 'barbearia', 'barbearias', 'beleza'], seletores: [{ chave: 'shop', valores: ['hairdresser', 'beauty'] }] },
  { termos: ['oficina', 'oficinas', 'mecanica', 'mecanicas'], seletores: [{ chave: 'shop', valores: ['car_repair', 'motorcycle_repair', 'tyres'] }] },
  { termos: ['concessionaria', 'concessionarias', 'carros', 'veiculos'], seletores: [{ chave: 'shop', valores: ['car', 'motorcycle'] }] },
  { termos: ['posto', 'postos', 'combustivel'], seletores: [{ chave: 'amenity', valores: ['fuel'] }] },
  { termos: ['roupa', 'roupas', 'moda', 'vestuario', 'calcados'], seletores: [{ chave: 'shop', valores: ['clothes', 'shoes', 'boutique', 'fashion_accessories'] }] },
  { termos: ['moveis', 'decoracao'], seletores: [{ chave: 'shop', valores: ['furniture', 'interior_decoration'] }] },
  { termos: ['eletronicos', 'informatica', 'celulares', 'celular'], seletores: [{ chave: 'shop', valores: ['electronics', 'computer', 'mobile_phone'] }] },
  { termos: ['construcao', 'material de construcao', 'ferragem', 'ferragens'], seletores: [{ chave: 'shop', valores: ['doityourself', 'hardware', 'trade'] }] },
  { termos: ['imobiliaria', 'imobiliarias', 'imoveis'], seletores: [{ chave: 'office', valores: ['estate_agent'] }] },
  { termos: ['advogado', 'advogados', 'advocacia'], seletores: [{ chave: 'office', valores: ['lawyer'] }] },
  { termos: ['contabilidade', 'contador', 'contadores'], seletores: [{ chave: 'office', valores: ['accountant', 'tax_advisor'] }] },
  { termos: ['seguro', 'seguros', 'seguradora', 'corretora'], seletores: [{ chave: 'office', valores: ['insurance'] }] },
  { termos: ['tecnologia', 'software', 'ti'], seletores: [{ chave: 'office', valores: ['it', 'company'] }] },
  { termos: ['escola', 'escolas', 'educacao', 'curso', 'cursos'], seletores: [{ chave: 'amenity', valores: ['school', 'kindergarten', 'college', 'language_school', 'driving_school'] }] },
  { termos: ['banco', 'bancos'], seletores: [{ chave: 'amenity', valores: ['bank'] }] },
  { termos: ['otica', 'oticas'], seletores: [{ chave: 'shop', valores: ['optician'] }] },
  { termos: ['floricultura', 'floriculturas'], seletores: [{ chave: 'shop', valores: ['florist'] }] },
  { termos: ['escritorio', 'escritorios'], seletores: [{ chave: 'office', valores: [] }] },
  { termos: ['loja', 'lojas', 'comercio'], seletores: [{ chave: 'shop', valores: [] }] },
];

const AMENIDADES_COMERCIAIS = [
  'restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'ice_cream', 'pharmacy', 'bank', 'clinic',
  'dentist', 'doctors', 'veterinary', 'fuel', 'car_wash', 'car_rental', 'school', 'kindergarten',
  'college', 'language_school', 'driving_school', 'coworking_space', 'hospital',
];

const SELETORES_GERAIS: Seletor[] = [
  { chave: 'shop', valores: [] },
  { chave: 'office', valores: [] },
  { chave: 'craft', valores: [] },
  { chave: 'amenity', valores: AMENIDADES_COMERCIAIS },
  { chave: 'tourism', valores: ['hotel', 'guest_house', 'hostel', 'motel'] },
];

const ROTULOS: Record<string, string> = {
  restaurant: 'Restaurante', fast_food: 'Lanchonete', cafe: 'Cafeteria', bar: 'Bar', pub: 'Bar',
  ice_cream: 'Sorveteria', bakery: 'Padaria', pastry: 'Confeitaria', confectionery: 'Doceria',
  supermarket: 'Supermercado', convenience: 'Mercearia', greengrocer: 'Hortifruti', butcher: 'Açougue',
  pharmacy: 'Farmácia', chemist: 'Drogaria', hotel: 'Hotel', guest_house: 'Pousada', hostel: 'Hostel',
  motel: 'Motel', fitness_centre: 'Academia', sports_centre: 'Centro esportivo', clinic: 'Clínica',
  doctors: 'Consultório médico', hospital: 'Hospital', dentist: 'Dentista', veterinary: 'Veterinário',
  pet: 'Pet shop', hairdresser: 'Salão de cabeleireiro', beauty: 'Estética e beleza',
  car_repair: 'Oficina mecânica', motorcycle_repair: 'Oficina de motos', tyres: 'Pneus', car: 'Concessionária',
  motorcycle: 'Loja de motos', fuel: 'Posto de combustível', car_wash: 'Lava-rápido', car_rental: 'Locadora de veículos',
  clothes: 'Loja de roupas', shoes: 'Calçados', boutique: 'Boutique', furniture: 'Móveis',
  interior_decoration: 'Decoração', electronics: 'Eletrônicos', computer: 'Informática',
  mobile_phone: 'Celulares', doityourself: 'Material de construção', hardware: 'Ferragens',
  trade: 'Materiais e insumos', estate_agent: 'Imobiliária', lawyer: 'Advocacia', accountant: 'Contabilidade',
  tax_advisor: 'Consultoria tributária', insurance: 'Seguros', it: 'Tecnologia', company: 'Empresa',
  school: 'Escola', kindergarten: 'Educação infantil', college: 'Faculdade', language_school: 'Escola de idiomas',
  driving_school: 'Autoescola', bank: 'Banco', optician: 'Ótica', florist: 'Floricultura',
  coworking_space: 'Coworking', jewelry: 'Joalheria', bookshop: 'Livraria', books: 'Livraria',
  stationery: 'Papelaria', cosmetics: 'Cosméticos', toys: 'Brinquedos', sports: 'Artigos esportivos',
  bicycle: 'Bicicletaria', gift: 'Presentes', laundry: 'Lavanderia', travel_agency: 'Agência de viagens',
  yes: 'Comércio',
};

/** Rótulo em português para uma marcação do OpenStreetMap; cai no próprio valor quando não mapeado. */
export function rotuloCategoria(valor: string | undefined): string | null {
  if (!valor) return null;
  const primeiro = valor.split(';')[0]?.trim() ?? '';
  if (!primeiro) return null;
  return ROTULOS[primeiro] ?? primeiro.replace(/_/g, ' ');
}

/** Seletores do OpenStreetMap para um segmento digitado; null quando o segmento não é reconhecido. */
export function seletoresDoSegmento(segmento: string): Seletor[] | null {
  const alvo = normalizar(segmento);
  if (!alvo) return null;
  const achado = SEGMENTOS.find((s) => s.termos.includes(alvo));
  return achado ? achado.seletores : null;
}

// Só letras, números, espaços e pontuação simples chegam à consulta: nada de aspas ou barras.
function limparTexto(valor: string): string {
  return valor
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} .'&-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

const CLASSES_ACENTO: Record<string, string> = {
  a: '[aáàâãä]', e: '[eéèêë]', i: '[iíìîï]', o: '[oóòôõö]', u: '[uúùûü]', c: '[cç]', n: '[nñ]',
};

/** Expressão regular que ignora acentos e maiúsculas, para comparar nomes no OpenStreetMap. */
export function regexSemAcento(valor: string): string {
  return Array.from(normalizar(limparTexto(valor)))
    .map((letra) => CLASSES_ACENTO[letra] ?? (letra === '.' ? '\\\\.' : letra))
    .join('');
}

/** Consulta Overpass para os filtros informados. Lança erro quando a cidade está vazia. */
export function montarConsulta(filtros: FiltrosBusca, limite: number = LIMITE_RESULTADOS): string {
  const cidade = limparTexto(filtros.cidade);
  if (cidade.length < 2) throw new Error('Informe a cidade para pesquisar empresas.');

  const uf = resolverUf(filtros.estado);
  const regiao = uf ? `area["ISO3166-2"="BR-${uf}"]->.regiao;` : 'area["ISO3166-1"="BR"]["admin_level"="2"]->.regiao;';
  const nome = limparTexto(filtros.nome);
  const filtroNome = nome ? `["name"~"${regexSemAcento(nome)}",i]` : '["name"]';
  const seletores = seletoresDoSegmento(filtros.segmento) ?? SELETORES_GERAIS;

  const linhas = seletores.map((s) => {
    const filtroTag =
      s.valores.length === 0 ? `["${s.chave}"]` : `["${s.chave}"~"^(${s.valores.join('|')})$"]`;
    return `nwr(area.cidade)${filtroNome}${filtroTag};`;
  });

  return [
    '[out:json][timeout:25];',
    regiao,
    `area["name"~"^${regexSemAcento(cidade)}$",i]["boundary"="administrative"]["admin_level"="8"](area.regiao)->.cidade;`,
    `(${linhas.join('')});`,
    `out center tags ${Math.max(1, Math.min(limite, LIMITE_RESULTADOS))};`,
  ].join('');
}

/** Só aceita endereços http(s); completa com https:// quando o esquema falta. */
export function normalizarSite(valor: string | undefined): string | null {
  const bruto = valor?.trim();
  if (!bruto) return null;
  const comEsquema = /^https?:\/\//i.test(bruto) ? bruto : `https://${bruto}`;
  try {
    const url = new URL(comEsquema);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function capitalizar(valor: string): string {
  return valor
    .split(/\s+/)
    .map((p) => (p.length > 2 ? p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1) : p))
    .join(' ');
}

type ElementoOsm = {
  type?: string;
  id?: number;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
};

/** Converte a resposta do Overpass em empresas, aplica o segmento livre e remove duplicadas. */
export function converterElementos(elementos: unknown, filtros: FiltrosBusca): EmpresaExterna[] {
  if (!Array.isArray(elementos)) return [];
  const uf = resolverUf(filtros.estado);
  const cidade = capitalizar(filtros.cidade.trim());
  const segmentoLivre = seletoresDoSegmento(filtros.segmento) ? '' : normalizar(filtros.segmento);
  const vistos = new Set<string>();
  const empresas: EmpresaExterna[] = [];

  for (const item of elementos as ElementoOsm[]) {
    const tags = item.tags ?? {};
    const nome = tags['name']?.trim();
    if (!nome || !item.type || item.id === undefined) continue;

    const categoria = rotuloCategoria(
      tags['shop'] ?? tags['office'] ?? tags['craft'] ?? tags['amenity'] ?? tags['tourism'] ?? tags['leisure'],
    );
    if (segmentoLivre) {
      const texto = normalizar(`${nome} ${categoria ?? ''} ${tags['cuisine'] ?? ''}`);
      if (!texto.includes(segmentoLivre)) continue;
    }

    const cidadeEmpresa = tags['addr:city']?.trim() || cidade;
    const chave = `${normalizar(nome)}|${normalizar(cidadeEmpresa)}|${normalizar(tags['addr:street'] ?? '')}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);

    empresas.push({
      id: `${item.type}/${item.id}`,
      nome,
      categoria,
      endereco: [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(', ') || null,
      bairro: tags['addr:suburb'] ?? tags['addr:neighbourhood'] ?? null,
      cidade: cidadeEmpresa,
      estado: uf ?? tags['addr:state'] ?? null,
      cep: tags['addr:postcode'] ?? null,
      telefone: tags['phone'] ?? tags['contact:phone'] ?? tags['contact:mobile'] ?? null,
      email: tags['email'] ?? tags['contact:email'] ?? null,
      site: normalizarSite(tags['website'] ?? tags['contact:website']),
      latitude: item.lat ?? item.center?.lat ?? null,
      longitude: item.lon ?? item.center?.lon ?? null,
    });
  }

  return empresas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
