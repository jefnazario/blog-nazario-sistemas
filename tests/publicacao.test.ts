import type pg from "pg";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispararSePendente, pedirPublicacao, publicarAgendados, publicarPost } from "../src/lib/publicacao";
import { transacao } from "../src/lib/transacao";
import { buscarPost, conectar } from "./apoio/conexao";

let db: pg.Client;
const contador = async () => (await db.query("SELECT pedido::int, disparado::int FROM publicacao")).rows[0];
const hook = vi.fn<typeof fetch>();

beforeEach(async () => {
  db = await conectar();
  await db.query("UPDATE publicacao SET pedido = 0, disparado = 0");
  await db.query("DELETE FROM posts WHERE slug LIKE 'teste-%'");
  await db.query(`INSERT INTO posts (slug, titulo, autor_id, status, agendado_para) VALUES
    ('teste-rascunho', 'T', 1, 'rascunho', NULL),
    ('teste-vencido', 'T', 1, 'agendado', '2026-01-02T12:00:00Z')`);
  hook.mockReset().mockResolvedValue(new Response("{}"));
  vi.stubGlobal("fetch", hook);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(async () => {
  await db.query("DELETE FROM posts WHERE slug LIKE 'teste-%'");
  await db.end();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("publicarPost", () => {
  it("publica, soma a versão e pede um build", async () => {
    const { id } = await buscarPost(db, "teste-rascunho");
    expect(await publicarPost(db, id, 1)).toBe(true);
    expect(await buscarPost(db, "teste-rascunho")).toMatchObject({ status: "publicado", versao: 2 });
    expect(await contador()).toEqual({ pedido: 1, disparado: 0 });
  });

  it("com versão antiga, não altera nada nem pede build", async () => {
    const { id } = await buscarPost(db, "teste-rascunho");
    expect(await publicarPost(db, id, 7)).toBe(false);
    expect(await buscarPost(db, "teste-rascunho")).toMatchObject({ status: "rascunho", versao: 1 });
    expect(await contador()).toEqual({ pedido: 0, disparado: 0 });
  });

  it("ao publicar de novo, preserva a data original", async () => {
    const { id } = await buscarPost(db, "teste-rascunho");
    await publicarPost(db, id, 1);
    const antes = await buscarPost(db, "teste-rascunho");
    await publicarPost(db, id, 2);
    expect((await buscarPost(db, "teste-rascunho")).publicado_em).toEqual(antes.publicado_em);
  });
});

describe("publicarAgendados", () => {
  it("publica só os vencidos, com o horário agendado", async () => {
    expect(await publicarAgendados(db)).toBe(1);
    expect(await buscarPost(db, "teste-vencido")).toMatchObject({
      status: "publicado",
      agendado_para: null,
      publicado_em: new Date("2026-01-02T12:00:00Z"),
    });
    expect(await buscarPost(db, "agendado-futuro")).toMatchObject({ status: "agendado" });
  });

  it("sem vencidos, não pede build", async () => {
    await publicarAgendados(db);
    expect(await publicarAgendados(db)).toBe(0);
    expect(await contador()).toEqual({ pedido: 1, disparado: 0 });
  });
});

describe("dispararSePendente", () => {
  it("sem pedido, não chama o hook", async () => {
    expect(await dispararSePendente(db)).toBe(true);
    expect(hook).not.toHaveBeenCalled();
  });

  it("dispara uma única vez por pedido", async () => {
    await pedirPublicacao(db);
    await dispararSePendente(db);
    await dispararSePendente(db);
    expect(hook).toHaveBeenCalledExactlyOnceWith("http://hook.test/build", { method: "POST" });
  });

  it.each([
    ["resposta de erro", () => hook.mockResolvedValueOnce(new Response("", { status: 500 }))],
    ["falha de rede", () => hook.mockRejectedValueOnce(new Error("sem rede"))],
  ])("após %s, mantém o pedido e tenta de novo", async (_nome, falhar) => {
    await pedirPublicacao(db);
    falhar();
    expect(await dispararSePendente(db)).toBe(false);
    expect(await contador()).toEqual({ pedido: 1, disparado: 0 });
    expect(await dispararSePendente(db)).toBe(true);
    expect(await contador()).toEqual({ pedido: 1, disparado: 1 });
  });
});

it("transacao desfaz tudo quando algo falha", async () => {
  await expect(
    transacao(db, async () => {
      await pedirPublicacao(db);
      throw new Error("interrompida");
    }),
  ).rejects.toThrow("interrompida");
  expect(await contador()).toEqual({ pedido: 0, disparado: 0 });
});
