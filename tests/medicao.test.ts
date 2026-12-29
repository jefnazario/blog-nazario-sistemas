import { describe, expect, it } from "vitest";
import { decidir, percentil, resumirCpu } from "../src/lib/medicao";

let n = 0;
const registro = (cpuTimeMs: number, caminho = "/admin", outcome = "ok", requestId = `r${++n}`) => ({
  $metadata: { requestId },
  $workers: { cpuTimeMs, outcome, eventType: "fetch", event: { request: { method: "GET", url: `https://painel.test${caminho}` } } },
});

it("percentil usa a posição mais próxima", () => {
  const cem = Array.from({ length: 100 }, (_, i) => 100 - i);
  expect([percentil(cem, 50), percentil(cem, 99), percentil([4], 99)]).toEqual([50, 99, 4]);
});

it("agrupa por rota e conta cada chamada uma vez", () => {
  const resposta = {
    result: { events: { events: [
      registro(2), registro(4), registro(4, "/admin", "ok", "x"), registro(4, "/admin", "ok", "x"),
      registro(9, "/admin/posts/7"), registro(12, "/admin/posts/8", "exceededCpu"),
      { $metadata: { requestId: "c" }, $workers: { cpuTimeMs: 1, outcome: "ok", eventType: "scheduled", event: {} } },
    ] } },
  };
  expect(resumirCpu(resposta)).toEqual([
    { rota: "GET /admin", chamadas: 3, p50: 4, p99: 4, maximo: 4, excedidas: 0 },
    { rota: "GET /admin/posts/…", chamadas: 2, p50: 9, p99: 12, maximo: 12, excedidas: 1 },
    { rota: "scheduled", chamadas: 1, p50: 1, p99: 1, maximo: 1, excedidas: 0 },
  ]);
});

describe("decidir", () => {
  it.each([[6, "ok", "GRATUITO"], [7, "ok", "AJUSTAR"], [9, "ok", "AJUSTAR"], [10, "ok", "PAGO"], [3, "exceededCpu", "PAGO"]])(
    "p99 de %i ms, %s: %s", (cpu, resultado, esperado) => {
      expect(decidir(resumirCpu(Array.from({ length: 100 }, () => registro(cpu, "/admin", resultado))))).toMatch(new RegExp(`^${esperado}`));
    });
  it("não decide com poucas chamadas", () => expect(decidir(resumirCpu([registro(23), registro(6)]))).toMatch(/^POUCOS DADOS/));
  it("não decide sem dados", () => expect(decidir(resumirCpu({ result: [] }))).toMatch(/^Nenhuma/));
});

it("ignora /admin no domínio do blog, que responde 404", () => {
  const visita = registro(9);
  Object.assign(visita.$workers.event, { response: { status: 404 } });
  expect(resumirCpu([visita, registro(3)])).toMatchObject([{ rota: "GET /admin", chamadas: 1, maximo: 3 }]);
});
