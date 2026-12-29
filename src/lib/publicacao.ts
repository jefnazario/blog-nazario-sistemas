import { env } from "cloudflare:workers";
import type pg from "pg";
import { transacao } from "./transacao";

/** Chame na mesma transação de qualquer mudança visível no site. */
export const pedirPublicacao = (db: pg.Client) =>
  db.query("UPDATE publicacao SET pedido = pedido + 1");

/** Publica se a versão ainda for a esperada. Devolve false em caso de conflito. */
export const publicarPost = (db: pg.Client, id: string, versao: number): Promise<boolean> =>
  transacao(db, async () => {
    const { rowCount } = await db.query(
      `UPDATE posts SET status = 'publicado', publicado_em = COALESCE(publicado_em, now()),
              agendado_para = NULL, versao = versao + 1, atualizado_em = now()
        WHERE id = $1 AND versao = $2`,
      [id, versao],
    );
    if (rowCount) await pedirPublicacao(db);
    return Boolean(rowCount);
  });

/** Publica os agendados cujo horário já passou. Devolve quantos foram. */
export const publicarAgendados = (db: pg.Client): Promise<number> =>
  transacao(db, async () => {
    const { rowCount } = await db.query(
      `UPDATE posts SET status = 'publicado', publicado_em = agendado_para, agendado_para = NULL,
              versao = versao + 1, atualizado_em = now()
        WHERE status = 'agendado' AND agendado_para <= now()`,
    );
    if (rowCount) await pedirPublicacao(db);
    return rowCount ?? 0;
  });

/** Dispara o build se houver pedido pendente. Se falhar, o cron tenta de novo. */
export async function dispararSePendente(db: pg.Client): Promise<boolean> {
  const { rows } = await db.query("SELECT pedido FROM publicacao WHERE pedido > disparado");
  if (!rows.length) return true;
  try {
    const r = await fetch(env.DEPLOY_HOOK_URL, { method: "POST" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
  } catch (erro) {
    console.error("build não disparado", (erro as Error).message);
    return false;
  }
  await db.query("UPDATE publicacao SET disparado = $1 WHERE disparado < $1", [rows[0].pedido]);
  return true;
}
