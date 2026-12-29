import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buscar, type ItemDeBusca } from "../src/lib/busca";
import { renderizar } from "../src/lib/markdown";
import { LADO, simboloDe, temaDe, TEMAS } from "../src/lib/simbolo";
import { dataPorExtenso, diaIso, escaparXml, jsonParaScript, minutosDeLeitura } from "../src/lib/texto";
import { SITE } from "../src/site";

describe("busca", () => {
  const item = (slug: string, titulo: string, resumo = "", tags: string[] = []): ItemDeBusca => ({ slug, titulo, resumo, tags });
  const itens = [
    item("a", "Backup testado", "Fala de programação"),
    item("b", "Introdução à programação", "Primeiros passos", ["Tecnologia"]),
    item("c", "Outro"),
  ];
  const slugs = (consulta: string) => buscar(itens, consulta).map((i) => i.slug);

  it("ignora acentos e caixa, com o título na frente", () => {
    expect(slugs("PROGRAMACAO")).toEqual(["b", "a"]);
    expect(slugs("programação")).toEqual(["b", "a"]);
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

describe("texto", () => {
  it("usa o dia de São Paulo, e não o de Londres", () => {
    const d = new Date("2026-03-10T01:30:00Z");
    expect(diaIso(d)).toBe("2026-03-09");
    expect(dataPorExtenso(d)).toBe("9 de março de 2026");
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

describe("símbolo", () => {
  it("é estável para o mesmo texto e varia entre textos", () => {
    expect(simboloDe("um-post")).toEqual(simboloDe("um-post"));
    const desenhos = new Set(Array.from({ length: 200 }, (_, i) => JSON.stringify(simboloDe(`post-${i}`))));
    expect(desenhos.size).toBeGreaterThan(190);
  });
  it("tem quatro módulos e usa todos os temas", () => {
    expect(simboloDe("x")).toHaveLength(4);
    expect(LADO).toBe(40);
    expect(new Set(Array.from({ length: 200 }, (_, i) => temaDe(`post-${i}`))).size).toBe(TEMAS.length);
  });
});

it("_headers libera o mesmo endereço de mídia da configuração", () => {
  expect(readFileSync("public/_headers", "utf8")).toContain(`img-src 'self' ${SITE.midia};`);
});
