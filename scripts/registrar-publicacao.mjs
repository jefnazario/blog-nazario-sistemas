// Último passo de npm run publicar: marca como atendido o pedido incluído no site gerado.
// Sem isto, o cron insistiria no Deploy Hook, que só existe a partir da etapa 5 do plano.
import { readFile } from "node:fs/promises";
import { conectarAdmin } from "./conexao-admin.mjs";

const { pedido } = JSON.parse(await readFile(".cloudflare/output/v1/workers/default/assets/versao.json", "utf8"));
const db = await conectarAdmin();
try {
  await db.query("UPDATE publicacao SET disparado = $1 WHERE disparado < $1 AND pedido >= $1", [pedido]);
} finally {
  await db.end();
}
