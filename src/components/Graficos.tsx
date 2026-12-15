// Gráficos leves em SVG puro, no estilo cyberpunk do projeto (roxo neon).

type PontoLinha = { rotulo: string; valor: number };

export function GraficoLinha({ dados }: { dados: PontoLinha[] }) {
  if (dados.length < 2) return null;
  const largura = 600;
  const altura = 200;
  const pad = 24;
  const max = Math.max(...dados.map((d) => d.valor), 1);
  const passo = (largura - pad * 2) / (dados.length - 1);
  const pontos = dados.map((d, i) => ({
    x: pad + i * passo,
    y: altura - pad - (d.valor / max) * (altura - pad * 2),
  }));
  const linha = pontos.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${pad},${altura - pad} ${linha} ${largura - pad},${altura - pad}`;

  return (
    <svg viewBox={`0 0 ${largura} ${altura}`} className="w-full" role="img" aria-label="Evolução de leads">
      <defs>
        <linearGradient id="areaNeon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={pad}
          x2={largura - pad}
          y1={pad + f * (altura - pad * 2)}
          y2={pad + f * (altura - pad * 2)}
          stroke="#8b5cf6"
          strokeOpacity="0.12"
          strokeDasharray="4 4"
        />
      ))}
      <polygon points={area} fill="url(#areaNeon)" />
      <polyline
        points={linha}
        fill="none"
        stroke="#a78bfa"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {pontos.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="#0a0a0f" stroke="#a78bfa" strokeWidth="2" />
          <text
            x={p.x}
            y={p.y - 10}
            textAnchor="middle"
            fontSize="11"
            fill="#c4b5fd"
            fontFamily="JetBrains Mono, monospace"
          >
            {dados[i]?.valor}
          </text>
        </g>
      ))}
      {dados.map((d, i) => (
        <text
          key={i}
          x={pontos[i]?.x ?? 0}
          y={altura - 6}
          textAnchor="middle"
          fontSize="11"
          fill="#6b7280"
          fontFamily="JetBrains Mono, monospace"
        >
          {d.rotulo}
        </text>
      ))}
    </svg>
  );
}

export type Fatia = { rotulo: string; valor: number; cor: string };

export function GraficoDonut({ fatias }: { fatias: Fatia[] }) {
  const total = fatias.reduce((s, f) => s + f.valor, 0);
  if (total === 0) return null;
  const raio = 70;
  const circunferencia = 2 * Math.PI * raio;
  let acumulado = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg viewBox="0 0 180 180" className="w-44 h-44 shrink-0" role="img" aria-label="Distribuição por status">
        <circle cx="90" cy="90" r={raio} fill="none" stroke="#1b1b28" strokeWidth="22" />
        {fatias
          .filter((f) => f.valor > 0)
          .map((f) => {
            const fração = f.valor / total;
            const dash = fração * circunferencia;
            const offset = circunferencia * 0.25 - acumulado * circunferencia;
            acumulado += fração;
            return (
              <circle
                key={f.rotulo}
                cx="90"
                cy="90"
                r={raio}
                fill="none"
                stroke={f.cor}
                strokeWidth="22"
                strokeDasharray={`${dash} ${circunferencia - dash}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
              />
            );
          })}
        <text x="90" y="86" textAnchor="middle" fontSize="26" fontWeight="700" fill="#ffffff" fontFamily="Space Grotesk, sans-serif">
          {total}
        </text>
        <text x="90" y="106" textAnchor="middle" fontSize="10" fill="#6b7280" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
          LEADS
        </text>
      </svg>
      <ul className="space-y-2 min-w-0">
        {fatias.map((f) => (
          <li key={f.rotulo} className="flex items-center gap-2.5 text-sm">
            <span className="h-3 w-3 rounded-xs shrink-0" style={{ backgroundColor: f.cor }} />
            <span className="text-gray-300 truncate">{f.rotulo}</span>
            <span className="ml-auto font-mono text-xs text-gray-500">
              {f.valor} ({total > 0 ? Math.round((f.valor / total) * 100) : 0}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Barra = { rotulo: string; valor: number; comparacao?: number };

export function GraficoBarras({ dados, corA = '#8b5cf6', corB = '#22d3ee' }: { dados: Barra[]; corA?: string; corB?: string }) {
  if (dados.length === 0) return null;
  const max = Math.max(...dados.flatMap((d) => [d.valor, d.comparacao ?? 0]), 1);
  const temComparacao = dados.some((d) => d.comparacao !== undefined);

  return (
    <div>
      {temComparacao && (
        <div className="mb-4 flex items-center gap-4 text-xs text-gray-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: corA }} /> Período atual
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: corB }} /> Período anterior
          </span>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {dados.map((d) => (
          <div key={d.rotulo} className="flex flex-col items-center gap-2">
            <div className="flex h-32 w-full items-end justify-center gap-1">
              <div
                className="w-1/2 max-w-6 rounded-t-md transition-all duration-700"
                style={{
                  height: `${(d.valor / max) * 100}%`,
                  minHeight: d.valor > 0 ? 6 : 2,
                  backgroundColor: corA,
                  opacity: d.valor > 0 ? 1 : 0.25,
                }}
                title={`${d.valor}`}
              />
              {d.comparacao !== undefined && (
                <div
                  className="w-1/2 max-w-6 rounded-t-md transition-all duration-700"
                  style={{
                    height: `${(d.comparacao / max) * 100}%`,
                    minHeight: d.comparacao > 0 ? 6 : 2,
                    backgroundColor: corB,
                    opacity: d.comparacao > 0 ? 0.8 : 0.25,
                  }}
                  title={`${d.comparacao}`}
                />
              )}
            </div>
            <span className="font-mono text-[11px] text-gray-500">{d.rotulo}</span>
            <span className="font-mono text-xs text-neon-300">{d.valor}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export type EtapaFunil = { etapa: string; valor: number };

export function GraficoFunil({ etapas }: { etapas: EtapaFunil[] }) {
  const max = Math.max(...etapas.map((e) => e.valor), 1);
  const cores = ['bg-neon-500', 'bg-sky-500', 'bg-cyan-400', 'bg-emerald-400', 'bg-amber-400'];

  return (
    <div className="space-y-3">
      {etapas.map((e, i) => (
        <div key={e.etapa}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="text-gray-300">{e.etapa}</span>
            <span className="font-mono text-xs text-gray-500">
              {e.valor} ({max > 0 ? Math.round((e.valor / max) * 100) : 0}%)
            </span>
          </div>
          <div className="h-8 overflow-hidden rounded-lg bg-base-600/60">
            <div
              className={`h-full rounded-lg ${cores[i % cores.length]} flex items-center justify-end pr-3 transition-all duration-700`}
              style={{ width: `${Math.max((e.valor / max) * 100, e.valor > 0 ? 12 : 0)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SemDados({ mensagem }: { mensagem: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <svg viewBox="0 0 120 60" className="w-32 text-base-600" aria-hidden>
        <polyline
          points="0,50 20,42 40,46 60,30 80,36 100,20 120,26"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
      </svg>
      <p className="mt-2 text-sm text-gray-500">{mensagem}</p>
    </div>
  );
}
