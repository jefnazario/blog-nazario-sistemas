// Comportamento comum a todas as páginas: rolagem suave, topo, tema e efeitos de entrada.
// Versão de js/layout.js e js/page-effects.js do site da empresa; public/inicio.js roda antes, no <head>.
//   [data-hero]       entra ao carregar (recebe .is-in)
//   [data-split]      título cujas palavras surgem uma a uma
//   [data-clip]       abre do centro para as bordas
//   [data-highlight]  frase que acende conforme a rolagem
//   [data-glow]       brilho que segue o cursor
import Lenis from "lenis";

// Não usa ParentNode: os tipos do Workers declaram outro Element, que conflita com o do navegador.
type Onde = Pick<Document, "querySelector" | "querySelectorAll">;
export const $ = <E extends HTMLElement = HTMLElement>(seletor: string, em: Onde = document) => em.querySelector<E>(seletor);
export const $$ = <E extends HTMLElement = HTMLElement>(seletor: string, em: Onde = document) => [...em.querySelectorAll<E>(seletor)];
export const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const temCursor = matchMedia("(hover: hover)").matches;
const raiz = document.documentElement;
const topo = $(".nz-header")!;

/* ── Rolagem suave ── */
const lenis = semMovimento ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
if (lenis) {
  const quadro = (t: number) => {
    lenis.raf(t);
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
}
export function rolarPara(alvo: HTMLElement | number, folga = 0) {
  if (lenis) return lenis.scrollTo(alvo, { offset: folga, duration: 1.4 });
  scrollTo({ top: typeof alvo === "number" ? alvo : alvo.getBoundingClientRect().top + scrollY + folga });
}
document.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (a.hasAttribute("data-scroll-top")) {
    e.preventDefault();
    return rolarPara(0);
  }
  if (a.classList.contains("nz-skip")) return; // precisa mover o foco, como o navegador faz
  const url = new URL(a.href);
  if (!url.hash || url.origin !== location.origin || url.pathname !== location.pathname) return;
  const alvo = document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (!alvo) return;
  e.preventDefault();
  rolarPara(alvo, -40);
  history.replaceState(null, "", url.hash);
});

/** Chama a função agora e a cada quadro com rolagem. */
const aoRolarFns: (() => void)[] = [];
let agendado = false;
const rodar = () => {
  agendado = false;
  for (const fn of aoRolarFns) fn();
};
addEventListener("scroll", () => {
  if (!agendado) requestAnimationFrame(rodar);
  agendado = true;
}, { passive: true });
addEventListener("resize", rodar);
export function aoRolar(fn: () => void) {
  aoRolarFns.push(fn);
  fn();
}

/* ── Topo: some ao descer; volta ao subir ou quando o cursor chega perto ── */
let ultimoY = scrollY;
let descendo = false;
const esconder = (sim: boolean) => topo.classList.toggle("is-hidden", sim);
const emUso = () => topo.matches(".is-menu-open, .is-peek, :hover") || topo.contains(document.activeElement);
addEventListener("scroll", () => {
  const y = scrollY;
  if (Math.abs(y - ultimoY) < 4) return;
  descendo = y > ultimoY;
  if (y < 120 || !descendo) esconder(false);
  else if (!emUso()) esconder(true);
  ultimoY = y;
}, { passive: true });
// is-peek mantém a área ativa; sem ela, a barra voltaria, perderia o cursor e entraria em ciclo.
topo.addEventListener("mouseenter", () => {
  if (topo.classList.contains("is-hidden")) topo.classList.add("is-peek");
  esconder(false);
});
topo.addEventListener("mouseleave", () => {
  topo.classList.remove("is-peek");
  if (descendo && scrollY > 120 && !topo.classList.contains("is-menu-open") && !topo.contains(document.activeElement)) esconder(true);
});

/* ── Pílula que desliza entre os links ── */
const links = $(".nz-nav__links")!;
const ativo = $(".nz-nav__link.is-active", links);
const situar = (a: HTMLElement) => {
  links.style.setProperty("--pill-x", `${a.parentElement!.offsetLeft}px`);
  links.style.setProperty("--pill-w", `${a.offsetWidth}px`);
};
const sumir = () => links.classList.remove("has-pill");
for (const a of $$(".nz-nav__link", links)) {
  const mover = () => {
    if (!links.classList.contains("has-pill")) {
      // na primeira vez, aparece no link ativo e desliza dali
      links.classList.add("is-instant");
      situar(ativo ?? a);
      void links.offsetWidth;
      links.classList.remove("is-instant");
    }
    situar(a);
    links.classList.add("has-pill");
  };
  a.addEventListener("mouseenter", mover);
  a.addEventListener("focus", mover);
}
links.addEventListener("mouseleave", sumir);
links.addEventListener("focusout", (e) => {
  if (!links.contains(e.relatedTarget as Node | null)) sumir();
});

/* ── Serviços: o cartão ao lado acompanha o item ── */
const itens = $$(".nz-drop__item");
const mostrar = (item: HTMLElement) => {
  for (const i of itens) i.classList.toggle("is-on", i === item);
  $(".nz-drop__preview")!.dataset.active = String(itens.indexOf(item));
};
for (const item of itens) {
  item.addEventListener("mouseenter", () => mostrar(item));
  item.addEventListener("focus", () => mostrar(item));
}
mostrar(itens[0]!);

/* ── Idiomas: abre com o cursor ou o foco (CSS); o clique serve ao toque ── */
const idiomas = $(".nz-lang");
$(".nz-lang__toggle")?.addEventListener("click", () => idiomas!.classList.toggle("is-open"));
document.addEventListener("click", (e) => {
  if (!idiomas?.contains(e.target as Node)) idiomas?.classList.remove("is-open");
});

/* ── Menu do celular ── */
const menu = $(".nz-burger")!;
function abrirMenu(sim: boolean) {
  topo.classList.toggle("is-menu-open", sim);
  menu.setAttribute("aria-expanded", String(sim));
  menu.setAttribute("aria-label", (sim ? menu.dataset.fechar : menu.dataset.abrir)!);
  raiz.classList.toggle("nz-no-scroll", sim);
  if (sim) lenis?.stop();
  else lenis?.start();
}
const fecharMenu = () => topo.classList.contains("is-menu-open") && abrirMenu(false);
menu.addEventListener("click", () => abrirMenu(!topo.classList.contains("is-menu-open")));
for (const a of $$(".nz-mobile a")) a.addEventListener("click", fecharMenu);
matchMedia("(min-width: 961px)").addEventListener("change", (e) => e.matches && fecharMenu());
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (topo.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  idiomas?.classList.remove("is-open");
  fecharMenu();
});

/* ── Tema: o do aparelho até o leitor escolher; a escolha fica guardada neste aparelho ── */
const guardado = () => {
  try {
    return localStorage.getItem("nz-theme");
  } catch {
    return null;
  }
};
let tema = raiz.dataset.theme;
function mudarTema(novo: string, animado: boolean) {
  tema = novo;
  raiz.classList.add("nz-theme-swap");
  const pronto = () => raiz.classList.remove("nz-theme-swap");
  if (!animado || semMovimento || !document.startViewTransition) {
    raiz.dataset.theme = novo;
    requestAnimationFrame(() => requestAnimationFrame(pronto));
    return;
  }
  // o tema novo se abre em círculo, a partir do botão
  const b = $(".nz-theme")!.getBoundingClientRect();
  const x = b.left + b.width / 2;
  const y = b.top + b.height / 2;
  const alcance = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const troca = document.startViewTransition(() => void (raiz.dataset.theme = novo));
  troca.ready.then(
    () =>
      raiz.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${alcance}px at ${x}px ${y}px)`] },
        { duration: 620, easing: "cubic-bezier(0.77, 0, 0.175, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    () => {},
  );
  troca.finished.then(pronto, pronto);
}
$(".nz-theme")!.addEventListener("click", () => {
  mudarTema(tema === "light" ? "dark" : "light", true);
  try {
    localStorage.setItem("nz-theme", tema!);
  } catch {} // o navegador pode bloquear
});
matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => {
  if (!guardado()) mudarTema(e.matches ? "light" : "dark", false);
});
// O site da empresa fica em outro domínio e não vê a escolha feita aqui: ela vai junto no link.
document.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="https://www.jnazario.com"]');
  const escolhido = guardado();
  if (!a || !escolhido) return;
  const url = new URL(a.href);
  url.searchParams.set("theme", escolhido);
  a.href = url.href;
}, true);

/* ── Botões que seguem o cursor ── */
if (temCursor && !semMovimento) {
  for (const b of $$("[data-magnetic]")) {
    b.addEventListener("mousemove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.3}px,${(e.clientY - r.top - r.height / 2) * 0.45}px)`;
    });
    b.addEventListener("mouseleave", () => (b.style.transform = ""));
  }
}
if (temCursor) {
  for (const el of $$("[data-glow]")) {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  }
}

/* ── Entradas: aparecem ao descer e se recolhem ao sair por baixo ── */
function aoVer(el: HTMLElement, classe: string, parte: number) {
  if (semMovimento) return el.classList.add(classe);
  new IntersectionObserver(([v]) => {
    if (v!.isIntersecting) el.classList.add(classe);
    else if (v!.boundingClientRect.top > 0) el.classList.remove(classe);
  }, { threshold: parte }).observe(el);
}
for (const el of $$("[data-split]")) {
  $$(".nz-word > span", el).forEach((p, i) => p.style.setProperty("--i", String(i)));
  if (!el.closest("[data-hero]")) aoVer(el, "is-visible", 0.4);
}
for (const el of $$("[data-clip]")) aoVer(el, "is-in", 0.12);
requestAnimationFrame(() => {
  for (const el of $$("[data-hero]")) {
    el.classList.add("is-in");
    for (const t of $$("[data-split]", el)) t.classList.add("is-visible");
  }
});
for (const el of $$("[data-highlight]")) {
  const palavras = $$(".nz-hw", el);
  aoRolar(() => {
    const r = el.getBoundingClientRect();
    const quanto = semMovimento ? 1 : entre((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35), 0, 1);
    const acesas = Math.round(quanto * palavras.length);
    palavras.forEach((p, i) => p.classList.toggle("is-lit", i < acesas));
  });
}

/* ── Listas: a capa se anima com o cursor ou o foco no link ── */
for (const a of $$(".bl-row a")) {
  const animar = (sim: boolean) => () => $(".bl-row__cover", a)!.classList.toggle("is-live", sim);
  a.addEventListener("pointerenter", animar(true));
  a.addEventListener("pointerleave", animar(false));
  a.addEventListener("focus", animar(true));
  a.addEventListener("blur", animar(false));
}
