import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const apoio = (arquivo: string) => fileURLToPath(new URL(`./tests/apoio/${arquivo}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "cloudflare:workers": apoio("cloudflare-workers.ts"),
      "astro:middleware": apoio("astro-middleware.ts"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "./tests/apoio/banco.ts",
    fileParallelism: false, // os testes dividem o mesmo banco
  },
});
