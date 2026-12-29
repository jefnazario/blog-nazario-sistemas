import type { APIRoute, InferGetStaticPropsType } from "astro";
import { CAMINHOS, TEXTOS } from "../../idiomas";
import { idiomasNoAr, listarPosts, rota } from "../../lib/posts";
import { escaparXml } from "../../lib/texto";
import { SITE } from "../../site";

export const getStaticPaths = async () =>
  (await idiomasNoAr()).map((idioma) => ({ params: { idioma: rota(CAMINHOS[idioma].inicio) }, props: { idioma } }));
type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = async ({ props: { idioma } }) => {
  const caminhos = CAMINHOS[idioma];
  const { frase, lang } = TEXTOS[idioma];
  const itens = (await listarPosts(idioma)).slice(0, 20).map(({ id, data }) => {
    const url = SITE.url + caminhos.post(id);
    return `<item><title>${escaparXml(data.titulo)}</title><link>${url}</link><guid>${url}</guid><pubDate>${data.publicado_em.toUTCString()}</pubDate><description>${escaparXml(data.resumo)}</description></item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${escaparXml(SITE.nome)}</title><link>${new URL(caminhos.inicio, SITE.url).href}</link><description>${escaparXml(frase.join(" "))}</description><language>${lang}</language><atom:link href="${SITE.url}${caminhos.rss}" rel="self" type="application/rss+xml"/>
${itens.join("\n")}
</channel></rss>
`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
};
