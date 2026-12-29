declare namespace App {
  /** Preenchido pelo middleware; existe apenas em /admin. */
  interface Locals {
    db: import("pg").Client;
    usuario: { id: string; nome: string; papel: "admin" | "editor" | "autor" };
  }
}
