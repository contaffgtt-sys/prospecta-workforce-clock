
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function resposta(dados: unknown, status = 200) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function normalizar(valor: string) {
  return valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return resposta({ error: "Use uma solicitação POST." }, 405);
  }

  try {
    const corpo = await req.json();

    const cidade = String(corpo.cidade ?? "").trim();
    const estado = String(corpo.estado ?? "").trim();
    const segmento = String(corpo.segmento ?? "").trim();
    const nome = String(corpo.nome ?? "").trim();

    if (!cidade) {
      return resposta(
        { error: "Informe a cidade para pesquisar empresas." },
        400,
      );
    }

    const local = [cidade, estado, "Brasil"].filter(Boolean).join(", ");
    const geocodeUrl = new URL(
      "https://nominatim.openstreetmap.org/search",
    );

    geocodeUrl.searchParams.set("q", local);
    geocodeUrl.searchParams.set("format", "jsonv2");
    geocodeUrl.searchParams.set("limit", "1");
    geocodeUrl.searchParams.set("countrycodes", "br");

    const geocodeResponse = await fetch(geocodeUrl, {
      headers: { "User-Agent": "ProspectaPontoPro/1.0" },
    });

    if (!geocodeResponse.ok) {
      return resposta({ error: "Não foi possível localizar a cidade." }, 502);
    }

    const locais = await geocodeResponse.json();

    if (!locais.length) {
      return resposta({ error: "Cidade não encontrada." }, 404);
    }

    const latitude = Number(locais[0].lat);
    const longitude = Number(locais[0].lon);

    const consulta = `
      [out:json][timeout:30];
      (
        nwr(around:20000,${latitude},${longitude})["name"]["shop"];
        nwr(around:20000,${latitude},${longitude})["name"]["office"];
        nwr(around:20000,${latitude},${longitude})["name"]["craft"];
        nwr(around:20000,${latitude},${longitude})["name"]["company"];
        nwr(around:20000,${latitude},${longitude})["name"]["amenity"];
      );
      out center tags 300;
    `;

    const overpassResponse = await fetch(
      "https://overpass-api.de/api/interpreter",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: consulta }),
      },
    );

    if (!overpassResponse.ok) {
      return resposta(
        { error: "A fonte de pesquisa está temporariamente indisponível. Tente novamente." },
        502,
      );
    }

    const dados = await overpassResponse.json();

    const termoNome = normalizar(nome);
    const termoSegmento = normalizar(segmento);

    const resultados = (dados.elements ?? [])
      .map((item: any) => {
        const tags = item.tags ?? {};
        const centro = item.center ?? {};

        return {
          id: `${item.type}/${item.id}`,
          nome: tags.name ?? "Empresa sem nome",
          categoria:
            tags.shop ??
            tags.office ??
            tags.craft ??
            tags.company ??
            tags.amenity ??
            null,
          endereco: [
            tags["addr:street"],
            tags["addr:housenumber"],
          ].filter(Boolean).join(", ") || null,
          bairro: tags["addr:suburb"] ?? null,
          cidade: tags["addr:city"] ?? cidade,
          estado: tags["addr:state"] ?? (estado || null),
          cep: tags["addr:postcode"] ?? null,
          telefone: tags.phone ?? tags["contact:phone"] ?? null,
          site: tags.website ?? tags["contact:website"] ?? null,
          latitude: item.lat ?? centro.lat ?? null,
          longitude: item.lon ?? centro.lon ?? null,
        };
      })
      .filter((empresa: any) => {
        const nomeEmpresa = normalizar(empresa.nome);
        const categoria = normalizar(empresa.categoria ?? "");

        const combinaNome =
          !termoNome || nomeEmpresa.includes(termoNome);

        const combinaSegmento =
          !termoSegmento ||
          categoria.includes(termoSegmento) ||
          nomeEmpresa.includes(termoSegmento);

        return combinaNome && combinaSegmento;
      });

    const unicas = Array.from(
      new Map(
        resultados.map((empresa: any) => [
          `${normalizar(empresa.nome)}-${normalizar(empresa.cidade ?? "")}`,
          empresa,
        ]),
      ).values(),
    );

    return resposta({
      total: unicas.length,
      localizacao: local,
      resultados: unicas,
      fonte: "OpenStreetMap",
    });
  } catch (erro) {
    console.error("Erro na busca de empresas:", erro);
    return resposta(
      { error: "Ocorreu um erro ao pesquisar empresas. Tente novamente." },
      500,
    );
  }
});
