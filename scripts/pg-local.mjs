// PostgreSQL descartável para desenvolvimento e testes. Não use com o Aiven.
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";

const executar = promisify(execFile);
export const url = (porta, usuario, senha, banco = "blog") =>
  `postgres://${usuario}:${senha}@127.0.0.1:${porta}/${banco}`;

/** Sobe o servidor, cria papéis e banco e aplica migrations e dados de teste. */
export async function subir({ pasta, porta, persistente }) {
  const servidor = new EmbeddedPostgres({
    databaseDir: pasta,
    user: "postgres",
    password: "postgres",
    port: porta,
    persistent: persistente,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog() {},
  });
  if (!existsSync(`${pasta}/PG_VERSION`)) await servidor.initialise();
  await servidor.start();
  try {
    const raiz = new pg.Client(url(porta, "postgres", "postgres", "postgres"));
    await raiz.connect();
    try {
      const existe = await raiz.query("SELECT 1 FROM pg_database WHERE datname = 'blog'");
      if (!existe.rowCount) {
        await raiz.query("CREATE ROLE blog_app LOGIN PASSWORD 'app'");
        await raiz.query("CREATE ROLE blog_build LOGIN PASSWORD 'build'");
        await raiz.query("CREATE DATABASE blog");
      }
    } finally {
      await raiz.end();
    }
    const env = { ...process.env, AIVEN_CA: "", BLOG_ADMIN_DATABASE_URL: url(porta, "postgres", "postgres") };
    for (const origem of ["migrations", "seeds"]) {
      const { stdout } = await executar(process.execPath, ["scripts/migrar.mjs", origem], { env });
      if (stdout) process.stdout.write(stdout);
    }
  } catch (erro) {
    await servidor.stop();
    throw erro;
  }
  return servidor;
}
