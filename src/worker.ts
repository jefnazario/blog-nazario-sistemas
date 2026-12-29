import { handle } from "@astrojs/cloudflare/handler";
import { comBanco } from "./lib/banco";
import { dispararSePendente, publicarAgendados } from "./lib/publicacao";

export default {
  fetch: (req, env, ctx) => handle(req, env, ctx),
  scheduled: () =>
    comBanco(async (db) => {
      await publicarAgendados(db);
      await dispararSePendente(db);
    }),
} satisfies ExportedHandler<Env>;
