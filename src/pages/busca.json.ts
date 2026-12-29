import type { ItemDeBusca } from "../lib/busca";
import { listarPosts } from "../lib/posts";

export const GET = async () => {
  const itens: ItemDeBusca[] = (await listarPosts()).map(({ id, data }) => ({
    slug: id,
    titulo: data.titulo,
    resumo: data.resumo,
    tags: data.tags.map((t) => t.nome),
  }));
  return Response.json(itens);
};
