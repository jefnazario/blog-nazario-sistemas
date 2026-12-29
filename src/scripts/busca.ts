import { buscar, type ItemDeBusca } from "../lib/busca";

const formulario = document.querySelector<HTMLFormElement>("#busca")!;
const campo = document.querySelector<HTMLInputElement>("#q")!;
const situacao = document.querySelector<HTMLElement>("#situacao")!;
const resultados = document.querySelector<HTMLElement>("#resultados")!;

let indice: Promise<ItemDeBusca[]> | undefined;
const carregar = () =>
  (indice ??= fetch("/busca.json").then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }));

function linha(item: ItemDeBusca) {
  const li = document.createElement("li");
  li.className = "item item-sem-capa";
  const titulo = document.createElement("h2");
  titulo.className = "item-titulo";
  const link = document.createElement("a");
  link.href = `/blog/${item.slug}`;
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
        ? `Nenhum texto com “${consulta}”. Tente uma palavra mais curta ou escolha um assunto.`
        : achados.length === 1 ? "1 texto encontrado" : `${achados.length} textos encontrados`;
    resultados.replaceChildren(...achados.map(linha));
  } catch {
    indice = undefined;
    resultados.replaceChildren();
    situacao.textContent = "Não foi possível carregar a busca. Confira a conexão e tente de novo.";
  }
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  void atualizar();
});
campo.addEventListener("input", () => void atualizar());
campo.value = new URLSearchParams(location.search).get("q") ?? "";
if (campo.value) void atualizar();
