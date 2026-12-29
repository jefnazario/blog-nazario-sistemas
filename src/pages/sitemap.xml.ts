import { CAMINHOS } from "../idiomas";
import { agruparPorTag, idiomasNoAr, listarPosts, totalDePaginas } from "../lib/posts";
import { SITE } from "../site";

const url = (caminho: string, alterado?: Date) =>
  `<url><loc>${SITE.url}${caminho}</loc>${alterado ? `<lastmod>${alterado.toISOString()}</lastmod>` : ""}</url>`;

export const GET = async () => {
  const linhas = (await idiomasNoAr()).map(async (idioma) => {
    const c = CAMINHOS[idioma];
    const posts = await listarPosts(idioma);
    return [
      url(c.sobre),
      url(c.privacidade),
      ...Array.from({ length: totalDePaginas(posts) }, (_, i) => url(c.pagina(i + 1))),
      ...posts.map((p) => url(c.post(p.id), p.data.atualizado_em)),
      ...agruparPorTag(posts).map((t) => url(c.tag(t.slug))),
      ...[...new Set(posts.map((p) => p.data.autor_slug))].map((s) => url(c.autor(s))),
    ];
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${(await Promise.all(linhas)).flat().join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
};
