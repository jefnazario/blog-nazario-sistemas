import { buscar, type ItemDeBusca } from "../lib/busca";

const formulario = document.querySelector<HTMLFormElement>("#busca")!;
const campo = document.querySelector<HTMLInputElement>("#q")!;
const situacao = document.querySelector<HTMLElement>("#situacao")!;
const resultados = document.querySelector<HTMLElement>("#resultados")!;

// A página traz o endereço do índice e as mensagens no idioma dela.
const textos: Record<"nenhum" | "um" | "varios" | "erro", string> = JSON.parse(formulario.dataset.textos!);

let indice: Promise<ItemDeBusca[]> | undefined;
const carregar = () =>
  (indice ??= fetch(formulario.dataset.indice!).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }));

function linha(item: ItemDeBusca) {
  const li = document.createElement("li");
  li.className = "item item-sem-capa";
  const titulo = document.createElement("h2");
  titulo.className = "item-titulo";
  const link = document.createElement("a");
  link.href = item.url;
  link.textContent = item.titulo;
  titulo.appendChild(link);
  const resumo = document.createElement("p");
  resumo.className = "item-resumo";
  resumo.textContent = item.resumo;
  li.appendChild(titulo);
  li.appendChild(resumo);
  return li;
}

async function atualizar() {
  const consulta = campo.value.trim();
  history.replaceState(null, "", consulta ? `?q=${encodeURIComponent(consulta)}` : location.pathname);
  if (!consulta) {
    situacao.textContent = "";
    resultados.replaceChildren();
    return;
  }
  try {
    const achados = buscar(await carregar(), consulta);
    if (campo.value.trim() !== consulta) return; // a pessoa continuou digitando
    situacao.textContent =
      achados.length === 0
        ? textos.nenhum.replace("{q}", () => consulta)
        : achados.length === 1 ? textos.um : textos.varios.replace("{n}", String(achados.length));
    resultados.replaceChildren(...achados.map(linha));
  } catch {
    indice = undefined;
    resultados.replaceChildren();
    situacao.textContent = textos.erro;
  }
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  void atualizar();
});
campo.addEventListener("input", () => void atualizar());
campo.value = new URLSearchParams(location.search).get("q") ?? "";
if (campo.value) void atualizar();
