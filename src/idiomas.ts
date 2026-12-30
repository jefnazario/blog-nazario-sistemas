/** Idiomas do blog: endereços e textos fixos. O primeiro é o padrão e fica na raiz do site. */
export const IDIOMAS = ["pt", "en", "es"] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const PADRAO: Idioma = "pt";

const montar = (raiz: string, [autor, sobre, busca, privacidade]: [string, string, string, string]) => ({
  inicio: raiz || "/",
  post: (slug: string) => `${raiz}/${slug}`,
  tag: (slug: string) => `${raiz}/tag/${slug}`,
  autor: (slug: string) => `${raiz}/${autor}/${slug}`,
  sobre: `${raiz}/${sobre}`, // endereço antigo: astro.config.mjs leva à página inicial, que reúne tudo
  busca: `${raiz}/${busca}`, // idem
  privacidade: `${raiz}/${privacidade}`,
  indice: `${raiz}/busca.json`,
  rss: `${raiz}/rss.xml`,
});
/** Única fonte dos endereços: as páginas são geradas a partir daqui. */
export const CAMINHOS = {
  pt: montar("", ["autor", "sobre", "busca", "privacidade"]),
  en: montar("/en", ["author", "about", "search", "privacy"]),
  es: montar("/es", ["autor", "sobre", "buscar", "privacidad"]),
} satisfies Record<Idioma, unknown>;

/** Os posts ficam direto na raiz do idioma: nenhum pode usar o endereço de outra página. */
export const RESERVADOS = new Set(
  ["admin", "blog", "index", "404", ...Object.values(CAMINHOS).flatMap((c) => [c.inicio, c.tag(""), c.autor(""), c.sobre, c.busca, c.privacidade])].flatMap((c) => c.split("/")),
);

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
  apoio: string;
  pular: string;
  marca: string;
  navegacao: string;
  idioma: string;
  tema: string;
  abrirMenu: string;
  fecharMenu: string;
  menu: { inicio: string; sobre: string; servicos: string; projetos: string; contato: string };
  /** Na ordem de SERVICOS, em site.ts. */
  servicos: { todos: string; conversa: string; itens: { titulo: string; resumo: string; etiquetas: string }[] };
  rodape: { descricao: string; paginas: string; contato: string; desde: string; assinatura: [string, string]; direitos: string; privacidade: string; topo: string };
  contato: { chamada: string; titulo: string; whatsapp: string; email: string; mensagem: string };
  assuntos: string;
  tudo: string;
  recentes: string;
  ler: string;
  anterior: string;
  proximo: string;
  todos: string;
  vazio: string;
  sobre: { chamada: string; texto: [string, string]; rss: string };
  publicado: string;
  tempo: string;
  leitura: (minutos: number) => string;
  fundador: string;
  nesteTexto: string;
  nestaPagina: string;
  compartilhar: string;
  copiar: string;
  copiado: string;
  continue: string;
  autoavaliacao: { titulo: string; inicio: string; poucos: string; muitos: string };
  quantos: (n: number) => string;
  sobreTag: (tag: string, site: string) => string;
  doAutor: (autor: string, site: string) => string;
  busca: { pergunta: string; resultados: string; nenhum: string; um: string; varios: string; erro: string; semScript: string };
  naoEncontrada: { titulo: string; antes: string; inicio: string };
  tabela: string;
  codigo: string;
}

/** Os textos do topo, do rodapé e do convite para conversar são os de www.jnazario.com. */
export const TEXTOS: Record<Idioma, Textos> = {
  pt: {
    lang: "pt-BR",
    og: "pt_BR",
    nome: "Português",
    frase: ["Textos sobre software e tecnologia", "para quem cuida de um negócio."],
    apoio: "Você não precisa ter formação técnica. Quando um termo da área for necessário, ele vem explicado.",
    pular: "Pular para o conteúdo",
    marca: "Nazario Sistemas, início",
    navegacao: "Navegação principal",
    idioma: "Idioma",
    tema: "Alternar tema claro/escuro",
    abrirMenu: "Abrir menu",
    fecharMenu: "Fechar menu",
    menu: { inicio: "Início", sobre: "Sobre nós", servicos: "Serviços", projetos: "Projetos", contato: "Contato" },
    servicos: {
      todos: "Todos os serviços",
      conversa: "Não sabe qual escolher? Fale com a gente",
      itens: [
        { titulo: "Sistemas sob medida", resumo: "Gestão e automação do jeito do seu negócio", etiquetas: "Gestão · Automação · Integrações" },
        { titulo: "Plataformas online", resumo: "Portais, comunidades e áreas de membros", etiquetas: "Portais · Membros · Pagamentos" },
        { titulo: "Apps mobile", resumo: "Aplicativos para iOS e Android", etiquetas: "iOS · Android · Notificações" },
        { titulo: "Websites", resumo: "Sites institucionais e landing pages", etiquetas: "Institucional · Landing pages · SEO" },
      ],
    },
    rodape: {
      descricao: "Soluções digitais que transformam o seu negócio. Desenvolvemos sistemas sob medida, aplicativos e websites para empresas que querem crescer com tecnologia.",
      paginas: "Páginas",
      contato: "Contato",
      desde: "Desde 2013 · Nazario Sistemas",
      assinatura: ["Tecnologia é ferramenta.", "Pessoas são a solução."],
      direitos: "Todos os direitos reservados.",
      privacidade: "Privacidade do blog",
      topo: "Voltar ao topo",
    },
    contato: {
      chamada: "Vamos conversar",
      titulo: "Tem um processo que precisa virar sistema?",
      whatsapp: "Falar no WhatsApp",
      email: "Enviar e-mail",
      mensagem: "Olá, vim pelo site da empresa e gostaria de falar com a equipe!",
    },
    assuntos: "Assuntos",
    tudo: "Tudo",
    recentes: "Textos mais recentes",
    ler: "Ler artigo",
    anterior: "Texto anterior",
    proximo: "Próximo texto",
    todos: "Todos os textos",
    vazio: "O primeiro texto está a caminho.",
    sobre: { chamada: "Sobre o blog", texto: ["Aqui escrevemos sobre software e tecnologia do ponto de vista de quem precisa", "fazer um negócio funcionar."], rss: "Assinar o RSS" },
    publicado: "Publicado em",
    tempo: "Tempo de leitura",
    leitura: (m) => `${m} min de leitura`,
    fundador: "Fundador",
    nesteTexto: "Neste artigo",
    nestaPagina: "Nesta página",
    compartilhar: "Compartilhar",
    copiar: "Copiar link",
    copiado: "Link copiado",
    continue: "Continue lendo",
    autoavaliacao: {
      titulo: "Quais destes acontecem na sua empresa?",
      inicio: "Marque os que você reconhece.",
      poucos: "Vale ficar de olho. Continue lendo para entender cada um.",
      muitos: "Com três ou mais, provavelmente já está na hora de rever os processos.",
    },
    quantos: (n) => (n === 1 ? "1 texto" : `${n} textos`),
    sobreTag: (tag, site) => `Textos sobre ${tag} no blog da ${site}.`,
    doAutor: (autor, site) => `Textos de ${autor} no blog da ${site}.`,
    busca: {
      pergunta: "O que você procura?",
      resultados: "Resultado da busca",
      nenhum: "Nenhum texto encontrado. Tente uma palavra mais curta.",
      um: "1 texto encontrado",
      varios: "{n} textos encontrados",
      erro: "Não foi possível carregar a busca. Confira a conexão e tente de novo.",
      semScript: "A busca precisa de JavaScript. Você também pode escolher um texto abaixo.",
    },
    naoEncontrada: { titulo: "Página não encontrada", antes: "O endereço pode ter mudado. Volte para a", inicio: "página inicial do blog" },
    tabela: "Tabela",
    codigo: "Código",
  },
  en: {
    lang: "en",
    og: "en_US",
    nome: "English",
    frase: ["Articles about software and technology", "for people who run a business."],
    apoio: "You don’t need a technical background. When a term from the field is needed, it comes explained.",
    pular: "Skip to content",
    marca: "Nazario Sistemas, home",
    navegacao: "Main navigation",
    idioma: "Language",
    tema: "Toggle light/dark theme",
    abrirMenu: "Open menu",
    fecharMenu: "Close menu",
    menu: { inicio: "Home", sobre: "About us", servicos: "Services", projetos: "Projects", contato: "Contact" },
    servicos: {
      todos: "All services",
      conversa: "Not sure which fits? Talk to us",
      itens: [
        { titulo: "Custom systems", resumo: "Management and automation shaped to your business", etiquetas: "Management · Automation · Integrations" },
        { titulo: "Online platforms", resumo: "Portals, communities and member areas", etiquetas: "Portals · Members · Payments" },
        { titulo: "Mobile apps", resumo: "Apps for iOS and Android", etiquetas: "iOS · Android · Notifications" },
        { titulo: "Websites", resumo: "Corporate websites and landing pages", etiquetas: "Corporate · Landing pages · SEO" },
      ],
    },
    rodape: {
      descricao: "Digital solutions that transform your business. We build custom systems, apps and websites for companies that want to grow with technology.",
      paginas: "Pages",
      contato: "Contact",
      desde: "Since 2013 · Nazario Sistemas",
      assinatura: ["Technology is a tool.", "People are the solution."],
      direitos: "All rights reserved.",
      privacidade: "Blog privacy",
      topo: "Back to top",
    },
    contato: {
      chamada: "Let’s talk",
      titulo: "Have a process that needs to become a system?",
      whatsapp: "Chat on WhatsApp",
      email: "Send an email",
      mensagem: "Hi, I found you through your website and I'd like to talk to the team!",
    },
    assuntos: "Topics",
    tudo: "All",
    recentes: "Newest articles",
    ler: "Read article",
    anterior: "Previous article",
    proximo: "Next article",
    todos: "All articles",
    vazio: "The first article is on its way.",
    sobre: { chamada: "About the blog", texto: ["Here we write about software and technology from the point of view of people who need to", "make a business work."], rss: "Subscribe to the RSS" },
    publicado: "Published on",
    tempo: "Reading time",
    leitura: (m) => `${m} min read`,
    fundador: "Founder",
    nesteTexto: "In this article",
    nestaPagina: "On this page",
    compartilhar: "Share",
    copiar: "Copy link",
    copiado: "Link copied",
    continue: "Keep reading",
    autoavaliacao: {
      titulo: "Which of these happen in your company?",
      inicio: "Mark the ones you recognize.",
      poucos: "Worth keeping an eye on. Read on to understand each one.",
      muitos: "With three or more, it is probably time to review your processes.",
    },
    quantos: (n) => (n === 1 ? "1 article" : `${n} articles`),
    sobreTag: (tag, site) => `Articles about ${tag} on the ${site} blog.`,
    doAutor: (autor, site) => `Articles by ${autor} on the ${site} blog.`,
    busca: {
      pergunta: "What are you looking for?",
      resultados: "Search results",
      nenhum: "No articles found. Try a shorter word.",
      um: "1 article found",
      varios: "{n} articles found",
      erro: "Search could not be loaded. Check your connection and try again.",
      semScript: "Search needs JavaScript. You can also pick an article below.",
    },
    naoEncontrada: { titulo: "Page not found", antes: "The address may have changed. Go back to the", inicio: "blog home page" },
    tabela: "Table",
    codigo: "Code",
  },
  es: {
    lang: "es",
    og: "es_ES",
    nome: "Español",
    frase: ["Artículos sobre software y tecnología", "para quienes llevan un negocio."],
    apoio: "No necesitas formación técnica. Cuando un término del área es necesario, viene explicado.",
    pular: "Saltar al contenido",
    marca: "Nazario Sistemas, inicio",
    navegacao: "Navegación principal",
    idioma: "Idioma",
    tema: "Cambiar tema claro/oscuro",
    abrirMenu: "Abrir menú",
    fecharMenu: "Cerrar menú",
    menu: { inicio: "Inicio", sobre: "Nosotros", servicos: "Servicios", projetos: "Proyectos", contato: "Contacto" },
    servicos: {
      todos: "Todos los servicios",
      conversa: "¿No sabes cuál elegir? Habla con nosotros",
      itens: [
        { titulo: "Sistemas a medida", resumo: "Gestión y automatización a la manera de tu negocio", etiquetas: "Gestión · Automatización · Integraciones" },
        { titulo: "Plataformas online", resumo: "Portales, comunidades y áreas de miembros", etiquetas: "Portales · Miembros · Pagos" },
        { titulo: "Apps móviles", resumo: "Aplicaciones para iOS y Android", etiquetas: "iOS · Android · Notificaciones" },
        { titulo: "Sitios web", resumo: "Sitios corporativos y landing pages", etiquetas: "Corporativo · Landing pages · SEO" },
      ],
    },
    rodape: {
      descricao: "Soluciones digitales que transforman tu negocio. Desarrollamos sistemas a medida, aplicaciones y sitios web para empresas que quieren crecer con tecnología.",
      paginas: "Páginas",
      contato: "Contacto",
      desde: "Desde 2013 · Nazario Sistemas",
      assinatura: ["La tecnología es una herramienta.", "Las personas son la solución."],
      direitos: "Todos los derechos reservados.",
      privacidade: "Privacidad del blog",
      topo: "Volver arriba",
    },
    contato: {
      chamada: "Hablemos",
      titulo: "¿Tienes un proceso que necesita convertirse en sistema?",
      whatsapp: "Hablar por WhatsApp",
      email: "Enviar correo",
      mensagem: "¡Hola! Los encontré por el sitio web y me gustaría hablar con el equipo.",
    },
    assuntos: "Temas",
    tudo: "Todo",
    recentes: "Artículos más recientes",
    ler: "Leer artículo",
    anterior: "Artículo anterior",
    proximo: "Artículo siguiente",
    todos: "Todos los artículos",
    vazio: "El primer artículo está en camino.",
    sobre: { chamada: "Sobre el blog", texto: ["Aquí escribimos sobre software y tecnología desde el punto de vista de quien necesita", "hacer funcionar un negocio."], rss: "Suscribirse al RSS" },
    publicado: "Publicado el",
    tempo: "Tiempo de lectura",
    leitura: (m) => `${m} min de lectura`,
    fundador: "Fundador",
    nesteTexto: "En este artículo",
    nestaPagina: "En esta página",
    compartilhar: "Compartir",
    copiar: "Copiar enlace",
    copiado: "Enlace copiado",
    continue: "Sigue leyendo",
    autoavaliacao: {
      titulo: "¿Cuáles de estos ocurren en tu empresa?",
      inicio: "Marca los que reconoces.",
      poucos: "Vale la pena estar atento. Sigue leyendo para entender cada uno.",
      muitos: "Con tres o más, probablemente ya es hora de revisar los procesos.",
    },
    quantos: (n) => (n === 1 ? "1 artículo" : `${n} artículos`),
    sobreTag: (tag, site) => `Artículos sobre ${tag} en el blog de ${site}.`,
    doAutor: (autor, site) => `Artículos de ${autor} en el blog de ${site}.`,
    busca: {
      pergunta: "¿Qué buscas?",
      resultados: "Resultado de la búsqueda",
      nenhum: "Ningún artículo encontrado. Prueba una palabra más corta.",
      um: "1 artículo encontrado",
      varios: "{n} artículos encontrados",
      erro: "No se pudo cargar la búsqueda. Revisa la conexión e inténtalo de nuevo.",
      semScript: "La búsqueda necesita JavaScript. También puedes elegir un artículo abajo.",
    },
    naoEncontrada: { titulo: "Página no encontrada", antes: "La dirección puede haber cambiado. Vuelve a la", inicio: "página de inicio del blog" },
    tabela: "Tabla",
    codigo: "Código",
  },
};
