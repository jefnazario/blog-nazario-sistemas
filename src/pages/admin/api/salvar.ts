import type { APIRoute } from "astro";
import { Edicao, salvarPost } from "../../../lib/edicao";
import { dispararSePendente } from "../../../lib/publicacao";

export const prerender = false;

const RECUSAS = {
  inexistente: ["Post não encontrado", 404],
  proibido: ["Sem permissão", 403],
  conflito: ["Outra pessoa alterou este post", 409],
} as const;

export const POST: APIRoute = async ({ request, locals }) => {
  const { db, usuario } = locals;
  const entrada = Edicao.safeParse(await request.json().catch(() => null));
  if (!entrada.success) return new Response("Dados inválidos", { status: 400 });

  const r = await salvarPost(db, usuario, entrada.data);
  if (r.tipo !== "salvo") {
    const [texto, status] = RECUSAS[r.tipo];
    return new Response(texto, { status });
  }
  if (r.publicado) await dispararSePendente(db);
  return Response.json({ versao: r.versao });
};
