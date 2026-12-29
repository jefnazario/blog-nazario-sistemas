// Temporário, da etapa 2: cria ou apaga os posts usados para medir o painel.
// Uso: npm run medicao:criar ou npm run medicao:limpar
import { conectarAdmin } from "./conexao-admin.mjs";

const acao = process.argv[2];
if (acao !== "criar" && acao !== "limpar") {
  console.error("Uso: npm run medicao:criar ou npm run medicao:limpar");
  process.exit(1);
}
const db = await conectarAdmin();
try {
  if (acao === "criar") {
    const { rows } = await db.query("SELECT id FROM usuarios WHERE papel = 'admin' AND ativo ORDER BY id LIMIT 1");
    if (!rows.length) throw new Error("Cadastre antes um admin: npm run usuario");
    const paragrafo = "Texto de **medição** com [link](https://example.com), acentuação e tamanho de um artigo longo.\n\n";
    const { rowCount } = await db.query(
      `INSERT INTO posts (slug, titulo, resumo, conteudo_md, autor_id)
       SELECT 'medicao-' || lpad(n::text, 2, '0'), 'Medição ' || n, 'Rascunho temporário.', repeat($1, 200), $2
         FROM generate_series(1, 60) n
       ON CONFLICT (slug) DO NOTHING`,
      [paragrafo, rows[0].id],
    );
    console.log(`${rowCount} rascunhos de medição criados.`);
  } else {
    const { rowCount } = await db.query("DELETE FROM posts WHERE slug LIKE 'medicao-%' AND status = 'rascunho'");
    console.log(`${rowCount} rascunhos de medição apagados, com as revisões.`);
  }
} finally {
  await db.end();
}
