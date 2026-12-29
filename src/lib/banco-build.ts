import { existsSync } from "node:fs";
import pg from "pg";

// O Astro não coloca o .env em process.env nesta fase. No Workers Builds o arquivo não existe.
if (existsSync(".env")) process.loadEnvFile(".env");

/** Só para o build, em Node. Nunca importe este arquivo em páginas ou no Worker. */
export async function consultarNoBuild<T extends pg.QueryResultRow>(sql: string): Promise<T[]> {
  const connectionString = process.env.BLOG_BUILD_DATABASE_URL;
  if (!connectionString) throw new Error("Defina BLOG_BUILD_DATABASE_URL");
  const ca = process.env.AIVEN_CA;
  const cliente = new pg.Client({
    connectionString, // sem ?sslmode=, que anularia a opção ssl abaixo
    ssl: ca ? { ca, rejectUnauthorized: true } : false,
    connectionTimeoutMillis: 15_000,
  });
  await cliente.connect();
  try {
    return (await cliente.query<T>(sql)).rows;
  } finally {
    await cliente.end();
  }
}
