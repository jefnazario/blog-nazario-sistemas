import { env } from "cloudflare:workers";
import pg from "pg";

/** Uma conexão por requisição. O Hyperdrive mantém o pool até o Aiven. */
export async function comBanco<T>(usar: (db: pg.Client) => Promise<T>): Promise<T> {
  const db = new pg.Client({ connectionString: env.BANCO.connectionString });
  await db.connect();
  try {
    return await usar(db);
  } finally {
    await db.end();
  }
}
