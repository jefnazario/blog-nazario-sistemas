import { getCollection, type CollectionEntry } from "astro:content";
import { CAMINHOS, IDIOMAS, PADRAO, type Idioma } from "../idiomas";
import { POSTS_POR_PAGINA } from "../site";

export type Post = CollectionEntry<"posts">;

/** Os publicados de um idioma, ou de todos, do mais novo para o mais antigo. */
export const listarPosts = async (idioma?: Idioma): Promise<Post[]> =>
  (await getCollection("posts", (p) => !idioma || p.data.idioma === idioma)).sort(
    (a, b) => +b.data.publicado_em - +a.data.publicado_em || a.id.localeCompare(b.id),
  );

/** Um idioma só entra no site quando tem algum texto publicado. O padrão existe sempre. */
export async function idiomasNoAr(): Promise<Idioma[]> {
  const posts = await getCollection("posts");
  return IDIOMAS.filter((i) => i === PADRAO || posts.some((p) => p.data.idioma === i));
}

export type Versoes = Partial<Record<Idioma, string>>;
/** O mesmo endereço em cada idioma no ar. */
export const versoesDe = async (caminho: (c: (typeof CAMINHOS)[Idioma]) => string): Promise<Versoes> =>
  Object.fromEntries((await idiomasNoAr()).map((i) => [i, caminho(CAMINHOS[i])]));

/** Traduções publicadas de um post, contando com ele mesmo. */
export const versoesDoPost = (post: Post, todos: Post[]): Versoes =>
  Object.fromEntries(
    todos
      .filter((p) => p.id === post.id || (post.data.traducao !== null && p.data.traducao === post.data.traducao))
      .map((p) => [p.data.idioma, CAMINHOS[p.data.idioma].post(p.id)]),
  );

/** Parâmetro das páginas [...x].astro: o caminho sem a barra inicial; vazio na página inicial. */
export const rota = (caminho: string) => caminho.slice(1) || undefined;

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
