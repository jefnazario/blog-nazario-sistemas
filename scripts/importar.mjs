// Cria posts a partir de arquivos Markdown. Os formatos aceitos estão no README.
// Uso: npm run importar [pasta] [conferir] [atualizar] [datas]
//   conferir   só mostra o que faria
//   atualizar  também troca o texto dos posts que já existem
//   datas      publica ou agenda pela data da primeira linha da ficha; sem isto, os novos entram como rascunho
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Ignorado, importarPost, lerPost } from "../src/lib/importacao.ts";
import { conectarAdmin } from "./conexao-admin.mjs";

const args = process.argv.slice(2);
const simular = args.includes("conferir");
const atualizar = args.includes("atualizar");
const agora = args.includes("datas") ? new Date() : undefined;
const pasta = resolve(args.find((a) => !["conferir", "atualizar", "datas"].includes(a)) ?? "posts");

const nomes = await readdir(pasta).catch(() => {
  console.error(`A pasta ${pasta} não existe.`);
  process.exit(1);
});
const arquivos = nomes.filter((n) => /\.md$/i.test(n)).sort();
if (!arquivos.length) {
  console.log(`Nenhum arquivo .md em ${pasta}.`);
  process.exit(0);
}

const ROTULO = { novo: "novo", igual: "sem mudança", diferente: "já existe", atualizado: "atualizado" };
const total = { novo: 0, igual: 0, diferente: 0, atualizado: 0, ignorado: 0, erro: 0 };
const vistos = new Map();
let publicou = false;
const db = await conectarAdmin();
try {
  for (const arquivo of arquivos) {
    try {
      const bytes = await readFile(join(pasta, arquivo));
      let texto;
      try { texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { throw new Error("salve o arquivo em UTF-8"); }
      const { post, avisos } = lerPost(arquivo, texto, agora);
      if (vistos.has(post.slug)) throw new Error(`slug ${post.slug} repetido; já usado por ${vistos.get(post.slug)}`);
      vistos.set(post.slug, arquivo);
      const { situacao, status } = await importarPost(db, post, { atualizar, simular });
      total[situacao]++;
      publicou ||= status === "publicado" && (situacao === "novo" || situacao === "atualizado");
      console.log(`${ROTULO[situacao].padEnd(12)} ${arquivo} -> /blog/${post.slug} (${status}${status === "agendado" && post.agendado_para ? ` para ${new Date(post.agendado_para).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}` : ""})`);
      for (const aviso of avisos) console.log(`${"".padEnd(12)} aviso: ${aviso}`);
    } catch (erro) {
      const ignorado = erro instanceof Ignorado;
      total[ignorado ? "ignorado" : "erro"]++;
      console.log(`${(ignorado ? "ignorado" : "ERRO").padEnd(12)} ${arquivo}: ${erro.message}`);
    }
  }
} finally {
  await db.end();
}
console.log(`\n${total.novo} novo(s), ${total.atualizado} atualizado(s), ${total.igual} sem mudança, ${total.ignorado} ignorado(s), ${total.erro} com erro.`);
if (total.diferente) console.log(`${total.diferente} já existe(m) com conteúdo diferente e não foram alterados. Para trocar pelo do arquivo: npm run importar atualizar`);
if (simular) console.log("Foi só uma conferência: nada foi gravado.");
else if (publicou) console.log("Para os posts aparecerem no site: npm run publicar");
process.exitCode = total.erro ? 1 : 0;
