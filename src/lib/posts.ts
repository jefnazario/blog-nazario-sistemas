import { getCollection, type CollectionEntry } from "astro:content";
import { POSTS_POR_PAGINA } from "../site";

export type Post = CollectionEntry<"posts">;

/** Todos os publicados, do mais novo para o mais antigo. */
export const listarPosts = async (): Promise<Post[]> =>
  (await getCollection("posts")).sort(
    (a, b) => +b.data.publicado_em - +a.data.publicado_em || a.id.localeCompare(b.id),
  );

export const totalDePaginas = (posts: Post[]) => Math.max(1, Math.ceil(posts.length / POSTS_POR_PAGINA));
export const fatiar = (posts: Post[], pagina: number) =>
  posts.slice((pagina - 1) * POSTS_POR_PAGINA, pagina * POSTS_POR_PAGINA);

/** Tags em uso, em ordem alfabética, com os respectivos posts. */
export function agruparPorTag(posts: Post[]) {
  const grupos = new Map<string, { slug: string; nome: string; posts: Post[] }>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      const grupo = grupos.get(tag.slug) ?? { ...tag, posts: [] };
      grupo.posts.push(post);
      grupos.set(tag.slug, grupo);
    }
  }
  return [...grupos.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Posts com mais tags em comum; empates e sobras seguem a ordem de publicação. */
export function relacionados(atual: Post, posts: Post[], quantos = 3) {
  const slugs = new Set(atual.data.tags.map((t) => t.slug));
  const comuns = (p: Post) => p.data.tags.filter((t) => slugs.has(t.slug)).length;
  return posts
    .filter((p) => p.id !== atual.id)
    .sort((a, b) => comuns(b) - comuns(a))
    .slice(0, quantos);
}
