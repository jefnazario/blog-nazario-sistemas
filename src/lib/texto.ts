import { IDIOMAS, PADRAO, TEXTOS, type Idioma } from "../idiomas.ts";

const FUSO = "America/Sao_Paulo";
const extenso = Object.fromEntries(
  IDIOMAS.map((i) => [i, new Intl.DateTimeFormat(TEXTOS[i].lang, { dateStyle: "long", timeZone: FUSO })]),
) as Record<Idioma, Intl.DateTimeFormat>;
const iso = new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: FUSO });

export const dataPorExtenso = (d: Date, idioma: Idioma = PADRAO) => extenso[idioma].format(d);
export const diaIso = (d: Date) => iso.format(d);

/** Minutos de leitura, a 200 palavras por minuto. */
export const minutosDeLeitura = (md: string) => Math.max(1, Math.round(md.split(/\s+/).length / 200));

/** "Gestão de Pessoas" vira "gestao-de-pessoas". */
export const paraSlug = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const escaparXml = (texto: string) =>
  texto.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

/** JSON seguro dentro de <script>: impede que um título feche a tag. */
export const jsonParaScript = (dados: unknown) => JSON.stringify(dados).replace(/</g, "\\u003c");
