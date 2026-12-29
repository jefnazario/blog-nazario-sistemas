// Uso: npm run banco. Deixe aberto enquanto desenvolve; Ctrl+C encerra.
// Para recomeçar do zero, encerre e apague a pasta .pgdata.
import { subir } from "./pg-local.mjs";

const servidor = await subir({ pasta: "./.pgdata", porta: 5544, persistente: true });
console.log("PostgreSQL local pronto em 127.0.0.1:5544, banco blog. Ctrl+C para encerrar.");

const manter = setInterval(() => {}, 60_000);
for (const sinal of ["SIGINT", "SIGTERM"]) {
  process.once(sinal, async () => {
    clearInterval(manter);
    await servidor.stop();
    process.exit(0);
  });
}
