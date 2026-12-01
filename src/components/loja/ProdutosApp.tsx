"use client";

import { Trilho } from "@/components/loja/Trilho";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EVENTO_CARRINHO, lerCarrinhoLocal, salvarCarrinhoLocal } from "@/lib/carrinho-cliente";
import type { Vitrine } from "@/lib/loja-dados";
import { emPromocao, type LinhaCarrinho, precoAtual } from "@/lib/loja-tipos";
import { textoCategoria, urlCategoria } from "@/lib/urls";
import { Cartao } from "./LojaApp";
import { MolduraPagina } from "./MolduraPagina";
import { CartaoBanner } from "./SecoesLoja";
type ProdutoV = Vitrine["produtos"][number];

const ORDENS = {
  recentes: { nome: "Mais recentes", f: (a: ProdutoV, b: ProdutoV) => b.criado.localeCompare(a.criado) },
  destaque: { nome: "Destaques", f: (a: ProdutoV, b: ProdutoV) => Number(b.destaque) - Number(a.destaque) || (a.ordem ?? 0) - (b.ordem ?? 0) },
  "mais-vendidos": { nome: "Mais vendidos", f: (a: ProdutoV, b: ProdutoV) => (b.vendas ?? 0) - (a.vendas ?? 0) },
  "preco-menor": { nome: "Menor preço", f: (a: ProdutoV, b: ProdutoV) => (precoAtual(a) ?? 1e12) - (precoAtual(b) ?? 1e12) },
  "preco-maior": { nome: "Maior preço", f: (a: ProdutoV, b: ProdutoV) => (precoAtual(b) ?? -1) - (precoAtual(a) ?? -1) },
  nome: { nome: "Nome (A–Z)", f: (a: ProdutoV, b: ProdutoV) => a.nome.localeCompare(b.nome) },
} as const;
type Ordem = keyof typeof ORDENS;

const CATS_VISIVEIS = 6;

const reais = (txt: string) => {
  const n = Number(txt.replace(/\./g, "").replace(",", "."));
  return txt.trim() && Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
};

export type Recorte = { titulo: string; texto?: string; cat?: string; promo?: boolean; ordem?: Ordem; busca?: string };

/**
 * Vitrine completa com filtros à esquerda (categorias, preço, disponibilidade) e ordenação.
 * Serve /produtos e as páginas de recorte (/categoria/…, /ofertas, /mais-vendidos), que já chegam filtradas do servidor.
 */
export function ProdutosApp({ inicial, recorte, categoria }: { inicial: Vitrine; recorte?: Recorte; categoria?: string }) {
  const [slugCat, setSlugCat] = useState(categoria);
  const [busca, setBusca] = useState(recorte?.busca);
  // Busca (?busca=) e categoria vêm do endereço, no navegador (as páginas são estáticas)
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const b = q.get("busca");
    if (b) setBusca(b.slice(0, 80));
    const c = q.get("cat");
    if (c && !categoria) location.replace(urlCategoria(c));
    if (categoria === "_") {
      const m = location.pathname.match(/\/categoria\/([^/]+)/);
      if (m) setSlugCat(decodeURIComponent(m[1]));
    }
  }, [categoria]);
  return (
    <MolduraPagina inicial={inicial}>
      {(v) => {
        const vv = v ?? inicial;
        let r: Recorte = recorte ?? { titulo: "Produtos" };
        if (slugCat) {
          const c = vv.categorias.find((x) => x.slug === slugCat || x.id === slugCat);
          const qtd = c ? vv.produtos.filter((p) => p.categorias.includes(c.id)).length : 0;
          if (!c || !qtd)
            return (
              <section style={{ padding: "60px 16px", textAlign: "center" }}>
                {slugCat === "_" ? <p>Carregando…</p> : <h1>Categoria não encontrada</h1>}
              </section>
            );
          r = { titulo: c.nome, texto: textoCategoria(c.nome, c.descricao, qtd), cat: c.id };
        }
        if (busca) r = { ...r, busca };
        return <Catalogo key={`${r.cat ?? ""}|${r.busca ?? ""}`} v={vv} recorte={r} />;
      }}
    </MolduraPagina>
  );
}


function Catalogo({ v, recorte }: { v: Vitrine; recorte: Recorte }) {
  const [cats, setCats] = useState<string[]>(recorte.cat ? [recorte.cat] : []);
  const [busca, setBusca] = useState(recorte.busca ?? "");
  const [ordem, setOrdem] = useState<Ordem>(recorte.ordem ?? "recentes");
  const [minTxt, setMinTxt] = useState("");
  const [maxTxt, setMaxTxt] = useState("");
  const [faixa, setFaixa] = useState<{ min: number | null; max: number | null }>({ min: null, max: null });
  const [promo, setPromo] = useState(!!recorte.promo);
  const [disponivel, setDisponivel] = useState(false);
  const [verMaisCats, setVerMaisCats] = useState(false);
  const [abertos, setAbertos] = useState({ cats: true, preco: true, disp: true });
  const [filtrosMobile, setFiltrosMobile] = useState(false);
  const [linhas, setLinhas] = useState<LinhaCarrinho[]>([]);

  useEffect(() => {
    queueMicrotask(() => setLinhas(lerCarrinhoLocal()));
    const sinc = () => setLinhas(lerCarrinhoLocal());
    window.addEventListener(EVENTO_CARRINHO, sinc);
    window.addEventListener("storage", sinc);
    return () => {
      window.removeEventListener(EVENTO_CARRINHO, sinc);
      window.removeEventListener("storage", sinc);
    };
  }, []);

  const mudar = useCallback((f: (l: LinhaCarrinho[]) => LinhaCarrinho[]) => {
    setLinhas((l) => {
      const n = f(l).filter((x) => x.qtd > 0);
      salvarCarrinhoLocal(n);
      return n;
    });
  }, []);

  const categorias = useMemo(
    () => v.categorias.map((c) => ({ ...c, qtd: v.produtos.filter((p) => p.categorias.includes(c.id)).length })).filter((c) => c.qtd > 0),
    [v],
  );

  const lista = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return v.produtos
      .filter((p) => {
        if (cats.length && !p.categorias.some((c) => cats.includes(c))) return false;
        if (t && !`${p.nome} ${p.descricao} ${p.tags.join(" ")}`.toLowerCase().includes(t)) return false;
        const pr = precoAtual(p);
        if (faixa.min !== null && (pr === null || pr < faixa.min)) return false;
        if (faixa.max !== null && (pr === null || pr > faixa.max)) return false;
        if (promo && !emPromocao(p)) return false;
        if (disponivel && p.situacao === "esgotado") return false;
        return true;
      })
      .sort(ORDENS[ordem].f);
  }, [v, cats, busca, faixa, promo, disponivel, ordem]);

  const temFiltro = cats.length > 0 || busca.trim() !== "" || faixa.min !== null || faixa.max !== null || promo || disponivel;
  const emFileiras = !temFiltro && !recorte.cat && !recorte.promo && !recorte.ordem;
  const limpar = () => {
    setCats([]);
    setBusca("");
    setMinTxt("");
    setMaxTxt("");
    setFaixa({ min: null, max: null });
    setPromo(false);
    setDisponivel(false);
  };
  const alternarCat = (id: string) => setCats((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const alternarBloco = (k: keyof typeof abertos) => setAbertos((a) => ({ ...a, [k]: !a[k] }));
  const catsMostradas = verMaisCats ? categorias : categorias.slice(0, CATS_VISIVEIS);

  return (
    <div className="pd">
      <nav className="pd-trilha" aria-label="Você está em">
        <a href="/">Início</a>
        <span aria-hidden="true">›</span>
        {recorte.titulo === "Produtos" ? (
          <b>Produtos</b>
        ) : (
          <>
            <a href="/produtos">Produtos</a>
            <span aria-hidden="true">›</span>
            <b>{recorte.titulo}</b>
          </>
        )}
      </nav>

      <div className="pd-layout">
        <aside className={`pd-lateral${filtrosMobile ? " aberto" : ""}`} aria-label="Filtros">
          <div className="pd-lateral-cab">
            <h2>Filtros</h2>
            {temFiltro && (
              <button type="button" className="pd-limpar" onClick={limpar}>
                Limpar filtros
              </button>
            )}
            <button type="button" className="pd-fechar" onClick={() => setFiltrosMobile(false)} aria-label="Fechar filtros">
              ×
            </button>
          </div>

          <section className="pd-bloco">
            <button type="button" className="pd-bloco-cab" aria-expanded={abertos.cats} onClick={() => alternarBloco("cats")}>
              Categorias
              <Seta />
            </button>
            {abertos.cats && (
              <div className="pd-bloco-corpo">
                <ul className="pd-checks">
                  {catsMostradas.map((c) => (
                    <li key={c.id}>
                      <label>
                        <input type="checkbox" checked={cats.includes(c.id)} onChange={() => alternarCat(c.id)} />
                        <span>{c.nome}</span>
                        <small>{c.qtd}</small>
                      </label>
                    </li>
                  ))}
                </ul>
                {categorias.length > CATS_VISIVEIS && (
                  <button type="button" className="pd-ver-mais" onClick={() => setVerMaisCats((x) => !x)}>
                    {verMaisCats ? "Ver menos" : "Ver mais…"}
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="pd-bloco">
            <button type="button" className="pd-bloco-cab" aria-expanded={abertos.preco} onClick={() => alternarBloco("preco")}>
              Por preço
              <Seta />
            </button>
            {abertos.preco && (
              <form
                className="pd-bloco-corpo pd-preco"
                onSubmit={(e) => {
                  e.preventDefault();
                  setFaixa({ min: reais(minTxt), max: reais(maxTxt) });
                }}
              >
                <label>
                  Preço mínimo
                  <span className="pd-moeda">
                    <i>R$</i>
                    <input inputMode="decimal" placeholder="0,00" value={minTxt} onChange={(e) => setMinTxt(e.target.value)} />
                  </span>
                </label>
                <label>
                  Preço máximo
                  <span className="pd-moeda">
                    <i>R$</i>
                    <input inputMode="decimal" placeholder="0,00" value={maxTxt} onChange={(e) => setMaxTxt(e.target.value)} />
                  </span>
                </label>
                <button type="submit" className="pd-aplicar">
                  Aplicar
                </button>
              </form>
            )}
          </section>

          <section className="pd-bloco">
            <button type="button" className="pd-bloco-cab" aria-expanded={abertos.disp} onClick={() => alternarBloco("disp")}>
              Disponibilidade
              <Seta />
            </button>
            {abertos.disp && (
              <div className="pd-bloco-corpo">
                <ul className="pd-checks">
                  <li>
                    <label>
                      <input type="checkbox" checked={promo} onChange={(e) => setPromo(e.target.checked)} />
                      <span>Em promoção</span>
                    </label>
                  </li>
                  <li>
                    <label>
                      <input type="checkbox" checked={disponivel} onChange={(e) => setDisponivel(e.target.checked)} />
                      <span>Disponível para compra</span>
                    </label>
                  </li>
                </ul>
              </div>
            )}
          </section>

          <button type="button" className="pd-ver-resultados" onClick={() => setFiltrosMobile(false)}>
            Ver {lista.length} {lista.length === 1 ? "produto" : "produtos"}
          </button>

          <CartaoEntrega />
          {v.config.lateralProdutos.map((b) => (
            <CartaoBanner key={b.id} b={b} grande />
          ))}
        </aside>

        <section className="pd-vitrine" aria-labelledby="pd-titulo">
          <h1 id="pd-titulo" className="lj-titulo">
            {recorte.titulo}
          </h1>
          {recorte.texto && <p className="pd-intro">{recorte.texto}</p>}
          <div className="pd-barra">
            <p className="pd-total">
              <b>{lista.length}</b> {lista.length === 1 ? "produto encontrado" : "produtos encontrados"}
            </p>
            <input className="pd-busca" type="search" placeholder="Buscar na loja" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar na loja" />
            <button type="button" className="pd-filtrar" onClick={() => setFiltrosMobile(true)}>
              Filtrar por
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 5h18l-7 8v6l-4 2v-8z" />
              </svg>
            </button>
            <label className="pd-ordem">
              <span className="sr-only">Ordenar por</span>
              <select value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)}>
                {(Object.keys(ORDENS) as Ordem[]).map((k) => (
                  <option key={k} value={k}>
                    {ORDENS[k].nome}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {temFiltro && (
            <ul className="pd-ativos" aria-label="Filtros ativos">
              {cats.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => alternarCat(id)}>
                    {categorias.find((c) => c.id === id)?.nome ?? id} ×
                  </button>
                </li>
              ))}
              {busca.trim() && (
                <li>
                  <button type="button" onClick={() => setBusca("")}>
                    “{busca.trim()}” ×
                  </button>
                </li>
              )}
              {(faixa.min !== null || faixa.max !== null) && (
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setFaixa({ min: null, max: null });
                      setMinTxt("");
                      setMaxTxt("");
                    }}
                  >
                    {faixa.min !== null ? `de R$ ${minTxt}` : ""} {faixa.max !== null ? `até R$ ${maxTxt}` : ""} ×
                  </button>
                </li>
              )}
              {promo && (
                <li>
                  <button type="button" onClick={() => setPromo(false)}>
                    Em promoção ×
                  </button>
                </li>
              )}
              {disponivel && (
                <li>
                  <button type="button" onClick={() => setDisponivel(false)}>
                    Disponível ×
                  </button>
                </li>
              )}
            </ul>
          )}

          {lista.length === 0 ? (
            <div className="pd-vazio">
              <p>Nenhum produto encontrado com esses filtros.</p>
              <button type="button" className="lj-ver-todos" onClick={limpar}>
                Limpar filtros
              </button>
            </div>
          ) : emFileiras ? (
            // Sem filtros: uma fileira por categoria, com rolagem horizontal (página bem mais curta)
            <div className="pf-fileiras">
              {v.categorias
                .map((c) => ({ c, itens: lista.filter((p) => p.categorias.includes(c.id)) }))
                .filter((x) => x.itens.length)
                .map(({ c, itens }) => (
                  <Fileira key={c.id} titulo={c.nome} link={urlCategoria(c.slug || c.id)} qtd={itens.length}>
                    {itens.map((p) => (
                      <li key={p.id}>
                        <Cartao p={p} v={v} linhas={linhas} mudar={mudar} abrir={() => location.assign("/carrinho")} />
                      </li>
                    ))}
                  </Fileira>
                ))}
            </div>
          ) : (
            <Trilho className="lj-grade pd-grade">
              {lista.map((p) => (
                <li key={p.id} className="flex">
                  <Cartao p={p} v={v} linhas={linhas} mudar={mudar} abrir={() => location.assign("/carrinho")} />
                </li>
              ))}
            </Trilho>
          )}
        </section>
      </div>
    </div>
  );
}

function Seta() {
  return (
    <svg className="pd-seta" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

const VANTAGENS_ENTREGA = ["Retirada grátis na Av. Jorge Amado, 475", "Delivery pelo app 99", "Pix, débito e crédito"];

function CartaoEntrega() {
  return (
    <div className="pd-entrega">
      <span className="pd-entrega-selo">Jd. São João</span>
      <figure className="pd-entrega-foto">
        <img src="/banners/moto-entrega.webp" alt="Moto de entrega Honda CG 150 Titan" loading="lazy" />
        <figcaption>
          Foto: Mariordo (Mario Roberto Duran Ortiz),{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Moto_Honda_Flex_Titan_CG_150_Mix_Fuel_Injection_06_2009_Itu.jpg" target="_blank" rel="noopener">
            CC BY-SA 3.0
          </a>
        </figcaption>
      </figure>
      <b className="pd-entrega-titulo">
        Entregamos em <em>Morato e região</em>
      </b>
      <ul>
        {VANTAGENS_ENTREGA.map((t) => (
          <li key={t}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
            {t}
          </li>
        ))}
      </ul>
      <a className="pd-entrega-btn" href="/carrinho">
        Calcular meu frete
      </a>
    </div>
  );
}

/** Fileira de produtos de uma categoria: rolagem horizontal com setas no canto superior direito. */
function Fileira({ titulo, link, qtd, children }: { titulo: string; link: string; qtd: number; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState({ ini: true, fim: false });
  const medir = useCallback(() => {
    const el = ref.current;
    if (el) setPos({ ini: el.scrollLeft <= 4, fim: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    medir();
    addEventListener("resize", medir);
    return () => removeEventListener("resize", medir);
  }, [medir]);
  const rolar = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.9, behavior: "smooth" });
  return (
    <section className="pf" aria-label={titulo}>
      <div className="pf-topo">
        <h2>
          <a href={link}>{titulo}</a> <small>{qtd} {qtd === 1 ? "produto" : "produtos"}</small>
        </h2>
        <div className="pf-setas">
          <button type="button" aria-label={`Voltar em ${titulo}`} disabled={pos.ini} onClick={() => rolar(-1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" aria-label={`Avançar em ${titulo}`} disabled={pos.fim} onClick={() => rolar(1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>
      <ul className="pf-lista" ref={ref} onScroll={medir}>
        {children}
      </ul>
    </section>
  );
}
