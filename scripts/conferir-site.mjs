// Percorre o site gerado e acusa links quebrados e regras descumpridas.
// Uso: npm run conferir, depois de npm run build.
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { CAMINHOS } from "../src/idiomas.ts";

const RAIZ = ".cloudflare/output/v1/workers/default/assets";
const arquivos = (await readdir(RAIZ, { recursive: true })).map((a) => a.replaceAll("\\", "/"));
const erros = [];
const redirecionados = new Set(
  existsSync(join(RAIZ, "_redirects"))
    ? (await readFile(join(RAIZ, "_redirects"), "utf8")).split("\n").map((l) => l.trim().split(/\s+/)[0])
    : [],
);
const existe = (caminho) => {
  const c = decodeURI(caminho.split(/[?#]/)[0]);
  const alvo = c === "/" ? "index.html" : c.slice(1);
  return arquivos.includes(alvo) || arquivos.includes(`${alvo}.html`) || redirecionados.has(c);
};

const canonicos = new Map();
const versoes = new Map(); // canônico -> endereços que a página diz serem traduções dela
const paginas = arquivos.filter((a) => a.endsWith(".html"));
for (const pagina of paginas) {
  const html = await readFile(join(RAIZ, pagina), "utf8");
  const erro = (texto) => erros.push(`${pagina}: ${texto}`);
  const semDados = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (_, json) => {
    try { JSON.parse(json); } catch { erro("JSON-LD inválido"); }
    return "";
  });

  for (const [, , destino] of semDados.matchAll(/\s(href|src)="(\/[^"/][^"]*|\/)"/g)) {
    if (!existe(destino)) erro(`link quebrado para ${destino}`);
  }
  if ((semDados.match(/<h1[\s>]/g) ?? []).length !== 1) erro("deve ter exatamente um h1");
  if (/\sstyle="|<style|\son[a-z]+="/.test(semDados)) erro("estilo ou evento embutido, bloqueado pela CSP");
  if (/<script(?![^>]*\ssrc=)/.test(semDados)) erro("script embutido, bloqueado pela CSP");
  for (const [img] of semDados.matchAll(/<img[^>]*>/g)) if (!/\salt(=|\s|>)/.test(img)) erro("imagem sem alt");
  const ids = [...semDados.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  if (new Set(ids).size !== ids.length) erro("id repetido");
  if (!/<meta name="description" content="[^"]+"/.test(semDados)) erro("sem descrição");

  const canonico = semDados.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonico && !/content="noindex"/.test(semDados)) erro("sem canônico e indexável");
  if (canonico) {
    if (canonicos.has(canonico)) erro(`canônico repetido em ${canonicos.get(canonico)}`);
    canonicos.set(canonico, pagina);
    versoes.set(canonico, new Set([...semDados.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)"/g)].map((m) => m[1])));
    if (!existe(new URL(canonico).pathname)) erro(`canônico inexistente: ${canonico}`);
  }
}

for (const [url, outras] of versoes) {
  if (outras.size && !outras.has(url)) erros.push(`${canonicos.get(url)}: o hreflang não cita a própria página`);
  for (const outra of outras) if (!versoes.get(outra)?.has(url)) erros.push(`${canonicos.get(url)}: tradução sem volta em ${outra}`);
}

const mapa = await readFile(join(RAIZ, "sitemap.xml"), "utf8");
const noMapa = [...mapa.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const url of noMapa) if (!existe(new URL(url).pathname)) erros.push(`sitemap.xml: ${url} não existe`);
for (const url of canonicos.keys()) {
  if (!noMapa.includes(url)) erros.push(`sitemap.xml: falta ${url}`);
}
for (const { indice } of Object.values(CAMINHOS)) {
  if (!existe(indice)) continue; // idioma ainda sem textos
  for (const { url } of JSON.parse(await readFile(join(RAIZ, indice), "utf8"))) if (!existe(url)) erros.push(`${indice}: ${url} não existe`);
}

const css = (await Promise.all(arquivos.filter((a) => a.endsWith(".css")).map((a) => readFile(join(RAIZ, a), "utf8")))).join("");
if (!/\.is-live [^{}]*\{[^}]*infinite/.test(css)) erros.push("css: o build apagou a animação das capas");
if (!/[;{]backdrop-filter:/.test(css)) erros.push("css: o build apagou o efeito de vidro do topo");

if (erros.length) {
  console.error(erros.join("\n"));
  process.exit(1);
}
console.log(`${paginas.length} páginas conferidas, sem problemas.`);
