import { createServer, type Server } from "node:http";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { onRequest } from "../src/middleware";
import { POST } from "../src/pages/admin/api/publicar";

const TIME = "http://127.0.0.1:4598";
const BLOG = "https://blog.test";
const PAINEL = "https://painel.test";
let servidor: Server;
let chave: CryptoKey;

async function token({ email = "dev@example.com", aud = "aud-teste", iss = TIME, validade = "5m", assinatura = chave } = {}) {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(validade)
    .sign(assinatura);
}

/** Passa a requisição pelo middleware, como o Astro faz. */
async function pedir(caminho: string, opcoes: RequestInit = {}, jwt?: string, origem = PAINEL) {
  const request = new Request(origem + caminho, opcoes);
  if (jwt) request.headers.set("cf-access-jwt-assertion", jwt);
  const locals: Record<string, any> = {};
  const proximo = vi.fn(async () => new Response("ok"));
  const resposta = (await onRequest({ url: new URL(request.url), request, locals } as any, proximo)) as Response;
  return { resposta, locals, proximo };
}

beforeAll(async () => {
  const par = await generateKeyPair("RS256");
  chave = par.privateKey;
  const jwk = { ...(await exportJWK(par.publicKey)), kid: "k1", alg: "RS256" };
  servidor = createServer((_req, res) => {
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ keys: [jwk] }));
  });
  await new Promise<void>((pronto) => servidor.listen(4598, "127.0.0.1", pronto));
});
afterAll(() => new Promise((fim) => servidor.close(fim)));
beforeEach(() => void vi.stubEnv("DEV", false)); // sem o atalho de login do `cf dev`

describe("middleware", () => {
  it("deixa o site público passar sem login", async () => {
    const { resposta, proximo } = await pedir("/administracao", {}, undefined, BLOG);
    expect(resposta.status).toBe(200);
    expect(proximo).toHaveBeenCalledOnce();
  });

  it("aceita token válido, ignorando a caixa do e-mail", async () => {
    const { resposta, locals } = await pedir("/admin", {}, await token({ email: "DEV@example.com" }));
    expect(resposta.status).toBe(200);
    expect(locals.usuario).toMatchObject({ nome: "Pessoa Admin", papel: "admin" });
  });

  it.each<[string, () => Promise<string | undefined>]>([
    ["ausente", async () => undefined],
    ["malformado", async () => "abc"],
    ["expirado", () => token({ validade: "-1m" })],
    ["de outro aplicativo", () => token({ aud: "outro" })],
    ["de outro time", () => token({ iss: "https://outro.test" })],
    ["com outra assinatura", async () => token({ assinatura: (await generateKeyPair("RS256")).privateKey })],
    ["de quem não tem cadastro", () => token({ email: "ninguem@example.com" })],
    ["de usuário inativo", () => token({ email: "inativo@example.com" })],
  ])("recusa token %s", async (_nome, gerar) => {
    for (const caminho of ["/admin", "/admin/", "/admin/api/publicar"]) {
      const { resposta, proximo } = await pedir(caminho, {}, await gerar());
      expect(resposta.status).toBe(403);
      expect(proximo).not.toHaveBeenCalled();
    }
  });

  it.each(["/admin", "/admin/", "/admin/api/publicar"])("não oferece %s no domínio do blog, nem com login", async (caminho) => {
    const { resposta, proximo } = await pedir(caminho, {}, await token(), BLOG);
    expect(resposta.status).toBe(404);
    expect(proximo).not.toHaveBeenCalled();
  });

  it("aceita gravação feita pelo próprio painel", async () => {
    const { resposta } = await pedir("/admin/api/publicar", { method: "POST", headers: { origin: PAINEL } }, await token());
    expect(resposta.status).toBe(200);
  });

  it("não deixa outro site embutir o painel", async () => {
    const { resposta } = await pedir("/admin", {}, await token());
    expect(resposta.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  });

  it.each([undefined, "https://mal.test", BLOG])("recusa gravação com origem %s", async (origem) => {
    const headers: Record<string, string> = origem ? { origin: origem } : {};
    const { resposta } = await pedir("/admin/api/publicar", { method: "POST", headers }, await token());
    expect(resposta.status).toBe(403);
  });
});

describe("POST /admin/api/publicar", () => {
  const chamar = (papel: string, corpo: string) =>
    POST({
      request: new Request(`${PAINEL}/admin/api/publicar`, { method: "POST", body: corpo }),
      locals: { db: { query: () => { throw new Error("não deveria consultar"); } }, usuario: { id: "1", nome: "X", papel } },
    } as any) as Promise<Response>;

  it("recusa autores", async () => {
    expect((await chamar("autor", '{"id":"1","versao":1}')).status).toBe(403);
  });

  it.each(["", "[]", '{"id":1,"versao":1}', '{"id":"1 OR 1=1","versao":1}', '{"id":"1","versao":0}'])(
    "recusa o corpo %j", async (corpo) => {
      expect((await chamar("editor", corpo)).status).toBe(400);
    });
});
