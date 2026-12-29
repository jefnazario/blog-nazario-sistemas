import { percentil } from "../lib/medicao";

const formulario = document.querySelector<HTMLFormElement>("#medir");
const situacao = document.querySelector<HTMLElement>("#situacao")!;
const medidas = document.querySelector<HTMLElement>("#medidas")!;
const ms = (n: number) => `${Math.round(n)} ms`;

async function chamar(url: string, opcoes?: RequestInit) {
  const r = await fetch(url, { ...opcoes, cache: "no-store", redirect: "manual" });
  if (r.type === "opaqueredirect") throw new Error("Sua sessão terminou. Recarregue a página e entre de novo.");
  return { status: r.status, corpo: await r.text() };
}

/** Repete em sequência, para não somar a espera de uma chamada na outra. */
async function repetir(nome: string, vezes: number, acao: () => Promise<{ status: number }>) {
  const tempos: number[] = [];
  const falhas = new Map<string, number>();
  for (let i = 1; i <= vezes; i++) {
    situacao.textContent = `${nome}: ${i} de ${vezes}`;
    const inicio = performance.now();
    const { status } = await acao();
    tempos.push(performance.now() - inicio);
    if (status !== 200) falhas.set(String(status), (falhas.get(String(status)) ?? 0) + 1);
  }
  const erradas = [...falhas.values()].reduce((a, b) => a + b, 0);
  const linha = document.createElement("tr");
  for (const texto of [
    nome, String(vezes - erradas), [...falhas].map(([s, n]) => `${n} com ${s}`).join(", ") || "0",
    ms(tempos[0]!), ms(percentil(tempos, 50)), ms(percentil(tempos, 99)),
  ]) {
    linha.appendChild(document.createElement("td")).textContent = texto;
  }
  medidas.appendChild(linha);
}

formulario?.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const botao = formulario.querySelector("button")!;
  const vezes = formulario.querySelector<HTMLInputElement>("#vezes")!.valueAsNumber;
  const pagina = `/admin/posts/${formulario.dataset.id}`;
  botao.disabled = true;
  medidas.replaceChildren();
  try {
    await repetir("Lista", vezes, () => chamar("/admin"));
    await repetir("Editor", vezes, () => chamar(pagina));

    const editor = new DOMParser().parseFromString((await chamar(pagina)).corpo, "text/html").querySelector<HTMLFormElement>("#editor");
    if (!editor) throw new Error("O editor não abriu.");
    const campos = Object.fromEntries(new FormData(editor));
    let versao = Number(editor.dataset.versao);
    await repetir("Gravação", vezes, async () => {
      const r = await chamar("/admin/api/salvar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...campos, id: editor.dataset.id, versao }),
      });
      if (r.status === 200) versao = JSON.parse(r.corpo).versao;
      return r;
    });
    situacao.textContent = "Pronto. Espere uns minutos e rode npm run cpu.";
  } catch (erro) {
    situacao.textContent = `Interrompido: ${(erro as Error).message}`;
  } finally {
    botao.disabled = false;
  }
});
