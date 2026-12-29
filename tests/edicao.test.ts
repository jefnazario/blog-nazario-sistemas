import type pg from "pg";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../src/pages/admin/api/salvar";
import { buscarPost, conectar } from "./apoio/conexao";

let db: pg.Client;
const hook = vi.fn<typeof fetch>();
const pessoa = async (slug: string) =>
  (await db.query("SELECT id, nome, papel FROM usuarios WHERE slug = $1", [slug])).rows[0];

async function salvar(quem: string, dados: Record<string, unknown>) {
  const corpo = JSON.stringify({ versao: 1, titulo: "Novo título", resumo: "R", conteudo_md: "Texto", ...dados });
  const request = new Request("https://painel.test/admin/api/salvar", { method: "POST", body: corpo });
  return (await POST({ request, locals: { db, usuario: await pessoa(quem) } } as any)) as Response;
}
const revisoes = async (id: string) =>
  (await db.query("SELECT titulo, conteudo_md FROM revisoes WHERE post_id = $1", [id])).rows;

beforeEach(async () => {
  db = await conectar();
  await db.query("UPDATE publicacao SET pedido = 0, disparado = 0");
  await db.query("DELETE FROM posts WHERE slug LIKE 'edicao-%'");
  await db.query(`INSERT INTO posts (slug, titulo, autor_id, status, publicado_em)
    SELECT v.slug, 'T', u.id, v.status, v.em FROM (VALUES
      ('edicao-rascunho', 'pessoa-autora', 'rascunho', NULL::timestamptz),
      ('edicao-no-ar', 'pessoa-autora', 'publicado', now()),
      ('edicao-alheio', 'pessoa-editora', 'rascunho', NULL)) v(slug, autor, status, em)
    JOIN usuarios u ON u.slug = v.autor`);
  hook.mockReset().mockResolvedValue(new Response("{}"));
  vi.stubGlobal("fetch", hook);
});
afterEach(async () => {
  await db.query("DELETE FROM posts WHERE slug LIKE 'edicao-%'");
  await db.end();
  vi.unstubAllGlobals();
});

describe("POST /admin/api/salvar", () => {
  it("salva o rascunho, guarda a revisão e não pede build", async () => {
    const { id } = await buscarPost(db, "edicao-rascunho");
    const r = await salvar("pessoa-autora", { id });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ versao: 2 });
    expect(await buscarPost(db, "edicao-rascunho")).toMatchObject({ titulo: "Novo título", conteudo_md: "Texto", versao: 2 });
    expect(await revisoes(id)).toEqual([{ titulo: "Novo título", conteudo_md: "Texto" }]);
    expect(hook).not.toHaveBeenCalled();
  });

  it("ao salvar um post no ar, pede um build", async () => {
    const { id } = await buscarPost(db, "edicao-no-ar");
    expect((await salvar("pessoa-editora", { id })).status).toBe(200);
    expect(hook).toHaveBeenCalledOnce();
  });

  it("com versão antiga, responde 409 e não altera nada", async () => {
    const { id } = await buscarPost(db, "edicao-rascunho");
    expect((await salvar("pessoa-admin", { id, versao: 9 })).status).toBe(409);
    expect(await buscarPost(db, "edicao-rascunho")).toMatchObject({ titulo: "T", versao: 1 });
    expect(await revisoes(id)).toEqual([]);
  });

  it.each(["edicao-no-ar", "edicao-alheio"])("autor não altera %s", async (slug) => {
    const { id } = await buscarPost(db, slug);
    expect((await salvar("pessoa-autora", { id })).status).toBe(403);
    expect(await buscarPost(db, slug)).toMatchObject({ titulo: "T", versao: 1 });
  });

  it("responde 404 para post inexistente", async () => {
    expect((await salvar("pessoa-admin", { id: "999999" })).status).toBe(404);
  });

  it.each([{ id: "1 OR 1=1" }, { id: "1", titulo: " " }, { id: "1", versao: 0 }, { id: "1", conteudo_md: "a".repeat(500_001) }])(
    "recusa dados inválidos (%#)", async (dados) => {
      expect((await salvar("pessoa-admin", dados)).status).toBe(400);
    });
});
