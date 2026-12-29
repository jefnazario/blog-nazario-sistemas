import type { APIRoute } from "astro";
import { z } from "zod";
import { Id } from "../../../lib/edicao";
import { dispararSePendente, publicarPost } from "../../../lib/publicacao";

export const prerender = false;

const Entrada = z.object({ id: Id, versao: z.int().positive() });

export const POST: APIRoute = async ({ request, locals }) => {
  const { db, usuario } = locals;
  if (usuario.papel === "autor") return new Response("Sem permissão", { status: 403 });

  const entrada = Entrada.safeParse(await request.json().catch(() => null));
  if (!entrada.success) return new Response("Dados inválidos", { status: 400 });

  const publicou = await publicarPost(db, entrada.data.id, entrada.data.versao);
  if (!publicou) return new Response("Outra pessoa alterou este post", { status: 409 });
  return Response.json({ buildDisparado: await dispararSePendente(db) });
};
