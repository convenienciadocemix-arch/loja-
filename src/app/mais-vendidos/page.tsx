import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../produtos/produtos.css";
import { ProdutosApp } from "@/components/loja/ProdutosApp";
import { vitrinePublica } from "@/lib/vitrine-servidor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Mais vendidos",
  description: "Os produtos mais procurados da loja.",
  alternates: { canonical: "/mais-vendidos" },
};

export default async function Pagina() {
  const v = await vitrinePublica();
  return <ProdutosApp inicial={v} recorte={{ titulo: "Mais vendidos", texto: "Os produtos que os clientes mais levam para casa.", ordem: "mais-vendidos" }} />;
}
