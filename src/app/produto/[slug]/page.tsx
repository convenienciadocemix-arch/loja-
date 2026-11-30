import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../../cabecalho.css";
import "../../loja.css";
import "../../vitrine.css";
import "../../conta/conta.css";
import "./produto.css";
import { CompraProduto, GaleriaProduto } from "@/components/loja/CompraProduto";
import { Trilho } from "@/components/loja/Trilho";
import { MolduraPagina } from "@/components/loja/MolduraPagina";
import { brl, emPromocao, precoAtual } from "@/lib/loja-tipos";
import { lerMarca } from "@/lib/loja-dados";
import { previaDe } from "@/lib/marca";
import { absoluta, jsonLd, organizacao, trilhaJsonLd } from "@/lib/seo";
import { urlCategoria, urlProduto } from "@/lib/urls";
import { vitrinePublica } from "@/lib/vitrine-servidor";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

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
  if (!r) return { title: "Produto não encontrado", robots: { index: false } };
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
  const r = await carregar((await params).slug);
  if (!r) notFound();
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
    <MolduraPagina inicial={v}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(produtoLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(trilhaJsonLd(trilha))} />

      <nav className="pd-trilha" aria-label="Você está em">
        {trilha.map((t, i) =>
          i < trilha.length - 1 ? (
            <span key={t.url} className="pp-trilha-item">
              <Link href={t.url}>{t.nome}</Link>
              <span aria-hidden="true">›</span>
            </span>
          ) : (
            <b key={t.url} aria-current="page">
              {t.nome}
            </b>
          ),
        )}
      </nav>

      <article className="pp">
        <GaleriaProduto nome={p.nome} imagens={p.imagens} />

        <div className="pp-info">
          {cat && (
            <Link href={urlCategoria(cat.slug || cat.id)} className="pp-cat">
              {cat.nome}
            </Link>
          )}
          <h1>{p.nome}</h1>
          {p.descricaoCurta && <p className="pp-curta">{p.descricaoCurta}</p>}
          <CompraProduto p={p} lojaAberta={v.config.lojaAberta} pixDesconto={v.config.pixDesconto} />
          <ul className="pp-vantagens">
            <li>
              <b>Retire na loja ou receba em Francisco Morato</b>: frete calculado pelo CEP no carrinho.
            </li>
            <li>
              <b>Retirada na loja</b> sem custo, quando disponível para o seu CEP.
            </li>
            <li>
              <b>7 dias para desistir</b> da compra. Veja a <Link href="/devolucoes">política de devoluções</Link>.
            </li>
          </ul>
        </div>
      </article>

      {paragrafos.length > 0 && (
        <section className="pp-descricao" aria-labelledby="pp-desc-t">
          <h2 id="pp-desc-t">Sobre o produto</h2>
          {paragrafos.map((t, i) => (
            <p key={i}>{t}</p>
          ))}
        </section>
      )}

      {outros.length > 0 && (
        <section className="pp-relacionados" aria-labelledby="pp-rel-t">
          <h2 id="pp-rel-t" className="lj-titulo">
            {relacionados.length ? "Você também pode gostar" : "Outros produtos da loja"}
          </h2>
          <Trilho className="pp-rel-lista" rotulo="Outros produtos">
            {outros.map((o) => {
              const pr = precoAtual(o);
              return (
                <li key={o.id}>
                  <Link href={urlProduto(o.slug)}>
                    <span className="pp-rel-foto">{o.imagens[0] && <img src={o.imagens[0]} alt={o.nome} width={240} height={240} loading="lazy" />}</span>
                    <b>{o.nome}</b>
                    <span>{pr === null ? "Sob consulta" : brl(pr)}</span>
                  </Link>
                </li>
              );
            })}
          </Trilho>
        </section>
      )}
    </MolduraPagina>
  );
}
