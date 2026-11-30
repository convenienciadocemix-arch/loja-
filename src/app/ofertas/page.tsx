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
  title: "Ofertas",
  description: "Produtos da loja com preço promocional e desconto por tempo limitado.",
  alternates: { canonical: "/ofertas" },
};

export default async function Pagina() {
  const v = await vitrinePublica();
  return <ProdutosApp inicial={v} recorte={{ titulo: "Ofertas", texto: "Produtos com preço promocional. Pagando com Pix, o desconto é ainda maior.", promo: true }} />;
}
