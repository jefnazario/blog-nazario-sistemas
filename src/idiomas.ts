/** Idiomas do blog: endereços e textos fixos. O primeiro é o padrão e fica na raiz do site. */
export const IDIOMAS = ["pt", "en", "es"] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const PADRAO: Idioma = "pt";

const montar = (raiz: string, [pagina, autor, sobre, busca, privacidade]: [string, string, string, string, string]) => ({
  inicio: raiz || "/",
  pagina: (n: number) => (n === 1 ? raiz || "/" : `${raiz}/${pagina}/${n}`),
  post: (slug: string) => `${raiz}/blog/${slug}`,
  tag: (slug: string) => `${raiz}/tag/${slug}`,
  autor: (slug: string) => `${raiz}/${autor}/${slug}`,
  sobre: `${raiz}/${sobre}`,
  busca: `${raiz}/${busca}`,
  privacidade: `${raiz}/${privacidade}`,
  indice: `${raiz}/busca.json`,
  rss: `${raiz}/rss.xml`,
});
/** Única fonte dos endereços: as páginas são geradas a partir daqui. */
export const CAMINHOS = {
  pt: montar("", ["pagina", "autor", "sobre", "busca", "privacidade"]),
  en: montar("/en", ["page", "author", "about", "search", "privacy"]),
  es: montar("/es", ["pagina", "autor", "sobre", "buscar", "privacidad"]),
} satisfies Record<Idioma, unknown>;

/** Leva o leitor à versão do site da empresa no idioma dele. Outros endereços ficam como estão. */
export function linkDaEmpresa(href: string, idioma: Idioma): string {
  if (idioma === PADRAO || !/^https:\/\/(www\.)?jnazario\.com([/?#]|$)/i.test(href)) return href;
  const url = new URL(href);
  if (!url.searchParams.has("lang")) url.searchParams.set("lang", idioma);
  return url.href;
}

interface Textos {
  /** Valor de `lang`, de hreflang e das datas. */
  lang: string;
  og: string;
  nome: string;
  frase: [string, string]; // a segunda parte aparece em verde na página inicial
  pular: string;
  navegacao: string;
  idioma: string;
  menu: { textos: string; sobre: string; busca: string };
  rodape: { frase: string; privacidade: string; empresa: string; site: string; contato: string; assinatura: [string, string]; direitos: string };
  assuntos: string;
  assuntosDoTexto: string;
  leitura: (minutos: number) => string;
  continue: string;
  vazio: string;
  quantos: (n: number) => string;
  sobreTag: (tag: string, site: string) => string;
  doAutor: (autor: string, site: string) => string;
  paginacao: { rotulo: string; titulo: (n: number) => string; posicao: (n: number, total: number) => string; anterior: string; proxima: string };
  busca: { titulo: string; descricao: string; pergunta: string; semScript: string; nenhum: string; um: string; varios: string; erro: string };
  naoEncontrada: { titulo: string; antes: string; busca: string; meio: string; textos: string };
  tabela: string;
  codigo: string;
}

export const TEXTOS: Record<Idioma, Textos> = {
  pt: {
    lang: "pt-BR",
    og: "pt_BR",
    nome: "Português",
    frase: ["Textos sobre software e tecnologia", "para quem cuida de um negócio."],
    pular: "Ir para o conteúdo",
    navegacao: "Principal",
    idioma: "Idioma",
    menu: { textos: "Textos", sobre: "Sobre", busca: "Buscar" },
    rodape: {
      frase: "Soluções digitais que transformam o seu negócio.",
      privacidade: "Privacidade",
      empresa: "Empresa",
      site: "Site da empresa",
      contato: "Contato",
      assinatura: ["Tecnologia é ferramenta.", "Pessoas são a solução."],
      direitos: "Todos os direitos reservados.",
    },
    assuntos: "Assuntos",
    assuntosDoTexto: "Assuntos deste texto",
    leitura: (m) => `${m} min de leitura`,
    continue: "Continue lendo",
    vazio: "O primeiro texto está a caminho.",
    quantos: (n) => (n === 1 ? "1 texto" : `${n} textos`),
    sobreTag: (tag, site) => `Textos sobre ${tag} no blog da ${site}.`,
    doAutor: (autor, site) => `Textos de ${autor} no blog da ${site}.`,
    paginacao: {
      rotulo: "Páginas",
      titulo: (n) => `Textos, página ${n}`,
      posicao: (n, total) => `Página ${n} de ${total}`,
      anterior: "Mais recentes",
      proxima: "Mais antigos",
    },
    busca: {
      titulo: "Buscar",
      descricao: "Encontre um texto do blog pelo título, resumo ou assunto.",
      pergunta: "O que você procura?",
      semScript: "A busca precisa de JavaScript. Você também pode escolher um assunto.",
      nenhum: "Nenhum texto com “{q}”. Tente uma palavra mais curta ou escolha um assunto.",
      um: "1 texto encontrado",
      varios: "{n} textos encontrados",
      erro: "Não foi possível carregar a busca. Confira a conexão e tente de novo.",
    },
    naoEncontrada: {
      titulo: "Página não encontrada",
      antes: "O endereço pode ter mudado. Tente a",
      busca: "busca",
      meio: "ou volte aos",
      textos: "textos",
    },
    tabela: "Tabela",
    codigo: "Código",
  },
  en: {
    lang: "en",
    og: "en_US",
    nome: "English",
    frase: ["Articles about software and technology", "for people who run a business."],
    pular: "Skip to content",
    navegacao: "Main",
    idioma: "Language",
    menu: { textos: "Articles", sobre: "About", busca: "Search" },
    rodape: {
      frase: "Digital solutions that transform your business.",
      privacidade: "Privacy",
      empresa: "Company",
      site: "Company website",
      contato: "Contact",
      assinatura: ["Technology is a tool.", "People are the solution."],
      direitos: "All rights reserved.",
    },
    assuntos: "Topics",
    assuntosDoTexto: "Topics in this article",
    leitura: (m) => `${m} min read`,
    continue: "Keep reading",
    vazio: "The first article is on its way.",
    quantos: (n) => (n === 1 ? "1 article" : `${n} articles`),
    sobreTag: (tag, site) => `Articles about ${tag} on the ${site} blog.`,
    doAutor: (autor, site) => `Articles by ${autor} on the ${site} blog.`,
    paginacao: {
      rotulo: "Pages",
      titulo: (n) => `Articles, page ${n}`,
      posicao: (n, total) => `Page ${n} of ${total}`,
      anterior: "Newer",
      proxima: "Older",
    },
    busca: {
      titulo: "Search",
      descricao: "Find an article on the blog by title, summary or topic.",
      pergunta: "What are you looking for?",
      semScript: "Search needs JavaScript. You can also pick a topic.",
      nenhum: "No articles with “{q}”. Try a shorter word or pick a topic.",
      um: "1 article found",
      varios: "{n} articles found",
      erro: "Search could not be loaded. Check your connection and try again.",
    },
    naoEncontrada: {
      titulo: "Page not found",
      antes: "The address may have changed. Try the",
      busca: "search",
      meio: "or go back to the",
      textos: "articles",
    },
    tabela: "Table",
    codigo: "Code",
  },
  es: {
    lang: "es",
    og: "es_ES",
    nome: "Español",
    frase: ["Artículos sobre software y tecnología", "para quienes llevan un negocio."],
    pular: "Ir al contenido",
    navegacao: "Principal",
    idioma: "Idioma",
    menu: { textos: "Artículos", sobre: "Sobre", busca: "Buscar" },
    rodape: {
      frase: "Soluciones digitales que transforman tu negocio.",
      privacidade: "Privacidad",
      empresa: "Empresa",
      site: "Sitio de la empresa",
      contato: "Contacto",
      assinatura: ["La tecnología es una herramienta.", "Las personas son la solución."],
      direitos: "Todos los derechos reservados.",
    },
    assuntos: "Temas",
    assuntosDoTexto: "Temas de este artículo",
    leitura: (m) => `${m} min de lectura`,
    continue: "Sigue leyendo",
    vazio: "El primer artículo está en camino.",
    quantos: (n) => (n === 1 ? "1 artículo" : `${n} artículos`),
    sobreTag: (tag, site) => `Artículos sobre ${tag} en el blog de ${site}.`,
    doAutor: (autor, site) => `Artículos de ${autor} en el blog de ${site}.`,
    paginacao: {
      rotulo: "Páginas",
      titulo: (n) => `Artículos, página ${n}`,
      posicao: (n, total) => `Página ${n} de ${total}`,
      anterior: "Más recientes",
      proxima: "Más antiguos",
    },
    busca: {
      titulo: "Buscar",
      descricao: "Encuentra un artículo del blog por título, resumen o tema.",
      pergunta: "¿Qué buscas?",
      semScript: "La búsqueda necesita JavaScript. También puedes elegir un tema.",
      nenhum: "Ningún artículo con “{q}”. Prueba una palabra más corta o elige un tema.",
      um: "1 artículo encontrado",
      varios: "{n} artículos encontrados",
      erro: "No se pudo cargar la búsqueda. Revisa la conexión e inténtalo de nuevo.",
    },
    naoEncontrada: {
      titulo: "Página no encontrada",
      antes: "La dirección puede haber cambiado. Prueba la",
      busca: "búsqueda",
      meio: "o vuelve a los",
      textos: "artículos",
    },
    tabela: "Tabla",
    codigo: "Código",
  },
};
