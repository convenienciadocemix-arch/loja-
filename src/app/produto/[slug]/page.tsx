import type { Metadata } from "next";
import "../../cabecalho.css";
import "../../loja.css";
import "../../vitrine.css";
import "../../conta/conta.css";
import "./produto.css";
import { ProdutoPagina } from "@/components/loja/ProdutoPagina";
import { emPromocao, precoAtual } from "@/lib/loja-tipos";
import { lerMarca, vitrinePublica } from "@/lib/loja-dados";
import { previaDe } from "@/lib/marca";
import { absoluta, jsonLd, organizacao, trilhaJsonLd } from "@/lib/seo";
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

const resumo = (texto: string, max = 155) => {
  const t = texto.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : t;
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await carregar((await params).slug);
  if (!r) return { title: "Produto", robots: { index: false } };
  const { p, cat } = r;
  const descricao = resumo(p.descricaoCurta || p.descricao || `${p.nome}${cat ? `, em ${cat.nome}` : ""}.`);
  return {
    title: p.nome,
    description: descricao,
    alternates: { canonical: urlProduto(p.slug) },
    openGraph: { type: "website", title: p.nome, description: descricao, url: urlProduto(p.slug), images: p.imagens.length ? p.imagens.slice(0, 1) : [previaDe(await lerMarca())] },
  };
}

/** Página do produto: chega pronta do servidor (título, fotos, preço, descrição e dados estruturados). */
export default async function PaginaProduto({ params }: Params) {
  const slug = (await params).slug;
  const r = await carregar(slug);
  if (!r) return <ProdutoPagina slug={slug} inicial={await vitrinePublica()} />;
  const { v, p, cat } = r;
  const marca = await lerMarca();
  const preco = precoAtual(p);
  const esgotado = p.situacao === "esgotado" || (p.gerenciarEstoque && typeof p.estoque === "number" && p.estoque <= 0 && !p.permitirEncomenda);
  const relacionados = v.produtos.filter((x) => x.id !== p.id && x.categorias.some((c) => p.categorias.includes(c))).slice(0, 4);
  const outros = relacionados.length ? relacionados : v.produtos.filter((x) => x.id !== p.id).slice(0, 4);
  const paragrafos = (p.descricao || p.descricaoCurta || "").split(/\n{2,}|\r?\n/).map((x) => x.trim()).filter(Boolean);
  const trilha = [{ nome: "Início", url: "/" }, { nome: "Produtos", url: "/produtos" }, ...(cat ? [{ nome: cat.nome, url: urlCategoria(cat.slug || cat.id) }] : []), { nome: p.nome, url: urlProduto(p.slug) }];

  const produtoLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nome,
    description: resumo(p.descricao || p.descricaoCurta || p.nome, 5000),
    image: p.imagens.map(absoluta),
    sku: p.id,
    url: absoluta(urlProduto(p.slug)),
    brand: { "@type": "Brand", name: marca.nome },
    ...(cat ? { category: cat.nome } : {}),
    ...(preco !== null
      ? {
          offers: {
            "@type": "Offer",
            url: absoluta(urlProduto(p.slug)),
            priceCurrency: "BRL",
            price: (preco / 100).toFixed(2),
            availability: esgotado ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: organizacao(marca),
            ...(emPromocao(p) && p.promoAte ? { priceValidUntil: p.promoAte } : {}),
          },
        }
      : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(produtoLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(trilhaJsonLd(trilha))} />
      <ProdutoPagina slug={slug} inicial={v} />
    </>
  );
}
