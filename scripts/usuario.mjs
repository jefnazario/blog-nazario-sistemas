// Cadastra quem pode usar o painel, ou muda o papel de quem já está nele.
// Uso: npm run usuario email@exemplo.com "Nome" [admin|editor|autor]
import { conectarAdmin } from "./conexao-admin.mjs";

const [email, nome, papel = "autor"] = process.argv.slice(2);
if (!email?.includes("@") || !nome || !["admin", "editor", "autor"].includes(papel)) {
  console.error('Uso: npm run usuario email@exemplo.com "Nome" [admin|editor|autor]');
  process.exit(1);
}
const slug = nome.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const db = await conectarAdmin();
try {
  await db.query(
    `INSERT INTO usuarios (email, nome, slug, papel) VALUES ($1, $2, $3, $4)
     ON CONFLICT (lower(email)) DO UPDATE SET nome = excluded.nome, papel = excluded.papel, ativo = true`,
    [email, nome, slug, papel],
  );
  console.log(`${nome} entra no painel como ${papel}.`);
} finally {
  await db.end();
}
