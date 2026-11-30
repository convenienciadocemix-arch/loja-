import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "./produtos.css";
import { ProdutosApp } from "@/components/loja/ProdutosApp";
import { vitrinePublica } from "@/lib/loja-dados";

export const metadata: Metadata = {
  title: "Produtos",
  description: "Todos os produtos da loja, com filtros por categoria, preço e disponibilidade.",
  alternates: { canonical: "/produtos" },
};

/** Todos os produtos. A busca (?busca=) e o atalho antigo ?cat= são lidos no navegador. */
export default async function PaginaProdutos() {
  const v = await vitrinePublica();
  return <ProdutosApp inicial={v} recorte={{ titulo: "Produtos" }} />;
}
