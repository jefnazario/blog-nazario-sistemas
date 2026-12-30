import { $, $$, aoRolar, entre } from "./layout";

/* ── Sumário: a linha enche com a leitura e o trecho atual se destaca ── */
const sumario = $("[data-toc]");
if (sumario) {
  const texto = $("[data-prose]")!;
  const lista = $("ol", sumario)!;
  const links = $$<HTMLAnchorElement>("a", sumario);
  const titulos = links.map((a) => document.getElementById(a.hash.slice(1))!);
  let atual = -1;
  aoRolar(() => {
    const r = texto.getBoundingClientRect();
    const lido = entre((innerHeight * 0.5 - r.top) / r.height, 0, 1);
    $("[data-toc-pct]", sumario)!.textContent = `${Math.round(lido * 100)}%`;
    lista.style.setProperty("--p", lido.toFixed(4));
    const agora = titulos.findLastIndex((t) => t.getBoundingClientRect().top < innerHeight * 0.4);
    if (agora === atual) return;
    atual = agora;
    links.forEach((a, i) => {
      a.classList.toggle("is-on", i === atual);
      if (i === atual) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  });
}

/* ── Copiar link ── */
const copiar = $("[data-copy]");
let some = 0;
copiar?.addEventListener("click", async () => {
  await navigator.clipboard.writeText(copiar.dataset.copy!);
  const aviso = $("[data-copied]")!;
  aviso.textContent = copiar.dataset.ok!;
  clearTimeout(some);
  some = window.setTimeout(() => (aviso.textContent = ""), 2400);
});

/* ── Autoavaliação: marcar um sinal também acende o número dele no texto ── */
const avaliacao = $("[data-check]");
if (avaliacao) {
  const minimo = Number(avaliacao.dataset.check);
  const textos: Record<"inicio" | "poucos" | "muitos", string> = JSON.parse(avaliacao.dataset.textos!);
  const botoes = $$("button", avaliacao);
  const numeros = $$(".bl-num");
  botoes.forEach((b, i) =>
    b.addEventListener("click", () => {
      const marcado = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(marcado));
      numeros[i]?.classList.toggle("is-on", marcado);
      const n = botoes.filter((x) => x.getAttribute("aria-pressed") === "true").length;
      $("[data-check-n]", avaliacao)!.textContent = String(n);
      $("[data-check-result]", avaliacao)!.textContent = !n ? textos.inicio : n < minimo ? textos.poucos : textos.muitos;
      avaliacao.classList.toggle("is-high", n >= minimo);
    }),
  );
}
