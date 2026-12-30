import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import { consultarNoBuild } from "./src/lib/banco-build.ts";
import { CAMINHOS, PADRAO } from "./src/idiomas.ts";
import { SITE } from "./src/site.ts";

// O simulador do build exige um endereço para a ligação BANCO, mas nenhuma página pronta a usa. Localmente vale o do .env.
process.env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_BANCO ??= "postgres://sem:uso@127.0.0.1:5432/build";

// Lido antes dos posts: se algo mudar durante o build, o painel acusa site desatualizado.
const [{ pedido }] = await consultarNoBuild("SELECT pedido FROM publicacao");
const redirecionamentos = await consultarNoBuild("SELECT origem, destino FROM redirecionamentos");
const posts = await consultarNoBuild("SELECT slug, idioma FROM posts_publicados");

// Sobre e busca eram páginas próprias; hoje ficam na página inicial de cada idioma.
const reunidas = Object.values(CAMINHOS).flatMap((c) => [[c.sobre, `${c.inicio}#sobre`], [c.busca, c.inicio]]);
// Os posts ficavam em /blog/; os links já compartilhados continuam valendo.
const antigos = posts.map((p) => [`${p.idioma === PADRAO ? "" : `/${p.idioma}`}/blog/${p.slug}`, CAMINHOS[p.idioma].post(p.slug)]);

export default defineConfig({
  site: SITE.url,
  output: "static", // tudo é estático, salvo páginas com prerender = false
  build: {
    format: "file", // /x responde direto, sem redirecionar para /x/
    inlineStylesheets: "never", // a política de segurança só aceita CSS em arquivo
  },
  session: false, // evita criar um KV que não será usado
  adapter: cloudflare({ imageService: "passthrough" }),
  redirects: Object.fromEntries([...reunidas, ...antigos, ...redirecionamentos.map((r) => [r.origem, r.destino])]),
  vite: {
    define: { __PEDIDO__: JSON.stringify(String(pedido)) },
    build: { assetsInlineLimit: 0 }, // idem para scripts
  },
});
