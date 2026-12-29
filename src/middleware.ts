import { defineMiddleware } from "astro:middleware";
import { env } from "cloudflare:workers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { comBanco } from "./lib/banco";

const { ACCESS_TEAM_DOMAIN, ACCESS_AUD } = env;
const jwks = createRemoteJWKSet(new URL(`${ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`));
const negar = (motivo: string) => new Response(motivo, { status: 403 });

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (!/^\/admin(\/|$)/.test(ctx.url.pathname)) return next();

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
    return new Response(await resposta.arrayBuffer(), resposta);
  });
});
