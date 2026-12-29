import pg from "pg";

const senhas = { postgres: "postgres", blog_app: "app", blog_build: "build" };

export async function conectar(usuario: keyof typeof senhas = "blog_app") {
  const db = new pg.Client(`postgres://${usuario}:${senhas[usuario]}@127.0.0.1:5545/blog`);
  await db.connect();
  return db;
}

export const buscarPost = async (db: pg.Client, slug: string) =>
  (await db.query("SELECT id, titulo, conteudo_md, status, versao, publicado_em, agendado_para FROM posts WHERE slug = $1", [slug])).rows[0];
