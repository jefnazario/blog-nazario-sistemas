import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { IDIOMAS } from "./idiomas";
import { consultarNoBuild } from "./lib/banco-build";
import { renderizar } from "./lib/markdown";
import { minutosDeLeitura } from "./lib/texto";

const posts = defineCollection({
  loader: {
    name: "aiven-posts",
    async load({ store, parseData, logger }) {
      const linhas = await consultarNoBuild<any>("SELECT * FROM posts_publicados");
      store.clear();
      for (const p of linhas) {
        const data = await parseData({ id: p.slug, data: { ...p, minutos: minutosDeLeitura(p.conteudo_md) } });
        store.set({ id: p.slug, data, rendered: { html: renderizar(p.conteudo_md, data.idioma) } });
      }
      logger.info(`${linhas.length} posts publicados`);
    },
  },
  schema: z.object({
    slug: z.string(),
    idioma: z.enum(IDIOMAS),
    traducao: z.string().nullable(),
    titulo: z.string(),
    resumo: z.string(),
    minutos: z.number(),
    seo_titulo: z.string().nullable(),
    seo_descricao: z.string().nullable(),
    autor_nome: z.string(),
    autor_slug: z.string(),
    autor_bio: z.string(),
    publicado_em: z.coerce.date(),
    atualizado_em: z.coerce.date(),
    capa_chave: z.string().nullable(),
    capa_larguras: z.array(z.number()).nullable(),
    capa_extensao: z.string().nullable(),
    capa_alt: z.string().nullable(),
    tags: z.array(z.object({ slug: z.string(), nome: z.string() })),
  }),
});

export const collections = { posts };
