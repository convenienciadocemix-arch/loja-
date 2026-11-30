import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../../cabecalho.css";
import "../../loja.css";
import "../../vitrine.css";
import "../../conta/conta.css";
import "../../produtos/produtos.css";
import { ProdutosApp } from "@/components/loja/ProdutosApp";
import { vitrinePublica } from "@/lib/vitrine-servidor";
import { jsonLd, trilhaJsonLd } from "@/lib/seo";
import { urlCategoria } from "@/lib/urls";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

async function carregar(slug: string) {
  const v = await vitrinePublica();
  const s = decodeURIComponent(slug);
  const c = v.categorias.find((x) => x.slug === s || x.id === s);
  const qtd = c ? v.produtos.filter((p) => p.categorias.includes(c.id)).length : 0;
  return c && qtd ? { v, c, qtd } : null;
}

const texto = (nome: string, descricao: string | undefined, qtd: number) =>
  descricao?.trim() || `${qtd} ${qtd === 1 ? "opção" : "opções"} de ${nome.toLowerCase()} na Doce Mix, com retirada na loja, entrega em Francisco Morato e pagamento por Pix.`;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await carregar((await params).slug);
  if (!r) return { title: "Categoria não encontrada", robots: { index: false } };
  return {
    title: r.c.nome,
    description: texto(r.c.nome, r.c.descricao, r.qtd),
    alternates: { canonical: urlCategoria(r.c.slug || r.c.id) },
  };
}

export default async function PaginaCategoria({ params }: Params) {
  const r = await carregar((await params).slug);
  if (!r) notFound();
  const { v, c, qtd } = r;
  const url = urlCategoria(c.slug || c.id);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(trilhaJsonLd([{ nome: "Início", url: "/" }, { nome: "Produtos", url: "/produtos" }, { nome: c.nome, url }]))} />
      <ProdutosApp inicial={v} recorte={{ titulo: c.nome, texto: texto(c.nome, c.descricao, qtd), cat: c.id }} />
    </>
  );
}
