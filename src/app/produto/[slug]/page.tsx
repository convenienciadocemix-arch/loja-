import type { Metadata } from "next";
import "../../cabecalho.css";
import "../../loja.css";
import "../../vitrine.css";
import "../../conta/conta.css";
import "./produto.css";
import { ProdutoPagina } from "@/components/loja/ProdutoPagina";
import { lerMarca, vitrinePublica } from "@/lib/loja-dados";
import { previaDe } from "@/lib/marca";
import { jsonLd, trilhaJsonLd } from "@/lib/seo";
import { urlCategoria, urlProduto } from "@/lib/urls";

type Params = { params: Promise<{ slug: string }> };

/** Produtos do catálogo padrão viram páginas no build; "_" é a página-modelo dos produtos criados depois (ver .htaccess). */
export async function generateStaticParams() {
  const v = await vitrinePublica();
  return [...v.produtos.map((p) => ({ slug: p.slug })), { slug: "_" }];
}
export const dynamicParams = false;

async function carregar(slug: string) {
  const v = await vitrinePublica();
  const p = v.produtos.find((x) => x.slug === decodeURIComponent(slug));
  return p ? { v, p, cat: v.categorias.find((c) => c.id === p.categorias[0]) } : null;
}

const resumo = (texto: string, max = 158) => {
  const t = texto.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : t;
};

/** Descrição do Google: o que é o produto + como comprar na loja (sem preço, que pode mudar no painel). */
const descricaoSeo = (nome: string, descricao: string) =>
  resumo(`${descricao.replace(/\s*Produto de exemplo.*$/i, "").trim() || nome} Retire na Doce Mix, no Jardim São João (Francisco Morato), ou peça pelo WhatsApp.`);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await carregar((await params).slug);
  // Página-modelo: o PHP (api/rota.php) troca título, descrição e canonical pelos do produto pedido
  if (!r) return { title: "Produto", robots: { index: false, follow: true } };
  const { p } = r;
  const descricao = descricaoSeo(p.nome, p.descricaoCurta || p.descricao || "");
  const titulo = `${p.nome}: preço e disponibilidade`;
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: urlProduto(p.slug) },
    openGraph: { type: "website", title: titulo, description: descricao, url: urlProduto(p.slug), images: p.imagens.length ? p.imagens.slice(0, 1) : [previaDe(await lerMarca())] },
  };
}

/**
 * Página do produto. O HTML sai do build com os dados padrão; no navegador, ProdutoPagina troca pelos dados ao vivo
 * (preço, estoque) e publica o JSON-LD Product/Offer com esses valores. Aqui fica só a trilha (BreadcrumbList).
 */
export default async function PaginaProduto({ params }: Params) {
  const slug = (await params).slug;
  const r = await carregar(slug);
  if (!r) return <ProdutoPagina slug={slug} inicial={await vitrinePublica()} />;
  const { v, p, cat } = r;
  const trilha = [{ nome: "Início", url: "/" }, { nome: "Produtos", url: "/produtos/" }, ...(cat ? [{ nome: cat.nome, url: urlCategoria(cat.slug || cat.id) }] : []), { nome: p.nome, url: urlProduto(p.slug) }];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(trilhaJsonLd(trilha))} />
      <ProdutoPagina slug={slug} inicial={v} />
    </>
  );
}
