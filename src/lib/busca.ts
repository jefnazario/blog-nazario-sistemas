/** Usado no navegador: não importe nada pesado aqui. */
export interface ItemDeBusca {
  url: string;
  titulo: string;
  resumo: string;
  tags: string[];
  autor?: string;
  /** Palavras do texto, já normalizadas. */
  texto?: string;
}

export const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Exige todos os termos. Quem casa no título vem antes. */
export function buscar(itens: ItemDeBusca[], consulta: string): ItemDeBusca[] {
  const termos = normalizar(consulta).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!termos.length) return [];
  return itens
    .map((item) => {
      const titulo = normalizar(item.titulo);
      const tudo = `${titulo} ${normalizar(item.resumo)} ${normalizar(item.tags.join(" "))} ${normalizar(item.autor ?? "")} ${item.texto ?? ""}`;
      const pontos = termos.every((t) => tudo.includes(t)) ? 1 + termos.filter((t) => titulo.includes(t)).length : 0;
      return { item, pontos };
    })
    .filter((r) => r.pontos)
    .sort((a, b) => b.pontos - a.pontos)
    .map((r) => r.item);
}
