import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { conectar } from "./apoio/conexao";

describe("alcance do usuário do build", () => {
  let db: pg.Client;
  beforeAll(async () => void (db = await conectar("blog_build")));
  afterAll(() => db.end());

  it("vê todos os publicados e nenhum outro post", async () => {
    const admin = await conectar("postgres");
    const { rows: esperados } = await admin.query("SELECT slug FROM posts WHERE status = 'publicado' ORDER BY slug");
    await admin.end();
    const { rows } = await db.query("SELECT slug FROM posts_publicados ORDER BY slug");
    expect(rows).toEqual(esperados);
    const slugs = rows.map((r) => r.slug);
    expect(slugs).toContain("introducao-a-programacao");
    for (const oculto of ["rascunho", "agendado-futuro", "arquivado"]) expect(slugs).not.toContain(oculto);
  });

  it.each(["posts", "usuarios", "revisoes", "migracoes"])("não lê a tabela %s", async (tabela) => {
    await expect(db.query(`SELECT 1 FROM ${tabela}`)).rejects.toMatchObject({ code: "42501" });
  });

  it("não grava", async () => {
    await expect(db.query("UPDATE publicacao SET pedido = 99")).rejects.toMatchObject({ code: "42501" });
  });
});

describe("alcance do usuário do painel", () => {
  let db: pg.Client;
  beforeAll(async () => void (db = await conectar("blog_app")));
  afterAll(() => db.end());

  it("não altera a estrutura nem lê o controle de migrations", async () => {
    await expect(db.query("CREATE TABLE invasora (a int)")).rejects.toMatchObject({ code: "42501" });
    await expect(db.query("SELECT 1 FROM migracoes")).rejects.toMatchObject({ code: "42501" });
  });

  it("recusa status desconhecido e agendamento sem data", async () => {
    await expect(db.query("UPDATE posts SET status = 'outro' WHERE slug = 'rascunho'")).rejects.toMatchObject({ code: "23514" });
    await expect(db.query("UPDATE posts SET status = 'agendado' WHERE slug = 'rascunho'")).rejects.toMatchObject({ code: "23514" });
  });

  it("não aceita o mesmo e-mail com outra caixa", async () => {
    await expect(
      db.query("INSERT INTO usuarios (email, nome, slug) VALUES ('DEV@example.com', 'X', 'x')"),
    ).rejects.toMatchObject({ code: "23505" });
  });
});
