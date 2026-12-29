import { defineMiddleware } from "astro:middleware";
import { env } from "cloudflare:workers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { comBanco } from "./lib/banco";
import { SITE } from "./site";

const { ACCESS_TEAM_DOMAIN, ACCESS_AUD, PAINEL_HOST } = env;
const jwks = createRemoteJWKSet(new URL(`${ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`));
const negar = (motivo: string) => new Response(motivo, { status: 403 });

// public/_headers não vale para respostas do Worker. frame-ancestors impede que o blog embuta o painel.
const SEGURANCA = {
  "content-security-policy":
    `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' ${SITE.midia}; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (!/^\/admin(\/|$)/.test(ctx.url.pathname)) return next();

  // O mesmo Worker atende o blog; o painel só existe no domínio dele. Em `cf dev` tudo é localhost.
  if (!import.meta.env.DEV && ctx.url.hostname !== PAINEL_HOST) {
    return new Response("Página não encontrada", { status: 404 });
  }

  const { method, headers } = ctx.request;
  if (method !== "GET" && method !== "HEAD" && headers.get("origin") !== ctx.url.origin) {
    return negar("Origem inválida");
  }

  let email: unknown;
  if (import.meta.env.DEV) {
    email = "dev@example.com"; // só em `cf dev`; o build remove este ramo
  } else {
    try {
      const token = headers.get("cf-access-jwt-assertion") ?? "";
      const { payload } = await jwtVerify(token, jwks, {
        issuer: ACCESS_TEAM_DOMAIN,
        audience: ACCESS_AUD,
      });
      email = payload.email;
    } catch {
      return negar("Acesso negado");
    }
  }
  if (typeof email !== "string") return negar("Acesso negado");

  return comBanco(async (db) => {
    const { rows } = await db.query(
      "SELECT id, nome, papel FROM usuarios WHERE lower(email) = lower($1) AND ativo",
      [email],
    );
    if (!rows.length) return negar("Usuário sem cadastro");
    Object.assign(ctx.locals, { db, usuario: rows[0] });
    const resposta = await next();
    // A página sai em streaming; termine-a antes de fechar a conexão.
    const pronta = new Response(await resposta.arrayBuffer(), resposta);
    // Em `cf dev`, o Vite usa scripts embutidos, que esta política bloquearia.
    if (!import.meta.env.DEV) for (const [nome, valor] of Object.entries(SEGURANCA)) pronta.headers.set(nome, valor);
    return pronta;
  });
});
