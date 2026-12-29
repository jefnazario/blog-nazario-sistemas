import { existsSync } from "node:fs";
import pg from "pg";

// O Astro não coloca o .env em process.env nesta fase. No Workers Builds o arquivo não existe.
if (existsSync(".env")) process.loadEnvFile(".env");

/** Lê o certificado mesmo entre aspas ou sem as quebras de linha, que se perdem ao colar em um campo de uma linha só. */
export function lerCertificado(texto = ""): string {
  if (!texto.trim()) return "";
  const corpos = [...texto.matchAll(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g)];
  if (!corpos.length) throw new Error("AIVEN_CA incompleto: cole da linha BEGIN à linha END");
  return corpos
    .map(([, corpo]) => corpo!.replace(/\\[rn]|\s/g, "").replace(/.{64}(?=.)/g, "$&\n"))
    .map((base64) => `-----BEGIN CERTIFICATE-----\n${base64}\n-----END CERTIFICATE-----\n`)
    .join("");
}

/** Só para o build, em Node. Nunca importe este arquivo em páginas ou no Worker. */
export async function consultarNoBuild<T extends pg.QueryResultRow>(sql: string): Promise<T[]> {
  const connectionString = process.env.BLOG_BUILD_DATABASE_URL;
  if (!connectionString) throw new Error("Defina BLOG_BUILD_DATABASE_URL");
  const ca = lerCertificado(process.env.AIVEN_CA);
  const cliente = new pg.Client({
    connectionString, // sem ?sslmode=, que anularia a opção ssl abaixo
    ssl: ca ? { ca, rejectUnauthorized: true } : false,
    connectionTimeoutMillis: 15_000,
  });
  await cliente.connect();
  try {
    return (await cliente.query<T>(sql)).rows;
  } finally {
    await cliente.end();
  }
}
