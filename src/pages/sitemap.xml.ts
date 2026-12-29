import { agruparPorTag, listarPosts, totalDePaginas } from "../lib/posts";
import { SITE } from "../site";

export const GET = async () => {
  const posts = await listarPosts();
  const url = (caminho: string, alterado?: Date) =>
    `<url><loc>${SITE.url}${caminho}</loc>${alterado ? `<lastmod>${alterado.toISOString()}</lastmod>` : ""}</url>`;
  const linhas = [
    url("/"),
    url("/sobre"),
    ...Array.from({ length: totalDePaginas(posts) - 1 }, (_, i) => url(`/pagina/${i + 2}`)),
    ...posts.map((p) => url(`/blog/${p.id}`, p.data.atualizado_em)),
    ...agruparPorTag(posts).map((t) => url(`/tag/${t.slug}`)),
    ...[...new Set(posts.map((p) => p.data.autor_slug))].map((s) => url(`/autor/${s}`)),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${linhas.join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
};
