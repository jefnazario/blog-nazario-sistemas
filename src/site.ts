/** Identidade e endereços do site. Os textos por idioma ficam em idiomas.ts. */
export const SITE = {
  nome: "Nazario Sistemas",
  url: "https://blog.jnazario.com", // igual a DOMINIO em cloudflare.config.ts
  midia: "https://media.jnazario.com", // igual ao de public/_headers
};
/** Endereços da empresa no topo e no rodapé, os mesmos de www.jnazario.com. */
export const EMPRESA = {
  site: "https://www.jnazario.com/",
  sobre: "https://www.jnazario.com/about",
  servicos: "https://www.jnazario.com/services",
  projetos: "https://www.jnazario.com/projects",
  contato: "https://www.jnazario.com/contact",
  email: "contato@jnazario.com",
  whatsapp: "https://wa.me/5527988841176",
  instagram: "https://www.instagram.com/nazariosistemas/",
  linkedin: "https://www.linkedin.com/company/nazario-sistemas/",
};
/** Na ordem dos textos em idiomas.ts. */
export const SERVICOS = [
  { href: "https://www.jnazario.com/services/custom-systems", icone: "cubes" },
  { href: "https://www.jnazario.com/services/online-platforms", icone: "laptop" },
  { href: "https://www.jnazario.com/services/mobile-apps", icone: "mobile-screen-button" },
  { href: "https://www.jnazario.com/services/websites", icone: "window-maximize" },
] as const;
/** Quantos textos entram no fichário da página inicial. */
export const TEXTOS_NO_FICHARIO = 8;
