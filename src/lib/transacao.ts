import type pg from "pg";

export async function transacao<T>(db: pg.Client, usar: () => Promise<T>): Promise<T> {
  await db.query("BEGIN");
  try {
    const resultado = await usar();
    await db.query("COMMIT");
    return resultado;
  } catch (erro) {
    await db.query("ROLLBACK");
    throw erro;
  }
}
