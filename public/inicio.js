// Roda antes da primeira pintura. Fica fora do HTML porque a política de segurança proíbe scripts embutidos.
(() => {
  const raiz = document.documentElement;
  raiz.classList.add("nz-js");

  // Tema: o escolhido pelo leitor, aqui ou no site da empresa (?theme=), ou o do aparelho.
  const valido = (t) => t === "light" || t === "dark";
  const url = new URL(location.href);
  let tema = url.searchParams.get("theme");
  if (url.searchParams.has("theme")) {
    url.searchParams.delete("theme");
    history.replaceState(null, "", url);
  }
  try {
    if (valido(tema)) localStorage.setItem("nz-theme", tema);
    else tema = localStorage.getItem("nz-theme");
  } catch {} // o navegador pode bloquear
  raiz.dataset.theme = valido(tema) ? tema : matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";

  // Troca de página: o topo fica parado enquanto o resto se dissolve (layout.css).
  const soltar = () => raiz.classList.remove("nz-vt-nav");
  addEventListener("pageswap", (e) => e.viewTransition && raiz.classList.add("nz-vt-nav"));
  addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return soltar();
    raiz.classList.add("nz-vt-nav");
    e.viewTransition.finished.then(soltar, soltar);
  });
})();
