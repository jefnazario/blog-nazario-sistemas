// Aplica, em ordem, os .sql de uma pasta que ainda não rodaram.
// Uso: node --env-file=.env.migracao scripts/migrar.mjs [pasta]
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const pasta = process.argv[2] ?? "migrations";
const ca = process.env.AIVEN_CA;
const db = new pg.Client({
  connectionString: process.env.BLOG_ADMIN_DATABASE_URL,
  ssl: ca ? { ca, rejectUnauthorized: true } : false,
});
await db.connect();
try {
  await db.query("SELECT pg_advisory_lock(727001)"); // impede duas execuções juntas
  await db.query(
    "CREATE TABLE IF NOT EXISTS migracoes (arquivo text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())",
  );
  const feitas = new Set((await db.query("SELECT arquivo FROM migracoes")).rows.map((l) => l.arquivo));
  for (const nome of (await readdir(pasta)).filter((n) => n.endsWith(".sql")).sort()) {
    const arquivo = `${pasta}/${nome}`;
    if (feitas.has(arquivo)) continue;
    await db.query("BEGIN");
    try {
      await db.query(await readFile(arquivo, "utf8"));
      await db.query("INSERT INTO migracoes (arquivo) VALUES ($1)", [arquivo]);
      await db.query("COMMIT");
      console.log("aplicada", arquivo);
    } catch (erro) {
      await db.query("ROLLBACK");
      throw erro;
    }
  }
} finally {
  await db.end();
}
