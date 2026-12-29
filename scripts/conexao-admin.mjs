import pg from "pg";

/** Conexão de quem administra o banco. Só para scripts rodados à mão. */
export async function conectarAdmin() {
  const ca = process.env.AIVEN_CA;
  const db = new pg.Client({
    connectionString: process.env.BLOG_ADMIN_DATABASE_URL, // sem ?sslmode=, que anularia a opção ssl
    ssl: ca ? { ca, rejectUnauthorized: true } : false,
  });
  await db.connect();
  return db;
}
