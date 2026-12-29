const FRASE = ["Textos sobre software e tecnologia", "para quem cuida de um negócio."];

/** Identidade e endereços do site. Troque aqui o que ainda é provisório. */
export const SITE = {
  nome: "Nazario Sistemas",
  frase: FRASE, // a segunda parte aparece em verde na página inicial
  descricao: FRASE.join(" "),
  url: "https://blog.seudominio.com.br", // provisório; igual a "dominio" em cloudflare.config.ts
  midia: "https://media.seudominio.com.br", // provisório; igual ao de public/_headers
};
/** Links da empresa no rodapé, os mesmos de www.jnazario.com. */
export const EMPRESA = [
  { texto: "Site da empresa", href: "https://www.jnazario.com/" },
  { texto: "Contato", href: "https://www.jnazario.com/contact" },
  { texto: "Instagram", href: "https://www.instagram.com/nazariosistemas/" },
  { texto: "LinkedIn", href: "https://www.linkedin.com/company/nazario-sistemas/" },
];
export const POSTS_POR_PAGINA = 8;
