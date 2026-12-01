"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CompraProduto, GaleriaProduto } from "@/components/loja/CompraProduto";
import { BotaoCompartilhar } from "@/components/loja/Compartilhar";
import { MolduraPagina } from "@/components/loja/MolduraPagina";
import { Trilho } from "@/components/loja/Trilho";
import type { Vitrine } from "@/lib/loja-dados";
import { brl, emPromocao, precoAtual } from "@/lib/loja-tipos";
import { jsonLd, produtoJsonLd } from "@/lib/seo";
import { urlCategoria, urlProduto } from "@/lib/urls";

/** Slug da página: o do build ou, na página-modelo "_" (produtos criados depois no painel), o do endereço. */
function useSlug(slug: string) {
  const [s, setS] = useState(slug);
  useEffect(() => {
    if (slug !== "_") return;
    const m = location.pathname.match(/\/produto\/([^/]+)/);
    if (m) setS(decodeURIComponent(m[1]));
  }, [slug]);
  return s;
}

/** Página do produto montada com os dados ao vivo (preço, estoque e fotos como estão no painel). */
export function ProdutoPagina({ slug, inicial }: { slug: string; inicial: Vitrine }) {
  const s = useSlug(slug);
  return <MolduraPagina inicial={inicial}>{(v) => <Conteudo v={v ?? inicial} slug={s} carregando={s === "_"} />}</MolduraPagina>;
}

function Conteudo({ v, slug, carregando }: { v: Vitrine; slug: string; carregando: boolean }) {
  const p = v.produtos.find((x) => x.slug === slug);
  useEffect(() => {
    if (p) document.title = `${p.nome} | ${v.config.nome}`;
  }, [p, v.config.nome]);
  if (!p)
    return carregando ? (
      <p className="pd-vazio" style={{ padding: "60px 0", textAlign: "center" }}>Carregando…</p>
    ) : (
      <section style={{ padding: "60px 0", textAlign: "center" }}>
        <h1>Produto não encontrado</h1>
        <p>
          Ele pode ter saído da loja. <Link href="/produtos/">Ver todos os produtos</Link>
        </p>
      </section>
    );
  const cat = v.categorias.find((c) => c.id === p.categorias[0]);
  const relacionados = v.produtos.filter((x) => x.id !== p.id && x.categorias.some((c) => p.categorias.includes(c))).slice(0, 4);
  const outros = relacionados.length ? relacionados : v.produtos.filter((x) => x.id !== p.id).slice(0, 4);
  const paragrafos = (p.descricao || p.descricaoCurta || "").split(/\n{2,}|\r?\n/).map((x) => x.trim()).filter(Boolean);
  const trilha = [{ nome: "Início", url: "/" }, { nome: "Produtos", url: "/produtos/" }, ...(cat ? [{ nome: cat.nome, url: urlCategoria(cat.slug || cat.id) }] : []), { nome: p.nome, url: urlProduto(p.slug) }];
  return (
    <>
      {/* Product/Offer com o preço e o estoque atuais da loja */}
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(produtoJsonLd(p, cat?.nome, precoAtual(p), emPromocao(p)))} />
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
          <BotaoCompartilhar titulo={p.nome} texto={`${p.nome} na Conveniência Doce Mix`} />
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
              <b>7 dias para desistir</b> da compra. Veja a <Link href="/devolucoes/">política de devoluções</Link>.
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
    </>
  );
}
