import { subir } from "../../scripts/pg-local.mjs";

/** Sobe um PostgreSQL só para os testes, recriado a cada execução. */
export default async function preparar() {
  const servidor = await subir({ pasta: "./.pgteste", porta: 5545, persistente: false });
  return () => servidor.stop();
}
