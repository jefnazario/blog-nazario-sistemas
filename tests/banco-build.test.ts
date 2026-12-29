import { X509Certificate } from "node:crypto";
import { rootCertificates } from "node:tls";
import { expect, it } from "vitest";
import { lerCertificado } from "../src/lib/banco-build";

const pem = rootCertificates[0]!;
const original = new X509Certificate(pem).fingerprint256;

it.each([
  ["intacto", pem],
  ["com quebras do Windows", pem.replaceAll("\n", "\r\n")],
  ["sem quebras", pem.replaceAll("\n", "")],
  ["com espaços no lugar das quebras", pem.replaceAll("\n", " ")],
  ["com \\n escrito", pem.replaceAll("\n", "\\n")],
  ["entre aspas", `"${pem}"`],
])("lê o certificado %s", (_, texto) => {
  expect(new X509Certificate(lerCertificado(texto)).fingerprint256).toBe(original);
});
it("sem certificado, devolve vazio", () => expect(lerCertificado(undefined)).toBe(""));
it("certificado cortado dá erro em vez de conectar sem conferir", () =>
  expect(() => lerCertificado(pem.slice(0, 200))).toThrow(/AIVEN_CA incompleto/));
