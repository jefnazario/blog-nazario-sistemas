import MarkdownIt from "markdown-it";
import { linkDaEmpresa, PADRAO, TEXTOS, type Idioma } from "../idiomas";

const idiomaDe = (env: unknown) => (env as { idioma: Idioma }).idioma;

/** `html: false` impede que HTML escrito no post chegue à página. */
const md = new MarkdownIt({ html: false, linkify: true });

// O título da página já é o único h1.
md.core.ruler.push("rebaixar_h1", (estado) => {
  for (const t of estado.tokens) if (t.tag === "h1") t.tag = "h2";
});
// Quem lê em outro idioma chega ao site da empresa no mesmo idioma.
md.core.ruler.push("idioma_dos_links", (estado) => {
  const idioma = idiomaDe(estado.env);
  for (const bloco of estado.tokens) {
    for (const t of bloco.children ?? []) if (t.type === "link_open") t.attrSet("href", linkDaEmpresa(String(t.attrGet("href")), idioma));
  }
});
// Tabelas largas e código rolam dentro da própria caixa, também pelo teclado.
md.renderer.rules.table_open = (_t, _i, _o, env) =>
  `<div class="rolavel" tabindex="0" role="region" aria-label="${TEXTOS[idiomaDe(env)].tabela}"><table>\n`;
md.renderer.rules.table_close = () => "</table></div>\n";
for (const tipo of ["fence", "code_block"] as const) {
  md.renderer.rules[tipo] = (tokens, i, _o, env) =>
    `<pre tabindex="0" role="region" aria-label="${TEXTOS[idiomaDe(env)].codigo}"><code>${md.utils.escapeHtml(tokens[i].content)}</code></pre>\n`;
}
const imagem = md.renderer.rules.image!;
md.renderer.rules.image = (tokens, i, ...resto) => {
  tokens[i].attrSet("loading", "lazy");
  tokens[i].attrSet("decoding", "async");
  return imagem(tokens, i, ...resto);
};

export const renderizar = (texto: string, idioma: Idioma = PADRAO) => md.render(texto, { idioma });
