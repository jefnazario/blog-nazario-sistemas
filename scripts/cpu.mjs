// Resume a CPU do painel a partir do Workers Logs e aplica a tabela de decisão da etapa 2.
// Uso: npm run cpu [horas] [worker]. Requer cf auth login.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { decidir, resumirCpu } from "../src/lib/medicao.ts";

const [horas = "1", worker = "jnazario-blog"] = process.argv.slice(2);
const agora = Date.now();
const consulta = {
  queryId: "medicao-cpu",
  view: "events",
  limit: 2000, // o máximo por consulta
  timeframe: { from: agora - Number(horas) * 3_600_000, to: agora },
  parameters: {
    filterCombination: "and",
    filters: [
      { key: "$metadata.service", type: "string", operation: "eq", value: worker },
      { key: "$workers.cpuTimeMs", type: "number", operation: "exists" },
    ],
  },
};
const { stdout } = await promisify(execFile)(
  process.execPath,
  ["node_modules/cf/bin/cf", "o11y", "telemetry", "query", "--body", JSON.stringify(consulta)],
  { maxBuffer: 256 * 1024 * 1024 },
);
const linhas = resumirCpu(JSON.parse(stdout));
console.table(linhas);
console.log(decidir(linhas));
if (linhas.reduce((n, l) => n + l.chamadas, 0) >= 2000) console.log("Aviso: a consulta atingiu o limite de 2.000 registros. Use menos horas.");
