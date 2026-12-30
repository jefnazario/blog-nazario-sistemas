import { readFileSync } from "node:fs";
import type pg from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { importarPost, lerPost } from "../src/lib/importacao";
import { buscarPost, conectar } from "./apoio/conexao";

const arquivo = (cabecalho: string, corpo = "Texto.") => `---\n${cabecalho}\n---\n\n${corpo}\n`;
const ler = (cabecalho: string, corpo?: string, nome = "importado-a.md") => lerPost(nome, arquivo(cabecalho, corpo));

describe("lerPost", () => {
  it("lê o modelo sem avisos", () => {
    const { post, avisos } = lerPost("modelo-de-post.md", readFileSync("modelo-de-post.md", "utf8"));
    expect(avisos).toEqual([]);
    expect(post).toMatchObject({ slug: "quando-trocar-a-planilha", status: "rascunho", tags: ["Gestão", "Planilhas"] });
  });
  it("usa o nome do arquivo como slug e o primeiro # como título", () => {
    const { post } = lerPost("Gestão de Pessoas.md", "\uFEFF# O título\r\n\r\nTexto.\r\n\r\n## Parte\r\n");
    expect(post).toMatchObject({ slug: "gestao-de-pessoas", titulo: "O título", conteudo_md: "Texto.\n\n## Parte" });
    expect(post.status).toBeUndefined();
  });
  it("tira do texto só o título repetido", () => {
    expect(ler("titulo: Igual", "# Igual\n\nTexto.").post.conteudo_md).toBe("Texto.");
    expect(ler("titulo: Igual", "# Outro\n\nTexto.").post.conteudo_md).toBe("# Outro\n\nTexto.");
  });
  it("aceita tags em lista ou separadas por vírgula, e campos em branco", () => {
    expect(ler("titulo: T\ntags: Gestão, Dados\nresumo:\nautor: ''").post).toMatchObject({ tags: ["Gestão", "Dados"], resumo: "" });
  });
  describe("ficha da ferramenta de textos", () => {
    const ficha = (topo: string, corpo = "Texto.\n\n## Parte\n\nMais.") => lerPost("001-a.md", `${topo}\n\n---\n\n${corpo}`);
    const PT = "# Post 001. 29/12/2026. Texto em português\n\n**Título:** Papel: 7 sinais\n\n**Slug sugerido:** papel-sinais\n\n**Meta description:** Resumo.\n\n**Autor:** Fulano\n\n**CTA:** página";
    it("usa os campos conhecidos e tira as versões sociais", () => {
      const { post, avisos } = ficha(PT, "Texto.\n\n---\n\nMais.\n\n**[Falar](https://a.test)**\n\n---\n\n## Versão LinkedIn\n\nA\n\n## Versão Instagram\n\nB");
      expect(avisos).toEqual([]);
      expect(post).toEqual({ titulo: "Papel: 7 sinais", slug: "papel-sinais", resumo: "Resumo.", tags: [], idioma: "pt", traducao: "001", conteudo_md: "Texto.\n\n---\n\nMais.\n\n**[Falar](https://a.test)**" });
    });
    it("aceita status e agendamento na ficha", () =>
      expect(ficha(`${PT}\n\n**Status:** agendado\n\n**Agendado para:** 2027-01-01T09:00:00-03:00`).post).toMatchObject({ status: "agendado", agendado_para: "2027-01-01T09:00:00-03:00" }));
    it("com a data de hoje, publica o que já chegou e agenda o resto para 9h", () => {
      const em = (agora: string, topo = PT) => lerPost("a.md", `${topo}\n\n---\n\nTexto.`, new Date(agora)).post;
      expect(em("2026-12-29T09:00:00-03:00")).toMatchObject({ status: "publicado" });
      expect(em("2026-12-29T08:59:00-03:00")).toMatchObject({ status: "agendado", agendado_para: "2026-12-29T09:00:00-03:00" });
      expect(em("2026-12-30T00:00:00Z", `${PT}\n\n**Status:** rascunho`).status).toBe("rascunho");
      expect(() => em("2026-12-30T00:00:00Z", "# Post 001\n\n**Título:** T")).toThrow(/não tem a data/);
      expect(() => em("2026-12-30T00:00:00Z", "# Post 001. 45/13/2026\n\n**Título:** T")).toThrow(/data inválida/);
    });
    it.each([
      ["en", "# Post 002. 30/12/2026. English version, markdown\n\n**Title:** T\n\n**Suggested slug:** t-x\n\n**Meta description:** R", "## LinkedIn version (EN)"],
      ["es", "# Post 002. 30/12/2026. Versión en español, markdown\n\n**Título:** T\n\n**Slug sugerido:** t-x\n\n**Meta description:** R", "## Versión LinkedIn"],
    ])("lê a versão %s, com a mesma chave de tradução", (idioma, topo, social) => {
      const { post } = ficha(topo, `Texto.\n\n---\n\n${social}\n\nA`);
      expect(post).toEqual({ titulo: "T", slug: "t-x", resumo: "R", tags: [], idioma, traducao: "002", conteudo_md: "Texto." });
    });
  });
  it.each([
    ["titulo: Um: dois", "Texto.", /linha 2; textos com dois-pontos/],
    ["resumo: sem título", "Texto.", /^titulo: falta/],
    ["titulo: 2027", "Texto.", /^titulo: deve ser um texto/],
    ["titulo: T\nslug: Com Espaço", "Texto.", /^slug: use só/],
    ["titulo: T\nslug: sobre", "Texto.", /^slug: é o endereço de outra/],
    ["titulo: T\nstatus: pronto", "Texto.", /^status: deve ser rascunho/],
    ["titulo: T\nidioma: fr", "Texto.", /^idioma: deve ser pt, en, es/],
    ["titulo: T\nstatus: agendado", "Texto.", /^agendado_para: é obrigatório/],
    ["titulo: T\nstatus: agendado\nagendado_para: 2027-01-10 09:00", "Texto.", /^agendado_para: use o formato/],
    ["titulo: T\ntags: ['++']", "Texto.", /^tags: /],
    ["titulo: T", "", /^conteudo_md: o arquivo não tem texto/],
    [`titulo: ${"a".repeat(201)}`, "Texto.", /passa de 200/],
  ])("recusa %j", (cabecalho, corpo, motivo) => expect(() => ler(cabecalho, corpo)).toThrow(motivo));
  it("recusa cabeçalho sem fim", () => expect(() => lerPost("a.md", "---\ntitulo: T\n\nTexto")).toThrow(/não foi fechado/));
  it("avisa sobre campos ignorados, imagens de fora e HTML, mas não dentro de código", () => {
    const { avisos } = ler("titulo: T\nresumo: R\ndate: 2027-01-01", "![x](https://site.test/a.png)\n\n<div>oi</div>");
    expect(avisos).toHaveLength(3);
    expect(ler("titulo: T\nresumo: R", "`<div>`\n\n```html\n<p>![x](y.png)</p>\n```\n\n<https://a.test> e 1 < 2 > 0").avisos).toEqual([]);
  });
});

describe("importarPost", () => {
  let db: pg.Client;
  const limpar = () => db.query("DELETE FROM posts WHERE slug LIKE 'importado-%'").then(() => db.query("DELETE FROM tags WHERE slug LIKE 'imp-%'"));
  const pedido = async () => Number((await db.query("SELECT pedido FROM publicacao")).rows[0].pedido);
  const revisoes = async (id: string) => (await db.query("SELECT conteudo_md FROM revisoes WHERE post_id = $1 ORDER BY id", [id])).rows.map((r) => r.conteudo_md);
  const tags = async (id: string) => (await db.query("SELECT nome FROM post_tags JOIN tags t ON t.id = tag_id WHERE post_id = $1 ORDER BY nome", [id])).rows.map((r) => r.nome);
  beforeEach(async () => { db = await conectar(); await limpar(); });
  afterEach(async () => { await limpar(); await db.end(); });

  it("cria o rascunho com tags e revisão, sem pedir build", async () => {
    const antes = await pedido();
    expect(await importarPost(db, ler("titulo: T\ntags: [Imp Ação, imp acao, Imp Dois]").post)).toEqual({ situacao: "novo", status: "rascunho" });
    const post = await buscarPost(db, "importado-a");
    expect(post).toMatchObject({ titulo: "T", conteudo_md: "Texto.", status: "rascunho", publicado_em: null });
    expect(await tags(post.id)).toEqual(["Imp Dois", "imp acao"]);
    expect(await revisoes(post.id)).toEqual(["Texto."]);
    expect(await pedido()).toBe(antes);
  });
  it("simular não grava nada", async () => {
    const antes = await pedido();
    expect(await importarPost(db, ler("titulo: T\nstatus: publicado\ntags: imp-x").post, { simular: true })).toMatchObject({ situacao: "novo" });
    expect(await buscarPost(db, "importado-a")).toBeUndefined();
    expect((await db.query("SELECT FROM tags WHERE slug = 'imp-x'")).rowCount).toBe(0);
    expect(await pedido()).toBe(antes);
  });
  it("repetir não duplica nem altera; mudar exige atualizar e guarda a versão anterior", async () => {
    await importarPost(db, ler("titulo: T\ntags: imp-x").post);
    expect((await importarPost(db, ler("titulo: T\ntags: imp-x").post, { atualizar: true })).situacao).toBe("igual");
    const novo = ler("titulo: T\ntags: imp-y", "Outro.").post;
    expect((await importarPost(db, novo)).situacao).toBe("diferente");
    expect(await buscarPost(db, "importado-a")).toMatchObject({ conteudo_md: "Texto.", versao: 1 });
    expect((await importarPost(db, novo, { atualizar: true })).situacao).toBe("atualizado");
    const post = await buscarPost(db, "importado-a");
    expect(post).toMatchObject({ conteudo_md: "Outro.", versao: 2 });
    expect(await tags(post.id)).toEqual(["imp-y"]);
    expect(await revisoes(post.id)).toEqual(["Texto.", "Outro."]);
  });
  it("publica, pede build e não tira do ar por um arquivo ainda em rascunho", async () => {
    const antes = await pedido();
    await importarPost(db, ler("titulo: T").post);
    expect(await importarPost(db, ler("titulo: T\nstatus: publicado").post, { atualizar: true })).toEqual({ situacao: "atualizado", status: "publicado" });
    const { publicado_em } = await buscarPost(db, "importado-a");
    expect(publicado_em).toBeInstanceOf(Date);
    expect((await importarPost(db, ler("titulo: T").post, { atualizar: true })).situacao).toBe("igual");
    await importarPost(db, ler("titulo: T2").post, { atualizar: true });
    expect(await buscarPost(db, "importado-a")).toMatchObject({ titulo: "T2", status: "publicado", publicado_em });
    expect(await pedido()).toBe(antes + 2);
  });
  it("agenda com o fuso do arquivo", async () => {
    const { post } = ler("titulo: T\nstatus: agendado\nagendado_para: 2099-01-10T09:00:00-03:00");
    await importarPost(db, post);
    expect(await buscarPost(db, "importado-a")).toMatchObject({ status: "agendado", agendado_para: new Date("2099-01-10T12:00:00Z") });
    expect((await importarPost(db, post)).situacao).toBe("igual");
  });
  it("arquivo sem status troca o texto sem desfazer o agendamento", async () => {
    await importarPost(db, ler("titulo: T\nstatus: agendado\nagendado_para: 2099-01-10T09:00:00-03:00").post);
    expect((await importarPost(db, ler("titulo: T").post, { atualizar: true })).situacao).toBe("igual");
    expect(await importarPost(db, ler("titulo: T2").post, { atualizar: true })).toEqual({ situacao: "atualizado", status: "agendado" });
    expect(await buscarPost(db, "importado-a")).toMatchObject({ titulo: "T2", status: "agendado", agendado_para: new Date("2099-01-10T12:00:00Z") });
    await importarPost(db, ler("titulo: T2\nstatus: rascunho").post, { atualizar: true });
    expect(await buscarPost(db, "importado-a")).toMatchObject({ status: "rascunho", agendado_para: null });
  });
  it("une as traduções e recusa número ou slug de outro texto", async () => {
    const versao = (slug: string, idioma: string, extra = "traducao: imp-7") => ler(`titulo: T\nslug: importado-${slug}\nidioma: ${idioma}\n${extra}`).post;
    const colunas = async () => (await db.query("SELECT slug, idioma, traducao, versao FROM posts WHERE slug LIKE 'importado-%' ORDER BY slug")).rows;
    await importarPost(db, versao("a", "pt", ""));
    expect((await importarPost(db, versao("a", "pt"))).situacao).toBe("igual"); // só ganha o vínculo
    await importarPost(db, versao("b", "en"));
    expect(await colunas()).toEqual([
      { slug: "importado-a", idioma: "pt", traducao: "imp-7", versao: 1 },
      { slug: "importado-b", idioma: "en", traducao: "imp-7", versao: 1 },
    ]);
    await expect(importarPost(db, versao("c", "en"))).rejects.toThrow(/já é o post importado-b/);
    await expect(importarPost(db, versao("a", "es"))).rejects.toThrow(/já é de um post em Português/);
    expect(await colunas()).toHaveLength(2);
  });
  it("aceita o autor por e-mail ou slug e recusa quem não existe", async () => {
    await importarPost(db, ler("titulo: T\nautor: pessoa-autora").post);
    const { rows } = await db.query("SELECT u.slug FROM posts p JOIN usuarios u ON u.id = autor_id WHERE p.slug = 'importado-a'");
    expect(rows[0].slug).toBe("pessoa-autora");
    await expect(importarPost(db, { ...ler("titulo: T").post, autor: "ninguem" })).rejects.toThrow(/não está cadastrado/);
  });
});
