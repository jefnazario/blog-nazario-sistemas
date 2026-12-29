import { bindings, defineConfig, triggers } from "cf/config";

// Valores provisórios: os IDs, o domínio, o time e os AUDs reais entram na etapa 2 do plano.
const ambientes = {
  production: { worker: "blog", hyperdrive: "0123456789abcdef0123456789abcdef", r2: "blog-media", dominio: "blog.seudominio.com.br", painel: "painel.seudominio.com.br", aud: "aud-teste" },
  staging: { worker: "blog-staging", hyperdrive: "1123456789abcdef0123456789abcdef", r2: "blog-media-staging", dominio: "staging.seudominio.com.br", painel: "painel-staging.seudominio.com.br", aud: "aud-staging-a-definir" },
};

export default defineConfig(({ mode }) => {
  const a = mode === "staging" ? ambientes.staging : ambientes.production;
  return {
    worker: {
      name: a.worker,
      entrypoint: "./src/worker.ts",
      compatibilityDate: "2026-12-17",
      domains: [a.dominio, a.painel], // o painel fica em outra origem, longe de scripts de terceiros nos posts
      workersDev: false, // o Access protege só o domínio do painel
      previewUrls: false,
      assets: {
        notFoundHandling: "404-page",
        runWorkerFirst: ["/admin", "/admin/*"], // sem isto, o navegador recebe 404 no painel
      },
      env: {
        BANCO: bindings.hyperdrive({ id: a.hyperdrive }),
        MEDIA: bindings.r2({ name: a.r2 }),
        DEPLOY_HOOK_URL: bindings.secret(),
        PAINEL_HOST: bindings.text(a.painel),
        ACCESS_TEAM_DOMAIN: bindings.text("http://127.0.0.1:4599"),
        ACCESS_AUD: bindings.text(a.aud),
      },
      triggers: [triggers.scheduled({ schedule: "*/5 * * * *" })],
      observability: { enabled: true },
    },
  };
});
