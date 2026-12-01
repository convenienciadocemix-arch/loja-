import type { Metadata } from "next";
import "../../cabecalho.css";
import "../../loja.css";
import "../../vitrine.css";
import "../../conta/conta.css";
import "../../produtos/produtos.css";
import { ProdutosApp } from "@/components/loja/ProdutosApp";
import { SEO_CATEGORIAS } from "@/lib/catalogo-inicial";
import { vitrinePublica } from "@/lib/loja-dados";
import { jsonLd, trilhaJsonLd } from "@/lib/seo";
import { textoCategoria, urlCategoria } from "@/lib/urls";

type Params = { params: Promise<{ slug: string }> };

async function carregar(slug: string) {
  const v = await vitrinePublica();
  const s = decodeURIComponent(slug);
  const c = v.categorias.find((x) => x.slug === s || x.id === s);
  const qtd = c ? v.produtos.filter((p) => p.categorias.includes(c.id)).length : 0;
  return c && qtd ? { v, c, qtd } : null;
}

/** Categorias do catálogo padrão viram páginas no build; "_" é a página-modelo das criadas depois (ver .htaccess). */
export async function generateStaticParams() {
  const v = await vitrinePublica();
  const comProdutos = v.categorias.filter((c) => v.produtos.some((p) => p.categorias.includes(c.id)));
  return [...comProdutos.map((c) => ({ slug: c.slug || c.id })), { slug: "_" }];
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await carregar((await params).slug);
  if (!r) return { title: "Categoria", robots: { index: false } };
  return {
    title: SEO_CATEGORIAS[r.c.nome]?.titulo ?? `${r.c.nome} em Francisco Morato`,
    description: textoCategoria(r.c.nome, r.c.descricao, r.qtd),
    alternates: { canonical: urlCategoria(r.c.slug || r.c.id) },
  };
}

export default async function PaginaCategoria({ params }: Params) {
  const slug = (await params).slug;
  const r = await carregar(slug);
  if (!r) return <ProdutosApp inicial={await vitrinePublica()} categoria="_" />;
  const { v, c } = r;
  const url = urlCategoria(c.slug || c.id);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(trilhaJsonLd([{ nome: "Início", url: "/" }, { nome: "Produtos", url: "/produtos/" }, { nome: c.nome, url }]))} />
      <ProdutosApp inicial={v} categoria={c.slug || c.id} />
    </>
  );
}
