/** Percentil pelo método da posição mais próxima. */
export function percentil(valores: number[], p: number): number {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.max(0, Math.ceil((p / 100) * ordenados.length) - 1)] ?? NaN;
}

export interface Linha {
  rota: string;
  chamadas: number;
  p50: number;
  p99: number;
  maximo: number;
  excedidas: number;
}

/** Agrupa por rota os registros de chamada do Workers Logs, onde quer que estejam na resposta. */
export function resumirCpu(resposta: unknown): Linha[] {
  const grupos = new Map<string, { cpu: number[]; excedidas: number }>();
  const vistos = new Set<string>();
  const visitar = (no: any): void => {
    if (!no || typeof no !== "object") return;
    const w = no.$workers;
    if (typeof w?.cpuTimeMs !== "number") return Object.values(no).forEach(visitar);
    if (w.event?.response?.status === 404) return; // /admin no domínio do blog, que não é o painel
    const chamada = no.$metadata?.requestId;
    if (chamada && vistos.has(chamada)) return; // console.error da mesma chamada
    if (chamada) vistos.add(chamada);
    const rota = rotaDe(w);
    const grupo = grupos.get(rota) ?? { cpu: [], excedidas: 0 };
    grupos.set(rota, grupo);
    grupo.cpu.push(w.cpuTimeMs);
    if (w.outcome === "exceededCpu") grupo.excedidas++;
  };
  visitar(resposta);
  return [...grupos]
    .map(([rota, { cpu, excedidas }]) => ({
      rota, excedidas, chamadas: cpu.length, p50: percentil(cpu, 50), p99: percentil(cpu, 99), maximo: Math.max(...cpu),
    }))
    .sort((a, b) => a.rota.localeCompare(b.rota));
}

function rotaDe(w: any): string {
  const pedido = w.event?.request;
  if (!pedido?.url) return w.eventType ?? "outro";
  return `${pedido.method ?? "?"} ${new URL(pedido.url).pathname.replace(/^(\/admin\/posts)\/.+/, "$1/…")}`;
}

export function concluir(linhas: Linha[]): string {
  if (!linhas.length) return "Nenhuma chamada encontrada no período.";
  const n = linhas.reduce((soma, l) => soma + l.excedidas, 0);
  return n
    ? `ATENÇÃO: ${n} chamada(s) interrompida(s) por CPU (erro 1102). Assine o Workers Paid e publique de novo.`
    : "Nenhuma chamada interrompida por CPU.";
}
