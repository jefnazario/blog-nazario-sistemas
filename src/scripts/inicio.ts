import { buscar, type ItemDeBusca } from "../lib/busca";
import { $, $$, entre, rolarPara, semMovimento } from "./layout";

const doisDigitos = (n: number) => String(n).padStart(2, "0");
const fichario = $("[data-cabinet]");

/* ── Fichário: "pos" é a ficha da frente; --d é a distância de cada uma até ela ── */
if (fichario) {
  const palco = $(".bl-cabinet__stage")!;
  const barra = $("[data-bar]")!;
  const fichas = $$("[data-sheet]");
  const anterior = $<HTMLButtonElement>("[data-prev]")!;
  const proxima = $<HTMLButtonElement>("[data-next]")!;
  const estreita = matchMedia("(max-width: 860px)");
  const ultima = fichas.length - 1;
  let pos = 0;
  let vel = 0;
  let alvo = 0;
  let frente = -1;
  let quadro = 0;
  let antes = 0;

  const pintar = () => {
    const f = entre(Math.round(pos), 0, ultima);
    const fundo = estreita.matches ? 2 : 3;
    fichas.forEach((s, i) => {
      const d = i - pos;
      s.style.setProperty("--d", d.toFixed(4));
      s.style.zIndex = String(100 - i);
      // as que tombam se apagam no caminho; as do fundo esperam escondidas
      s.style.opacity = String(d < 0 ? entre((d + 0.86) / 0.34, 0, 1) : entre(fundo + 1 - d, 0, 1));
      s.style.visibility = d <= -0.86 || d >= fundo + 1 ? "hidden" : "";
    });
    if (f !== frente) {
      frente = f;
      fichas.forEach((s, i) => {
        s.classList.toggle("is-front", i === f);
        s.classList.toggle("is-live", i === f);
        $(".bl-sheet__card", s)!.inert = i !== f;
      });
      $("[data-cur]")!.textContent = doisDigitos(f + 1);
    }
    barra.style.setProperty("--p", String(ultima ? pos / ultima : 1));
  };
  // uma mola: pode ser interrompida em qualquer ponto
  const passo = (agora: number) => {
    const dt = Math.min(0.032, (agora - antes) / 1000);
    antes = agora;
    vel += ((alvo - pos) * 130 - vel * 21) * dt;
    pos += vel * dt;
    const chegou = Math.abs(alvo - pos) < 0.0008 && Math.abs(vel) < 0.01;
    if (chegou) {
      pos = alvo;
      vel = 0;
    }
    quadro = chegou ? 0 : requestAnimationFrame(passo);
    pintar();
  };
  const mover = () => {
    if (quadro) return;
    antes = performance.now();
    quadro = requestAnimationFrame(passo);
  };
  const ir = (i: number) => {
    alvo = entre(i, 0, ultima);
    anterior.disabled = alvo === 0;
    proxima.disabled = alvo === ultima;
    if (!semMovimento) return mover();
    pos = alvo;
    pintar();
  };
  const arquivar = () => {
    const colunas = estreita.matches ? 2 : 4;
    fichario.classList.add("is-filed");
    fichario.style.setProperty("--deep", String(Math.min(estreita.matches ? 2 : 3, ultima)));
    fichas.forEach((s, i) => {
      s.style.setProperty("--col", String(i % colunas));
      s.style.setProperty("--cols", String(colunas));
      $(".bl-sheet__tab b", s)!.textContent = doisDigitos(i + 1);
    });
    pintar();
  };
  $("[data-total]")!.textContent = doisDigitos(fichas.length);
  barra.hidden = !ultima;
  arquivar();
  ir(0);
  estreita.addEventListener("change", arquivar);

  fichas.forEach((s, i) => {
    $(".bl-sheet__tab", s)!.addEventListener("click", () => ir(i));
    // a capa viaja até a página do texto (view transition, em blog.css)
    for (const a of $$("a", s)) a.addEventListener("click", () => s.classList.add("is-leaving"));
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) for (const s of fichas) s.classList.remove("is-leaving");
  });
  anterior.addEventListener("click", () => ir(alvo - 1));
  proxima.addEventListener("click", () => ir(alvo + 1));
  fichario.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") ir(alvo + 1);
    else if (e.key === "ArrowLeft") ir(alvo - 1);
  });

  // arrastar para os lados: a ficha segue a mão, e um movimento rápido completa a troca
  let arrasto: { x: number; de: number; t: number; id: number } | null = null;
  let arrastou = false;
  palco.addEventListener("pointerdown", (e) => {
    if (e.button || !ultima) return;
    arrasto = { x: e.clientX, de: alvo, t: performance.now(), id: e.pointerId };
    arrastou = false;
  });
  addEventListener("pointermove", (e) => {
    if (e.pointerId !== arrasto?.id) return;
    const dx = e.clientX - arrasto.x;
    if (!arrastou && Math.abs(dx) < 8) return;
    arrastou = true;
    alvo = entre(arrasto.de - dx / (palco.offsetWidth * 0.6), -0.12, ultima + 0.12);
    if (!semMovimento) mover();
  });
  addEventListener("pointerup", (e) => {
    if (e.pointerId !== arrasto?.id) return;
    const dx = e.clientX - arrasto.x;
    const { de, t } = arrasto;
    arrasto = null;
    if (arrastou) ir(Math.abs(dx) > palco.offsetWidth * 0.18 || Math.abs(dx / (performance.now() - t)) > 0.35 ? de - Math.sign(dx) : de);
  });
  addEventListener("pointercancel", (e) => {
    if (e.pointerId !== arrasto?.id) return;
    const { de } = arrasto;
    arrasto = null;
    ir(de);
  });
  palco.addEventListener("dragstart", (e) => e.preventDefault());
  palco.addEventListener("click", (e) => {
    if (!arrastou) return;
    e.preventDefault();
    e.stopPropagation();
    arrastou = false;
  }, true);
}

/* ── Busca e assuntos: um filtro só. Durante a busca, os resultados tomam o lugar do fichário ── */
const formulario = $<HTMLFormElement>("[data-find]")!;
const campo = $<HTMLInputElement>("input", formulario)!;
const situacao = $("[data-status]")!;
const secao = $("[data-list]")!;
const lista = $("[data-rows]")!;
const nenhum = $("[data-none]")!;
const titulo = $("#lista-titulo")!;
const linhas = $$(".bl-row", lista);
const assuntos = $$<HTMLAnchorElement>("[data-tag]", formulario);
const textos: Record<"todos" | "resultados" | "nenhum" | "um" | "varios" | "erro", string> = JSON.parse(formulario.dataset.textos!);
const linhaDe = new Map(linhas.map((l) => [$("a", l)!.getAttribute("href")!, l]));
let assunto = "";

let indice: Promise<ItemDeBusca[]> | undefined;
const carregar = () =>
  (indice ??= fetch(formulario.dataset.indice!).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }));

async function atualizar() {
  const consulta = campo.value.trim();
  history.replaceState(null, "", consulta ? `?q=${encodeURIComponent(consulta)}` : location.pathname + location.hash);
  let achadas = linhas; // na ordem de publicação
  let erro = "";
  if (consulta) {
    try {
      achadas = buscar(await carregar(), consulta).flatMap((i) => linhaDe.get(i.url) ?? []);
    } catch {
      indice = undefined; // tenta de novo na próxima
      achadas = [];
      erro = textos.erro;
    }
    if (campo.value.trim() !== consulta) return; // a pessoa continuou digitando
  }
  if (assunto) achadas = achadas.filter((l) => l.dataset.tags!.split(" ").includes(assunto));

  const ativa = Boolean(consulta || assunto);
  for (const l of linhas) l.hidden = !achadas.includes(l);
  for (const l of achadas) lista.appendChild(l);
  for (const a of assuntos) {
    if (a.dataset.tag === assunto) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  }
  if (fichario) fichario.hidden = ativa;
  secao.classList.toggle("is-results", ativa);
  secao.hidden = !ativa && linhas.length < 2; // com um texto só, o fichário basta
  titulo.textContent = ativa ? textos.resultados : textos.todos;
  lista.hidden = !achadas.length;
  nenhum.hidden = achadas.length > 0 || Boolean(erro) || !linhas.length;
  situacao.textContent = erro || (ativa && achadas.length ? (achadas.length === 1 ? textos.um : textos.varios.replace("{n}", String(achadas.length))) : "");
}

let espera = 0;
function mudar() {
  clearTimeout(espera);
  lista.classList.add("is-switching");
  espera = window.setTimeout(async () => {
    await atualizar();
    lista.classList.remove("is-switching");
  }, semMovimento ? 0 : 160);
}
campo.addEventListener("input", mudar);
formulario.addEventListener("submit", async (e) => {
  e.preventDefault();
  await atualizar();
  if (campo.value.trim() && !secao.hidden) rolarPara(secao, -60);
});
for (const a of assuntos) {
  a.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // abre a página do assunto em outra aba
    e.preventDefault();
    assunto = a.dataset.tag!;
    mudar();
  });
}
campo.value = new URLSearchParams(location.search).get("q") ?? "";
if (campo.value) void atualizar();
