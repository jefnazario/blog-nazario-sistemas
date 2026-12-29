import { listarPosts } from "../lib/posts";
import { escaparXml } from "../lib/texto";
import { SITE } from "../site";

export const GET = async () => {
  const itens = (await listarPosts()).slice(0, 20).map(({ id, data }) => {
    const url = `${SITE.url}/blog/${id}`;
    return `<item><title>${escaparXml(data.titulo)}</title><link>${url}</link><guid>${url}</guid><pubDate>${data.publicado_em.toUTCString()}</pubDate><description>${escaparXml(data.resumo)}</description></item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${escaparXml(SITE.nome)}</title><link>${SITE.url}</link><description>${escaparXml(SITE.descricao)}</description><language>pt-BR</language><atom:link href="${SITE.url}/rss.xml" rel="self" type="application/rss+xml"/>
${itens.join("\n")}
</channel></rss>
`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
};
