import { bindings, defineConfig, triggers } from "cf/config";

const DOMINIO = "blog.jnazario.com"; // igual a "url" em src/site.ts
const PAINEL = "painel.jnazario.com"; // coberto inteiro pelo Access

export default defineConfig(() => {
  return {
    worker: {
      name: "jnazario-blog",
      entrypoint: "./src/worker.ts",
      compatibilityDate: "2026-12-17",
      domains: [DOMINIO, PAINEL], // o painel fica em outra origem, longe de scripts de terceiros nos posts
      workersDev: false, // o Access protege só o domínio do painel
      previewUrls: false,
      assets: {
        notFoundHandling: "404-page",
        runWorkerFirst: ["/admin", "/admin/*"], // sem isto, o navegador recebe 404 no painel
      },
      env: {
        BANCO: bindings.hyperdrive({ id: "fe2acc8d3b9d426b8658f6ac963c66eb" }),
        DEPLOY_HOOK_URL: bindings.secret(),
        PAINEL_HOST: bindings.text(PAINEL),
        ACCESS_TEAM_DOMAIN: bindings.text("https://siaonline.cloudflareaccess.com"),
        ACCESS_AUD: bindings.text("aab1a1f0d1f93b4d857dfda437b046479f00b229c9e11901c36e3c44c0970068"),
      },
      triggers: [triggers.scheduled({ schedule: "*/5 * * * *" })],
      observability: { enabled: true },
    },
  };
});
