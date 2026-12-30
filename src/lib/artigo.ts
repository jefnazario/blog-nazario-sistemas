import { normalizar } from "./busca.ts";
import { icone } from "./icones.ts";
import { paraSlug } from "./texto.ts";

/** Textos com uma autoavaliação montada a partir dos títulos numerados: endereço em português e quantos sinais já pesam. */
export const AUTOAVALIACAO: Record<string, number> = { "planilha-papel-whatsapp-sinais-sistema-sob-medida": 3 };

export const semTags = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

export interface Titulo {
  id: string;
  /** Vem de "1. Título". */
  numerado: boolean;
  /** HTML sem tags: pode entrar em um link ou botão. */
  texto: string;
}

/** Dá endereço aos títulos, transforma "1." em numeral e o parágrafo que é só um link em negrito em link com seta. */
export function prepararTexto(html: string): { html: string; titulos: Titulo[] } {
  const titulos: Titulo[] = [];
  const usados = new Set(["conteudo", "topo", "sobre", "contato", "menu", "q"]); // ids do restante da página
  const pronto = html
    .replace(/<h2>([\s\S]*?)<\/h2>/g, (_, dentro: string) => {
      const [, numero, resto] = dentro.match(/^(\d+)[.)]\s+([\s\S]*)$/) ?? [];
      const titulo = resto ?? dentro;
      let id = paraSlug(semTags(titulo)) || "parte";
      while (usados.has(id)) id += "-2";
      usados.add(id);
      titulos.push({ id, numerado: Boolean(numero), texto: titulo.replace(/<[^>]+>/g, "") });
      return numero
        ? `<h2 id="${id}" class="bl-num"><b>${numero}</b><span>${titulo}</span></h2>`
        : `<h2 id="${id}">${titulo}</h2>`;
    })
    .replace(
      /<p><strong>(<a [^>]*)>([^<]*)<\/a><\/strong><\/p>/g,
      `<p class="bl-go">$1 class="nz-link-arrow">$2 <i class="fa">${icone("arrow-right")}</i></a></p>`,
    );
  return { html: pronto, titulos };
}

/** As palavras do texto, uma vez cada, para a busca. */
export const palavrasDe = (html: string) =>
  [...new Set(normalizar(semTags(html)).match(/[a-z0-9]{4,}/g) ?? [])].join(" ");
