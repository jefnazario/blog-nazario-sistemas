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

/** Com menos chamadas, o p99 é só a pior delas, em geral a primeira após uma pausa. */
const MINIMO = 100;

/** O registro arredonda para baixo: 6 pode ser 6,9. Por isso os cortes usam "a partir de". */
export function decidir(linhas: Linha[]): string {
  if (!linhas.length) return "Nenhuma chamada encontrada no período.";
  if (linhas.some((l) => l.excedidas)) return "PAGO: a Cloudflare interrompeu chamadas do painel. Assine o Workers Paid.";
  const medidas = linhas.filter((l) => l.chamadas >= MINIMO);
  if (!medidas.length) return `POUCOS DADOS: nenhuma operação tem ${MINIMO} chamadas. Abra /admin/medir e clique em Medir.`;
  const pior = Math.max(...medidas.map((l) => l.p99));
  if (pior >= 10) return "PAGO: o painel passa dos 10 ms. Assine o Workers Paid.";
  if (pior >= 7) return "AJUSTAR: perto do limite. Troque telas do servidor por página estática + API e meça de novo.";
  return "GRATUITO: há folga. Siga para o painel.";
}
