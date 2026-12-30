import fotoJeferson from "../marca/jeferson.webp?url";

/** Como cada autor aparece, pelo slug do cadastro. Quem não está aqui aparece com o nome do painel e as iniciais. */
export const AUTORES: Record<string, { nome: string; foto: string; cargo: "fundador" } | undefined> = {
  jeferson: { nome: "Jeferson Nazario", foto: fotoJeferson, cargo: "fundador" },
};
export const nomeDoAutor = (d: { autor_slug: string; autor_nome: string }) => AUTORES[d.autor_slug]?.nome ?? d.autor_nome;
