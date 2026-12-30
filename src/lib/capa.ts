import { normalizar } from "./busca.ts";
import type { NomeDeIcone } from "./icones.ts";

/*
 * Todo texto ganha uma capa animada: peças soltas do assunto dele (planilha, papel, conversa…)
 * se juntam em um conjunto organizado. As peças saem das palavras do texto; a formação alterna
 * na ordem de publicação, para vizinhos não se repetirem. As posições ficam em blog.css.
 */
export const FORMACOES = ["board", "orbit", "steps"] as const;
export type Formacao = (typeof FORMACOES)[number];

/** Desenhos dentro das peças e quantas partes cada um tem. */
const DESENHOS = { grid: 12, lines: 3, chat: 2, bars: 5, check: 3, window: 3 };
export interface Peca {
  icone: NomeDeIcone;
  desenho: keyof typeof DESENHOS;
  partes: number;
}

// Vale para os três idiomas, sem acentos e em minúsculas.
const ASSUNTOS: [RegExp, NomeDeIcone, Peca["desenho"]][] = [
  [/planilha|planilla|spreadsheet|hoja de calculo|excel/, "table", "grid"],
  [/papel|paper|documento|document|contrato|contract/, "file-lines", "lines"],
  [/whatsapp|mensage|message|mensaje|conversa|chat/, "whatsapp", "chat"],
  [/estoque|stock|inventory|inventario|deposito/, "box", "bars"],
  [/financ|custo|preco|cost|price|precio|pagamento|payment|pago|caixa/, "coins", "bars"],
  [/relatorio|report|informe|painel|dashboard|indicador|dados|data\b|datos/, "chart-bar", "bars"],
  [/inteligencia artificial|\bia\b|\bai\b|agente|robo/, "robot", "chat"],
  [/automa/, "bolt", "check"],
  [/seguranca|security|seguridad|lgpd|senha|password|backup/, "shield", "check"],
  [/integra|\bapi\b/, "plug", "lines"],
  [/\bapp\b|aplicativo|celular|mobile|movil/, "mobile-screen-button", "lines"],
  [/\bsites?\b|website|pagina|google|seo/, "window-maximize", "window"],
  [/venda|sales|venta|loja|pedido|order/, "cart-shopping", "check"],
  [/equipe|team|equipo|cliente|customer|usuario/, "users", "lines"],
  [/prazo|tempo|deadline|\btime\b|tiempo|agenda/, "clock", "grid"],
  [/processo|process|proceso|aprova|approv|sistema|system/, "list-check", "check"],
];

/** Sorteio estável: o mesmo texto dá sempre a mesma sequência, entre 0 e 1. */
function sorteador(texto: string) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seis peças: primeiro os assuntos do título e do resumo, depois os do texto; o que faltar é sorteado. */
export function pecasDe(slug: string, chamada: string, texto: string): Peca[] {
  const sortear = sorteador(slug);
  const inicio = normalizar(chamada);
  const resto = normalizar(texto);
  return ASSUNTOS.map(([padrao, icone, desenho]) => {
    const onde = inicio.search(padrao);
    const peso = onde >= 0 ? onde : (padrao.test(resto) ? 1e4 : 2e4) + sortear();
    return { peso, peca: { icone, desenho, partes: DESENHOS[desenho] } };
  })
    .sort((a, b) => a.peso - b.peso)
    .slice(0, 6)
    .map((p) => p.peca);
}
