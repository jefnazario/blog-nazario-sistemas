/**
 * Desenha um símbolo geométrico para cada post, sempre o mesmo para o mesmo texto.
 * Quatro módulos são sorteados e girados quatro vezes em torno do centro, o que
 * garante a simetria: por isso o símbolo pode girar 90° e cair sobre si mesmo.
 * O CSS o recorta no losango do logotipo.
 */
export const TEMAS = ["profundo", "claro", "verde", "menta"] as const;
export type Tema = (typeof TEMAS)[number];

export const LADO = 40;
const MODULOS = [
  "M0 0H10A10 10 0 0 1 0 10Z", // quarto de disco
  "M0 0H10A5 5 0 0 1 0 0Z", // meio disco
  "M0 0H10L0 10Z", // triângulo
  "M0 0A10 10 0 0 1 10 10A10 10 0 0 1 0 0Z", // folha
  "M0 0H10V10H0Z", // quadrado
];

function sorteador(texto: string) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return (limite: number) => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % limite;
  };
}

export const temaDe = (texto: string): Tema => TEMAS[sorteador(texto)(TEMAS.length)];

export interface Peca {
  forma: string;
  posicao: string;
  destaque: boolean;
}

export function simboloDe(texto: string): Peca[] {
  const sortear = sorteador(`simbolo:${texto}`);
  const destaque = sortear(4);
  // Módulos sem repetição mantêm cada símbolo variado; o quadrado aparece no máximo uma vez.
  const restantes = [...MODULOS];
  return [0, 1, 2, 3].map((i) => {
    const [forma] = restantes.splice(sortear(restantes.length), 1);
    const x = (i % 2) * 10;
    const y = Math.floor(i / 2) * 10;
    return { forma, posicao: `translate(${x} ${y}) rotate(${sortear(4) * 90} 5 5)`, destaque: i === destaque };
  });
}
