import type pg from "pg";
import { parse } from "yaml";
import { z } from "zod";
import { IDIOMAS, PADRAO, RESERVADOS, TEXTOS, type Idioma } from "../idiomas.ts";
import { SITE } from "../site.ts";
import { paraSlug } from "./texto.ts";

const texto = (max: number) => z.string("deve ser um texto; coloque entre aspas").trim().max(max, `passa de ${max} caracteres`);
const Post = z.object({
  titulo: texto(200).min(1, "está vazio"),
  slug: texto(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use só letras minúsculas sem acento, números e hífens")
    .refine((s) => !RESERVADOS.has(s), "é o endereço de outra página do blog; escolha outro"),
  resumo: texto(500).default(""),
  tags: z
    .preprocess((v) => (typeof v === "string" ? v.split(",") : v), z.array(texto(50).refine(paraSlug, "tem uma tag sem letras nem números"), "deve ser uma lista"))
    .default([]),
  idioma: z.enum(IDIOMAS, `deve ser ${IDIOMAS.join(", ")}`).default(PADRAO),
  traducao: texto(100).min(1).optional(),
  autor: texto(200).optional(),
  status: z.enum(["rascunho", "publicado", "agendado"], "deve ser rascunho, publicado ou agendado").optional(),
  agendado_para: z.iso.datetime({ offset: true, error: "use o formato 2027-01-10T09:00:00-03:00" }).optional(),
  seo_titulo: texto(200).optional(),
  seo_descricao: texto(500).optional(),
  conteudo_md: z.string().min(1, "o arquivo não tem texto").max(500_000, "passa de 500 mil caracteres"),
}).refine((p) => p.status !== "agendado" || p.agendado_para, { path: ["agendado_para"], error: "é obrigatório quando o status é agendado" });
export type PostImportado = z.infer<typeof Post>;

// Rótulos da ficha que abre os arquivos da ferramenta de textos: **Título:** …
const ROTULOS: Record<string, string> = {
  "título": "titulo", title: "titulo", "slug sugerido": "slug", "suggested slug": "slug", "meta description": "resumo",
  tags: "tags", status: "status", "agendado para": "agendado_para",
};
const idiomaDaFicha = (ficha: string): Idioma =>
  /english version|^\*\*title:\*\*/im.test(ficha) ? "en" : /versión en español/i.test(ficha) ? "es" : "pt";

/** Separa a ficha do texto e descarta as versões para redes sociais. Devolve undefined se o arquivo não tem ficha. */
function separarFicha(tudo: string, agora?: Date): { campos: Record<string, unknown>; corpo: string } | undefined {
  const partes = /^([\s\S]*?)\n---[ \t]*\n([\s\S]*)$/.exec(tudo);
  if (!partes || !/^\*\*(título|title):\*\* /im.test(partes[1]!)) return undefined;
  const [, ficha, resto] = partes as unknown as [string, string, string];
  const campos: Record<string, unknown> = { idioma: idiomaDaFicha(ficha) };
  // "# Post 002." é igual nas três versões e une as traduções.
  const numero = /^#[^\n]*?\bpost +(\d+)\b/i.exec(ficha);
  if (numero) campos.traducao = numero[1];
  for (const [, rotulo, valor] of ficha.matchAll(/^\*\*([^*\n]+):\*\*[ \t]*(.+)$/gm)) {
    const campo = ROTULOS[rotulo!.toLowerCase()];
    if (campo) campos[campo] = valor!.trim();
  }
  if (agora && campos.status === undefined) {
    const data = /^#[^\n]*?\b(\d{2})\/(\d{2})\/(\d{4})\b/.exec(ficha);
    if (!data) throw new Error("a primeira linha não tem a data no formato dd/mm/aaaa");
    const quando = `${data[3]}-${data[2]}-${data[1]}T09:00:00-03:00`;
    if (Number.isNaN(Date.parse(quando))) throw new Error(`data inválida na primeira linha: ${data[1]}/${data[2]}/${data[3]}`);
    Object.assign(campos, new Date(quando) > agora ? { status: "agendado", agendado_para: quando } : { status: "publicado" });
  }
  return { campos, corpo: resto.replace(/(^|\n)---[ \t]*\n+#+ [^\n]*(linkedin|instagram)[\s\S]*$/i, "") };
}

function separar(bruto: string, agora?: Date): { campos: Record<string, unknown>; corpo: string } {
  const tudo = bruto.replace(/^\uFEFF/, "").replaceAll("\r\n", "\n");
  if (!/^---[ \t]*\n/.test(tudo)) return separarFicha(tudo, agora) ?? { campos: {}, corpo: tudo };
  const partes = /^---[ \t]*\n([\s\S]*?\n)?---[ \t]*(?:\n|$)/.exec(tudo);
  if (!partes) throw new Error("o cabeçalho não foi fechado com uma linha ---");
  let campos: unknown;
  try {
    campos = parse(partes[1] ?? "") ?? {};
  } catch (erro) {
    const linha = (erro as { linePos?: { line: number }[] }).linePos?.[0]?.line;
    throw new Error(`cabeçalho inválido${linha ? ` na linha ${linha + 1}` : ""}; textos com dois-pontos precisam de aspas`);
  }
  if (typeof campos !== "object" || Array.isArray(campos)) throw new Error("o cabeçalho deve ter linhas no formato campo: valor");
  // Campo deixado em branco vale como ausente.
  return { campos: Object.fromEntries(Object.entries(campos!).filter(([, v]) => v !== null && v !== "")), corpo: tudo.slice(partes[0].length) };
}

/**
 * Lê um arquivo Markdown com cabeçalho. Lança um erro que diz o que corrigir.
 * Com `agora`, a data da primeira linha da ficha decide o status: publica as que já chegaram e agenda as futuras para 9h.
 */
export function lerPost(arquivo: string, bruto: string, agora?: Date): { post: PostImportado; avisos: string[] } {
  const { campos, corpo } = separar(bruto, agora);
  let conteudo_md = corpo.trim();
  // O título já aparece no topo da página; repetido no texto, sairia duas vezes.
  const h1 = /^# +(.+?)(?: +#+)?[ \t]*(?:\n|$)/.exec(conteudo_md);
  if (h1 && (campos.titulo === undefined || campos.titulo === h1[1])) {
    campos.titulo = h1[1];
    conteudo_md = conteudo_md.slice(h1[0].length).trim();
  }
  if (campos.titulo === undefined) throw new Error("titulo: falta no cabeçalho, e o texto não começa com # Título");

  const lido = Post.safeParse({ slug: paraSlug(arquivo.replace(/\.md$/i, "")), ...campos, conteudo_md });
  if (!lido.success) throw new Error(lido.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join("; "));

  const avisos: string[] = [];
  const desconhecidos = Object.keys(campos).filter((c) => !(c in Post.shape));
  if (desconhecidos.length) avisos.push(`campos ignorados: ${desconhecidos.join(", ")}`);
  if (!lido.data.resumo) avisos.push("sem resumo; ele aparece nas listas e no Google");
  const semCodigo = conteudo_md.replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, "").replace(/`[^`\n]*`/g, "");
  const imagens = [...semCodigo.matchAll(/!\[[^\]]*\]\(\s*<?([^)>\s]+)/g)].filter(([, url]) => !url!.startsWith(`${SITE.midia}/`));
  if (imagens.length) avisos.push(`${imagens.length} imagem(ns) não vão aparecer: o blog só mostra as de ${SITE.midia}`);
  if (/<\/?[a-z][a-z0-9-]*(\s[^<>]*)?\/?>/i.test(semCodigo)) avisos.push("tem HTML, que aparece como texto comum");
  return { post: lido.data, avisos };
}

export type Situacao = "novo" | "igual" | "diferente" | "atualizado";

/**
 * Grava um post, identificado pelo slug. Um post existente só muda com `atualizar`, e nunca sai do ar.
 * Com `simular`, faz tudo e desfaz.
 */
export async function importarPost(
  db: pg.Client,
  post: PostImportado,
  { atualizar = false, simular = false } = {},
): Promise<{ situacao: Situacao; status: string }> {
  await db.query("BEGIN");
  try {
    const resultado = await gravar(db, post, atualizar);
    await db.query(simular ? "ROLLBACK" : "COMMIT");
    return resultado;
  } catch (erro) {
    await db.query("ROLLBACK");
    throw erro;
  }
}

async function gravar(db: pg.Client, post: PostImportado, atualizar: boolean): Promise<{ situacao: Situacao; status: string }> {
  const tags = new Map(post.tags.map((nome) => [paraSlug(nome), nome]));
  const valores = [post.titulo, post.resumo, post.conteudo_md, post.seo_titulo ?? null, post.seo_descricao ?? null];

  const { rows: [atual] } = await db.query(
    `SELECT id, titulo, resumo, conteudo_md, seo_titulo, seo_descricao, status, agendado_para,
            idioma, traducao, ARRAY(SELECT t.slug FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = p.id) AS tags
       FROM posts p WHERE slug = $1 FOR UPDATE`,
    [post.slug],
  );
  const { rows: [autor] } = await db.query(
    `SELECT id FROM usuarios WHERE ativo AND CASE WHEN $1::text IS NULL THEN papel = 'admin' ELSE lower(email) = lower($1) OR slug = $1 END
      ORDER BY id LIMIT 1`,
    [post.autor ?? null],
  );
  if (!autor) throw new Error(post.autor ? `autor: ${post.autor} não está cadastrado` : "nenhum administrador cadastrado");

  if (atual && atual.idioma !== post.idioma) throw new Error(`slug: ${post.slug} já é de um post em ${TEXTOS[atual.idioma as Idioma].nome}`);
  if (post.traducao) {
    const { rows: [outro] } = await db.query("SELECT slug FROM posts WHERE traducao = $1 AND idioma = $2 AND slug <> $3", [
      post.traducao, post.idioma, post.slug,
    ]);
    if (outro) throw new Error(`o texto ${post.traducao} em ${TEXTOS[post.idioma].nome} já é o post ${outro.slug}; use outro número ou o mesmo slug`);
    // Só o vínculo: não muda o texto nem conta como atualização.
    if (atual) await db.query("UPDATE posts SET traducao = $2 WHERE id = $1 AND traducao IS DISTINCT FROM $2", [atual.id, post.traducao]);
  }

  const agendado: Date | null = post.status === "agendado" ? new Date(post.agendado_para!) : post.status ? null : (atual?.agendado_para ?? null);
  let id: string;
  let status: string = post.status ?? atual?.status ?? "rascunho"; // arquivo sem status não mexe no que já existe
  if (atual) {
    const noAr = atual.status === "publicado" || atual.status === "arquivado";
    if (noAr) status = atual.status;
    const igual =
      status === atual.status &&
      (noAr || (atual.agendado_para?.getTime() ?? 0) === (agendado?.getTime() ?? 0)) &&
      valores.every((v, i) => v === [atual.titulo, atual.resumo, atual.conteudo_md, atual.seo_titulo, atual.seo_descricao][i]) &&
      [...tags.keys()].sort().join() === [...atual.tags].sort().join();
    if (igual) return { situacao: "igual", status };
    if (!atualizar) return { situacao: "diferente", status: atual.status };
    id = atual.id;
    await db.query(
      `UPDATE posts SET titulo = $2, resumo = $3, conteudo_md = $4, seo_titulo = $5, seo_descricao = $6, status = $7, agendado_para = $8,
              publicado_em = CASE WHEN $7 = 'publicado' THEN COALESCE(publicado_em, now()) ELSE publicado_em END,
              versao = versao + 1, atualizado_em = now()
        WHERE id = $1`,
      [id, ...valores, status, status === "agendado" ? agendado : null],
    );
  } else {
    const { rows } = await db.query(
      `INSERT INTO posts (slug, titulo, resumo, conteudo_md, seo_titulo, seo_descricao, status, agendado_para, publicado_em, autor_id, idioma, traducao)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CASE WHEN $7 = 'publicado' THEN now() END, $9, $10, $11) RETURNING id`,
      [post.slug, ...valores, status, agendado, autor.id, post.idioma, post.traducao ?? null],
    );
    id = rows[0].id;
  }

  await db.query("INSERT INTO revisoes (post_id, titulo, conteudo_md, criada_por) VALUES ($1, $2, $3, $4)", [
    id, post.titulo, post.conteudo_md, autor.id,
  ]);
  await db.query("DELETE FROM post_tags WHERE post_id = $1", [id]);
  if (tags.size) {
    await db.query("INSERT INTO tags (slug, nome) SELECT * FROM unnest($1::text[], $2::text[]) ON CONFLICT (slug) DO NOTHING", [
      [...tags.keys()], [...tags.values()],
    ]);
    await db.query("INSERT INTO post_tags (post_id, tag_id) SELECT $1, id FROM tags WHERE slug = ANY($2)", [id, [...tags.keys()]]);
  }
  if (status === "publicado") await db.query("UPDATE publicacao SET pedido = pedido + 1");
  return { situacao: atual ? "atualizado" : "novo", status };
}
