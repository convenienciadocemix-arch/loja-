import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "./produtos.css";
import { ProdutosApp } from "@/components/loja/ProdutosApp";
import { vitrinePublica } from "@/lib/loja-dados";

export const metadata: Metadata = {
  title: "Todos os produtos: doces, salgadinhos, chocolates e bebidas",
  description: "Veja todos os produtos da Conveniência Doce Mix: sorvetes, doces, balas, chocolates, salgadinhos, bebidas e mercearia. Retire no Jardim São João, Francisco Morato.",
  alternates: { canonical: "/produtos/" },
};

/** Todos os produtos. A busca (?busca=) e o atalho antigo ?cat= são lidos no navegador. */
export default async function PaginaProdutos() {
  const v = await vitrinePublica();
  return <ProdutosApp inicial={v} recorte={{ titulo: "Produtos" }} />;
}
