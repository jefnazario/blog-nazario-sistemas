import MarkdownIt from "markdown-it";

/** `html: false` impede que HTML escrito no post chegue à página. */
const md = new MarkdownIt({ html: false, linkify: true });

// O título da página já é o único h1.
md.core.ruler.push("rebaixar_h1", (estado) => {
  for (const t of estado.tokens) if (t.tag === "h1") t.tag = "h2";
});
// Tabelas largas e código rolam dentro da própria caixa, também pelo teclado.
md.renderer.rules.table_open = () => '<div class="rolavel" tabindex="0" role="region" aria-label="Tabela"><table>\n';
md.renderer.rules.table_close = () => "</table></div>\n";
for (const tipo of ["fence", "code_block"] as const) {
  md.renderer.rules[tipo] = (tokens, i) =>
    `<pre tabindex="0" role="region" aria-label="Código"><code>${md.utils.escapeHtml(tokens[i].content)}</code></pre>\n`;
}
const imagem = md.renderer.rules.image!;
md.renderer.rules.image = (tokens, i, ...resto) => {
  tokens[i].attrSet("loading", "lazy");
  tokens[i].attrSet("decoding", "async");
  return imagem(tokens, i, ...resto);
};

export const renderizar = (texto: string) => md.render(texto);
