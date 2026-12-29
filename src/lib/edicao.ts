import type pg from "pg";
import { z } from "zod";
import { pedirPublicacao } from "./publicacao";
import { transacao } from "./transacao";

type Usuario = App.Locals["usuario"];

// O driver devolve bigint como texto; por isso o id é uma string de dígitos.
export const Id = z.string().regex(/^\d{1,18}$/);
export const Edicao = z.object({
  id: Id,
  versao: z.int().positive(),
  titulo: z.string().trim().min(1).max(200),
  resumo: z.string().trim().max(500),
  conteudo_md: z.string().max(500_000),
});

/** Autores mexem só nos próprios rascunhos; editores e admins, em qualquer post. */
export const podeEditar = (usuario: Usuario, post: { autor_id: string; status: string }) =>
  usuario.papel !== "autor" || (post.autor_id === usuario.id && post.status === "rascunho");

type Resultado =
  | { tipo: "salvo"; versao: number; publicado: boolean }
  | { tipo: "inexistente" | "proibido" | "conflito" };

/** Salva o texto e guarda a revisão. Se o post já está no ar, pede um novo build. */
export const salvarPost = (db: pg.Client, usuario: Usuario, e: z.infer<typeof Edicao>): Promise<Resultado> =>
  transacao(db, async () => {
    const { rows } = await db.query<{ autor_id: string; status: string; versao: number }>(
      "SELECT autor_id, status, versao FROM posts WHERE id = $1 FOR UPDATE",
      [e.id],
    );
    const post = rows[0];
    if (!post) return { tipo: "inexistente" };
    if (!podeEditar(usuario, post)) return { tipo: "proibido" };
    if (post.versao !== e.versao) return { tipo: "conflito" };

    await db.query(
      `UPDATE posts SET titulo = $2, resumo = $3, conteudo_md = $4, versao = versao + 1, atualizado_em = now()
        WHERE id = $1`,
      [e.id, e.titulo, e.resumo, e.conteudo_md],
    );
    await db.query("INSERT INTO revisoes (post_id, titulo, conteudo_md, criada_por) VALUES ($1, $2, $3, $4)", [
      e.id, e.titulo, e.conteudo_md, usuario.id,
    ]);
    const publicado = post.status === "publicado";
    if (publicado) await pedirPublicacao(db);
    return { tipo: "salvo", versao: post.versao + 1, publicado };
  });
