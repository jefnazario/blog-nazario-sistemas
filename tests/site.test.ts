import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAMINHOS, IDIOMAS, linkDaEmpresa } from "../src/idiomas";
import { buscar, type ItemDeBusca } from "../src/lib/busca";
import { palavrasDe, prepararTexto } from "../src/lib/artigo";
import { pecasDe } from "../src/lib/capa";
import { renderizar } from "../src/lib/markdown";
import { dataPorExtenso, diaIso, escaparXml, jsonParaScript, minutosDeLeitura } from "../src/lib/texto";
import { SITE } from "../src/site";

describe("busca", () => {
  const item = (url: string, titulo: string, resumo = "", tags: string[] = []): ItemDeBusca => ({ url, titulo, resumo, tags });
  const itens = [
    item("a", "Backup testado", "Fala de programação"),
    item("b", "Introdução à programação", "Primeiros passos", ["Tecnologia"]),
    item("c", "Outro"),
  ];
  const slugs = (consulta: string) => buscar(itens, consulta).map((i) => i.url);

  it("ignora acentos e caixa, com o título na frente", () => {
    expect(slugs("PROGRAMACAO")).toEqual(["b", "a"]);
    expect(slugs("programação")).toEqual(["b", "a"]);
  });
  it("encontra pelo nome do autor", () => {
    expect(buscar([...itens, { ...item("d", "Mais um"), autor: "Júlia Souza" }], "julia souza").map((i) => i.url)).toEqual(["d"]);
  });
  it("exige todos os termos, em qualquer campo", () => {
    expect(slugs("tecnologia passos")).toEqual(["b"]);
    expect(slugs("tecnologia backup")).toEqual([]);
  });
  it.each(["", "   ", "!?", "(", "\\"])("não quebra nem lista tudo com %j", (c) => expect(slugs(c)).toEqual([]));
});

describe("markdown", () => {
  it("não deixa passar HTML nem links perigosos", () => {
    const html = renderizar('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[x](javascript:alert(1)) [y](data:text/html,1)');
    expect(html).not.toMatch(/<script|<img|href=/);
  });
  it("escapa o conteúdo dos blocos de código", () => {
    expect(renderizar("```\n<b>\n```")).toContain("&lt;b&gt;");
  });
  it("mantém um único h1 na página", () => {
    expect(renderizar("# Título\n\n## Outro")).toBe("<h2>Título</h2>\n<h2>Outro</h2>\n");
  });
  it("não gera estilo embutido, que a política de segurança bloquearia", () => {
    expect(renderizar("| a | b |\n|---|---|\n| 1 | 2 |")).not.toContain("style=");
  });
});

describe("idiomas", () => {
  it("mantém o português na raiz e não repete endereços", () => {
    expect(CAMINHOS.pt).toMatchObject({ inicio: "/", sobre: "/sobre", busca: "/busca", privacidade: "/privacidade", rss: "/rss.xml" });
    expect(CAMINHOS.en.inicio).toBe("/en");
    expect(CAMINHOS.en.post("x")).toBe("/en/x");
    const todos = IDIOMAS.flatMap((i) => Object.values(CAMINHOS[i]).map((c) => (typeof c === "string" ? c : c("7" as never))));
    expect(new Set(todos).size).toBe(todos.length);
  });
  it.each([
    ["https://www.jnazario.com/about", "https://www.jnazario.com/about?lang=en"],
    ["https://jnazario.com/x?a=1#b", "https://jnazario.com/x?a=1&lang=en#b"],
    ["https://www.jnazario.com/about?lang=es", "https://www.jnazario.com/about?lang=es"],
    ["https://blog.jnazario.com/blog/x", "https://blog.jnazario.com/blog/x"],
    ["https://jnazario.com.golpe.test/", "https://jnazario.com.golpe.test/"],
    ["/en/about", "/en/about"],
  ])("em inglês, leva %s a %s", (de, para) => expect(linkDaEmpresa(de, "en")).toBe(para));
  it("traduz links e rótulos do texto, menos em português", () => {
    const md = "[a](https://www.jnazario.com/contact)\n\n| a |\n|---|\n| 1 |";
    expect(renderizar(md)).toContain('href="https://www.jnazario.com/contact"');
    expect(renderizar(md, "es")).toContain('href="https://www.jnazario.com/contact?lang=es"');
    expect(renderizar(md, "es")).toContain('aria-label="Tabla"');
  });
});

it("a política de privacidade tem as mesmas partes nos três idiomas", () => {
  const partes = (i: string) => {
    const html = renderizar(readFileSync(`src/privacidade/${i}.md`, "utf8"));
    return (html.match(/<(h2|p|li|strong|a)\b/g) ?? []).join("");
  };
  expect(partes("en")).toBe(partes("pt"));
  expect(partes("es")).toBe(partes("pt"));
});

describe("texto", () => {
  it("usa o dia de São Paulo, e não o de Londres", () => {
    const d = new Date("2026-03-10T01:30:00Z");
    expect(diaIso(d)).toBe("2026-03-09");
    expect(dataPorExtenso(d)).toBe("9 de março de 2026");
    expect(dataPorExtenso(d, "en")).toBe("March 9, 2026");
    expect(dataPorExtenso(d, "es")).toBe("9 de marzo de 2026");
  });
  it("arredonda a leitura para pelo menos um minuto", () => {
    expect(minutosDeLeitura("oi")).toBe(1);
    expect(minutosDeLeitura("palavra ".repeat(600))).toBe(3);
  });
  it("escapa XML e JSON embutido", () => {
    expect(escaparXml(`<a> & "b"\u0007`)).toBe("&#60;a&#62; &#38; &#34;b&#34;");
    const json = jsonParaScript({ t: "</script><script>alert(1)" });
    expect(json).not.toContain("<");
    expect(JSON.parse(json).t).toBe("</script><script>alert(1)");
  });
});

describe("capa", () => {
  const icones = (slug: string, chamada = "", texto = "") => pecasDe(slug, chamada, texto).map((p) => p.icone);
  it("é estável para o mesmo texto e varia entre textos", () => {
    expect(icones("um-post")).toEqual(icones("um-post"));
    expect(new Set(Array.from({ length: 50 }, (_, i) => icones(`post-${i}`).join())).size).toBeGreaterThan(45);
  });
  it("tem seis peças diferentes, com os assuntos da chamada na frente e os do texto depois", () => {
    const pecas = icones("x", "Planilha, papel e WhatsApp", "Um relatório por mês");
    expect(pecas.slice(0, 4)).toEqual(["table", "file-lines", "whatsapp", "chart-bar"]);
    expect(new Set(pecas).size).toBe(6);
  });
});

describe("artigo", () => {
  it("dá um endereço único a cada título e separa o número", () => {
    const { html, titulos } = prepararTexto(renderizar("## 1. Ação **já**\n\n## Contato\n\n## Contato"));
    expect(titulos).toEqual([
      { id: "acao-ja", numerado: true, texto: "Ação já" },
      { id: "contato-2", numerado: false, texto: "Contato" }, // "contato" já existe na página
      { id: "contato-2-2", numerado: false, texto: "Contato" },
    ]);
    expect(html).toContain('<h2 id="acao-ja" class="bl-num"><b>1</b>');
  });
  it("só transforma em link com seta o parágrafo que é um link em negrito", () => {
    expect(prepararTexto(renderizar("**[Fale](https://a.test)**")).html).toContain('class="nz-link-arrow"');
    expect(prepararTexto(renderizar("Texto **[Fale](https://a.test)**")).html).not.toContain("nz-link-arrow");
  });
  it("deixa a busca encontrar palavras do texto", () => {
    const item = { url: "a", titulo: "Outro", resumo: "", tags: [], texto: palavrasDe("<p>Falta de <b>organização</b></p>") };
    expect(buscar([item], "organizacao")).toHaveLength(1);
  });
});

it("_headers libera o mesmo endereço de mídia da configuração", () => {
  expect(readFileSync("public/_headers", "utf8")).toContain(`img-src 'self' ${SITE.midia};`);
});
