import type { APIRoute, InferGetStaticPropsType } from "astro";
import { CAMINHOS } from "../../idiomas";
import type { ItemDeBusca } from "../../lib/busca";
import { nomeDoAutor } from "../../lib/autores";
import { palavrasDe } from "../../lib/artigo";
import { idiomasNoAr, listarPosts, rota } from "../../lib/posts";

export const getStaticPaths = async () =>
  (await idiomasNoAr()).map((idioma) => ({ params: { idioma: rota(CAMINHOS[idioma].inicio) }, props: { idioma } }));
type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = async ({ props: { idioma } }) => {
  const itens: ItemDeBusca[] = (await listarPosts(idioma)).map(({ id, data, rendered }) => ({
    url: CAMINHOS[idioma].post(id),
    titulo: data.titulo,
    resumo: data.resumo,
    tags: data.tags.map((t) => t.nome),
    autor: nomeDoAutor(data),
    texto: palavrasDe(rendered?.html ?? ""),
  }));
  return Response.json(itens);
};
