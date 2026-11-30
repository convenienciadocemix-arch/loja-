import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "./produtos.css";
import { ProdutosApp } from "@/components/loja/ProdutosApp";
import { vitrinePublica } from "@/lib/vitrine-servidor";
import { urlCategoria } from "@/lib/urls";

export const dynamic = "force-dynamic";

type Busca = { searchParams: Promise<{ cat?: string; busca?: string }> };

export async function generateMetadata({ searchParams }: Busca): Promise<Metadata> {
  const { busca } = await searchParams;
  return {
    title: busca ? `Busca: ${busca}` : "Produtos",
    description: "Todos os produtos da loja, com filtros por categoria, preço e disponibilidade.",
    alternates: { canonical: "/produtos" },
    ...(busca ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function PaginaProdutos({ searchParams }: Busca) {
  const { cat, busca } = await searchParams;
  if (cat) permanentRedirect(urlCategoria(cat));
  const v = await vitrinePublica();
  return <ProdutosApp inicial={v} recorte={{ titulo: "Produtos", busca: busca?.slice(0, 80) }} />;
}
