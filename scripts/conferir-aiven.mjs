// Confere o .env.aiven e o banco, sem mostrar senhas. Também grava aiven-ca.pem, usado pelo Hyperdrive.
// Uso: npm run conferir:aiven
import { X509Certificate } from "node:crypto";
import { writeFile } from "node:fs/promises";
import pg from "pg";

let falhas = 0;
const certo = (texto) => console.log(`  ok     ${texto}`);
const falha = (texto) => { falhas++; console.log(`  FALTA  ${texto}`); };

const ca = process.env.AIVEN_CA ?? "";
let caValido = false;
try {
  new X509Certificate(ca);
  caValido = true;
  await writeFile("aiven-ca.pem", `${ca.trim()}\n`);
  certo("certificado do Aiven lido e gravado em aiven-ca.pem");
} catch {
  falha("AIVEN_CA: cole o CA certificate inteiro, entre aspas, da linha BEGIN à linha END");
}

function lerUrl(variavel, usuario) {
  let url;
  try { url = new URL(process.env[variavel]); } catch { return falha(`${variavel}: ainda não preenchida, ou com endereço inválido`); }
  const erros = [];
  if (url.password === "SENHA" || url.hostname.toUpperCase() === "HOST") erros.push("ainda tem os textos do modelo");
  if (url.username !== usuario) erros.push(`o usuário deve ser ${usuario}`);
  if (["", "/", "/defaultdb"].includes(url.pathname)) erros.push("deve terminar com o nome do banco do blog, não com defaultdb");
  if (url.search) erros.push(`retire ${url.search} do fim`);
  if (erros.length) return falha(`${variavel}: ${erros.join("; ")}`);
  certo(`${variavel} preenchida`);
  return url;
}

const DICAS = {
  "28P01": "senha incorreta",
  "3D000": "não existe um banco com esse nome no serviço; confira maiúsculas e minúsculas",
  ENOTFOUND: "endereço do serviço não encontrado; confira o HOST",
  ETIMEDOUT: "sem resposta; confira a PORTA, se o serviço está ligado e o filtro de IP",
  ECONNREFUSED: "conexão recusada; confira a PORTA e se o serviço está ligado",
  SELF_SIGNED_CERT_IN_CHAIN: "o certificado não é o desse projeto do Aiven",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "o certificado não é o desse projeto do Aiven",
};
async function conectar(url, nome) {
  const db = new pg.Client({ connectionString: url.href, ssl: { ca, rejectUnauthorized: true }, connectionTimeoutMillis: 15_000 });
  try {
    await db.connect();
    certo(`${nome} conectou com o certificado conferido`);
    return db;
  } catch (erro) {
    falha(`${nome} não conectou: ${DICAS[erro.code] ?? erro.message}`);
  }
}

const urlAdmin = lerUrl("BLOG_ADMIN_DATABASE_URL", "avnadmin");
const urlBuild = lerUrl("BLOG_BUILD_DATABASE_URL", "blog_build");
if (urlAdmin && urlBuild && (urlAdmin.host !== urlBuild.host || urlAdmin.pathname !== urlBuild.pathname))
  falha("as duas URLs devem ter o mesmo host, a mesma porta e o mesmo banco");
const admin = caValido && urlAdmin && (await conectar(urlAdmin, "avnadmin"));
const build = caValido && urlBuild && (await conectar(urlBuild, "blog_build"));
if (admin) {
  const { rows: [r] } = await admin.query(`SELECT current_setting('server_version') AS versao,
    has_schema_privilege('public', 'CREATE') AS cria, to_regclass('public.posts') IS NOT NULL AS tabelas,
    ARRAY(SELECT u FROM unnest(ARRAY['blog_app', 'blog_build']) u WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = u)) AS faltam`);
  certo(`PostgreSQL ${r.versao}`);
  for (const u of r.faltam) falha(`crie o usuário ${u} no serviço`);
  if (!r.cria) falha("avnadmin não pode criar tabelas no esquema public deste banco");
  if (r.tabelas) certo("tabelas do blog criadas");
  else console.log("  depois as tabelas ainda não existem: rode npm run migrar:aiven");
  if (r.tabelas && build) {
    try { await build.query("SELECT FROM posts_publicados LIMIT 1"); certo("blog_build lê os posts publicados"); }
    catch (erro) { falha(`blog_build não lê os posts: ${erro.message}`); }
  }
}
await admin?.end?.();
await build?.end?.();
console.log(falhas ? `\n${falhas} ponto(s) a corrigir.` : "\nTudo certo.");
process.exitCode = falhas ? 1 : 0;
