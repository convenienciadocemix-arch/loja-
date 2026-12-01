"use client";

import { Setas } from "@/components/loja/Setas";
import { useMarca } from "@/components/loja/MarcaContexto";
import { linkWhatsapp } from "@/lib/marca";
import { linkMapa } from "@/lib/seo";
import { Trilho } from "@/components/loja/Trilho";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Vitrine } from "@/lib/loja-dados";
import { linkAmigavel, urlCategoria, urlProduto } from "@/lib/urls";
import { type BannerPromo, brl, CORES_BLOCO, type CorBloco, emPromocao, ICONES_LOJA, precoAtual, type Secao } from "@/lib/loja-tipos";

type ProdutoV = Vitrine["produtos"][number];
export type CartaoProps = { p: ProdutoV };

type Tom = { degrade: string; fundo: string; escuro: string };

/** Paleta dos banners (sem o azul e o laranja do cabeçalho). As 6 primeiras são as cores que o painel oferece. */
const TONS_PAINEL: Record<CorBloco, Tom> = Object.fromEntries(Object.entries(CORES_BLOCO).map(([k, v]) => [k, { degrade: v.degrade, fundo: v.fundo, escuro: v.escuro }])) as Record<CorBloco, Tom>;
const TONS_EXTRAS: Tom[] = [
  { fundo: "#0f766e", degrade: "linear-gradient(135deg, #2dd4bf 0%, #0d9488 45%, #115e59 100%)", escuro: "#134e4a" },
  { fundo: "#4d7c0f", degrade: "linear-gradient(135deg, #84cc16 0%, #4d7c0f 50%, #365314 100%)", escuro: "#365314" },
  { fundo: "#c026d3", degrade: "linear-gradient(135deg, #e879f9 0%, #c026d3 45%, #86198f 100%)", escuro: "#701a75" },
  { fundo: "#78350f", degrade: "linear-gradient(135deg, #b45309 0%, #92400e 45%, #451a03 100%)", escuro: "#451a03" },
];
/** Ordem de reserva quando a cor escolhida já foi usada: alterna famílias de cor para vizinhos ficarem bem diferentes. */
const RESERVA: Tom[] = [TONS_PAINEL.navy, TONS_PAINEL.azul, TONS_EXTRAS[0], TONS_PAINEL.ouro, TONS_EXTRAS[1], TONS_EXTRAS[2], TONS_EXTRAS[3], TONS_PAINEL.vinho, TONS_PAINEL.nevoa, TONS_PAINEL.creme];

type ItemBanner = { id: string; cor: CorBloco };

/** Distribui cores sem repetir em toda a página (na ordem em que aparecem). */
function planejarBanners(secoes: Secao[]): Map<string, React.CSSProperties> {
  const itens: ItemBanner[] = [];
  for (const s of secoes) {
    if (s.tipo === "hero") {
      for (const sl of s.slides) itens.push(sl);
      for (const b of (s.laterais ?? []).slice(0, 2)) itens.push(b);
    } else if (s.tipo === "banners") {
      itens.push(...s.banners);
    } else if ((s.tipo === "abas" || s.tipo === "catalogo") && s.banner) {
      itens.push(s.banner);
    }
  }
  const usados = new Set<Tom>();
  const plano = new Map<string, React.CSSProperties>();
  for (const it of itens) {
    const pedido = TONS_PAINEL[it.cor] ?? TONS_PAINEL.navy;
    const tom = !usados.has(pedido) ? pedido : (RESERVA.find((t) => !usados.has(t)) ?? RESERVA[usados.size % RESERVA.length]);
    usados.add(tom);
    const estilo: Record<string, string> = { "--lj-fundo": tom.fundo, "--lj-degrade": tom.degrade, "--lj-texto": "#ffffff", "--lj-escuro": tom.escuro };
    plano.set(it.id, estilo as React.CSSProperties);
  }
  return plano;
}

const PlanoBanners = createContext<Map<string, React.CSSProperties>>(new Map());
/** Cor do banner: a planejada para a página ou, fora da vitrine (ex.: página Produtos), a escolhida no painel. */
/** Imagem do banner como fundo translúcido (o próprio produto, ampliado por trás da cor). */
export const fotoFundo = (imagem?: string) => (imagem ? ({ "--lj-foto": `url("${imagem.replace(/"/g, "%22")}")` } as React.CSSProperties) : {});

function useEstilo(b: { id: string; cor: CorBloco; imagem?: string }): React.CSSProperties {
  const planejado = useContext(PlanoBanners).get(b.id);
  if (planejado) return { ...planejado, ...fotoFundo(b.imagem) };
  const t = TONS_PAINEL[b.cor] ?? TONS_PAINEL.navy;
  return { "--lj-fundo": t.fundo, "--lj-degrade": t.degrade, "--lj-texto": "#ffffff", "--lj-escuro": t.escuro, ...fotoFundo(b.imagem) } as React.CSSProperties;
}

function Icone({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d={d} />
    </svg>
  );
}

/** Desenha as seções que o painel ligou, na ordem do painel. */
export function SecoesLoja({ v, Cartao, catalogo }: { v: Vitrine; Cartao: (p: CartaoProps) => React.ReactNode; catalogo: (s: Extract<Secao, { tipo: "catalogo" }>) => React.ReactNode }) {
  const plano = useMemo(() => planejarBanners(v.config.secoes), [v.config.secoes]);
  return (
    <PlanoBanners.Provider value={plano}>
      {v.config.secoes.map((s) => {
        switch (s.tipo) {
          case "aviso":
            return null; // o aviso aparece na faixa de cima do cabeçalho
          case "hero":
            return <Hero key={s.id} s={s} />;
          case "categorias":
            return <Categorias key={s.id} s={s} v={v} />;
          case "banners":
            return <Banners key={s.id} s={s} />;
          case "abas":
            return <Abas key={s.id} s={s} v={v} Cartao={Cartao} />;
          case "oferta":
            return <Oferta key={s.id} s={s} v={v} Cartao={Cartao} />;
          case "faixa":
            return <Faixa key={s.id} s={s} />;
          case "beneficios":
            return <Beneficios key={s.id} s={s} />;
          case "mais-vendidos":
            return <MaisVendidos key={s.id} s={s} v={v} />;
          case "depoimentos":
            return s.itens.length ? <Depoimentos key={s.id} s={s} /> : null;
          case "parceiros":
            return s.itens.length ? <Parceiros key={s.id} s={s} /> : null;
          case "whatsapp":
            return <Whatsapp key={s.id} s={s} />;
          case "catalogo":
            return <div key={s.id}>{catalogo(s)}</div>;
        }
      })}
    </PlanoBanners.Provider>
  );
}

/** Banner principal: carrossel grande à esquerda e até dois banners empilhados à direita. */
function Hero({ s }: { s: Extract<Secao, { tipo: "hero" }> }) {
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const toque = useRef<{ x: number; y: number; id: number } | null>(null);
  const n = s.slides.length;
  const laterais = (s.laterais ?? []).slice(0, 2);
  const plano = useContext(PlanoBanners);
  useEffect(() => {
    if (n < 2 || pausa || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), Math.max(3, s.trocarSegundos) * 1000);
    return () => clearInterval(t);
  }, [n, pausa, s.trocarSegundos]);

  /** No celular: deslizar o dedo troca o slide (gesto horizontal; vertical continua rolando a página). */
  const noPonteiro = (e: React.PointerEvent) => {
    if (n < 2 || e.pointerType === "mouse") return;
    toque.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    setPausa(true);
  };
  const soltarPonteiro = (e: React.PointerEvent) => {
    const t = toque.current;
    if (!t || t.id !== e.pointerId) return;
    toque.current = null;
    const dx = e.clientX - t.x;
    const dy = e.clientY - t.y;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      setI((x) => (dx < 0 ? (x + 1) % n : (x - 1 + n) % n));
    }
    setPausa(false);
  };

  if (!n && !laterais.length) return null;
  return (
    <div className={`lj-hero-area${laterais.length ? " com-laterais" : ""}`}>
      {n > 0 && (
        <section
          className="lj-hero"
          aria-roledescription="carrossel"
          aria-label="Destaques da loja"
          onMouseEnter={() => setPausa(true)}
          onMouseLeave={() => setPausa(false)}
          onFocus={() => setPausa(true)}
          onBlur={() => setPausa(false)}
          onPointerDown={noPonteiro}
          onPointerUp={soltarPonteiro}
          onPointerCancel={() => {
            toque.current = null;
            setPausa(false);
          }}
        >
          <div className="lj-hero-trilho" style={{ transform: `translateX(-${i * 100}%)` }}>
            {s.slides.map((sl, k) => (
              <div key={sl.id} className="lj-slide" style={{ ...plano.get(sl.id), ...fotoFundo(sl.imagem) }} aria-hidden={k !== i} inert={k !== i} role="group" aria-roledescription="slide" aria-label={`${k + 1} de ${n}`}>
                <div className="lj-slide-txt">
                  {sl.selo && <p className="lj-slide-selo">{sl.selo}</p>}
                  <h2>{sl.titulo}</h2>
                  {sl.texto && <p>{sl.texto}</p>}
                  {sl.botao && sl.link && (
                    <a href={linkAmigavel(sl.link)} className="lj-slide-btn">
                      {sl.botao}
                    </a>
                  )}
                </div>
                {sl.imagem && (
                  <div className="lj-slide-img">
                    <img src={sl.imagem} alt={sl.titulo} loading={k === 0 ? "eager" : "lazy"} fetchPriority={k === 0 ? "high" : "low"} decoding={k === 0 ? "sync" : "async"} />
                  </div>
                )}
              </div>
            ))}
          </div>
          {n > 1 && (
            <div className="lj-hero-nav">
              <button type="button" className="lj-hero-seta" aria-label="Destaque anterior" onClick={() => setI((x) => (x - 1 + n) % n)}>
                <Icone d="M15 5l-7 7 7 7" />
              </button>
              <div className="lj-pontos">
                {s.slides.map((sl, k) => (
                  <button key={sl.id} type="button" aria-label={`Ir para o destaque ${k + 1}`} aria-current={k === i} onClick={() => setI(k)} />
                ))}
              </div>
              <button type="button" className="lj-hero-seta" aria-label="Próximo destaque" onClick={() => setI((x) => (x + 1) % n)}>
                <Icone d="M9 5l7 7-7 7" />
              </button>
            </div>
          )}
        </section>
      )}
      {laterais.length > 0 && (
        <div className="lj-laterais">
          {laterais.map((b) => (
            <a key={b.id} href={linkAmigavel(b.link)} className="lj-lateral" style={{ ...plano.get(b.id), ...fotoFundo(b.imagem) }}>
              <span className="lj-lateral-txt">
                {b.selo && <em>{b.selo}</em>}
                <b>{b.titulo}</b>
                {b.botao && <u>{b.botao}</u>}
              </span>
              {b.imagem && <img src={b.imagem} alt={b.titulo} />}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function Categorias({ s, v }: { s: Extract<Secao, { tipo: "categorias" }>; v: Vitrine }) {
  const listaCats = useRef<HTMLUListElement>(null);
  const cats = (s.categorias.length ? s.categorias.map((id) => v.categorias.find((c) => c.id === id)).filter(Boolean) : v.categorias).filter((c) => v.produtos.some((p) => p.categorias.includes(c!.id))) as Vitrine["categorias"];
  if (!cats.length) return null;
  return (
    <section className="lj-secao" aria-labelledby={`t-${s.id}`}>
      <div className="lj-cat-topo">
        <h2 id={`t-${s.id}`} className="lj-titulo">
          {s.titulo}
        </h2>
        <Setas alvo={listaCats} rotulo="categorias" />
      </div>
      <ul className="lj-cat-lista" ref={listaCats}>
        {cats.map((c) => {
          const img = s.imagens[c.id] || c.imagem || v.produtos.find((p) => p.categorias.includes(c.id) && p.imagens[0])?.imagens[0];
          const qtd = v.produtos.filter((p) => p.categorias.includes(c.id)).length;
          return (
            <li key={c.id}>
              <a href={urlCategoria(c.slug || c.id)} className="lj-cat">
                <span className="lj-cat-img">{img && <img src={img} alt="" loading="lazy" />}</span>
                <b>{c.nome}</b>
                <small>{qtd} {qtd === 1 ? "produto" : "produtos"}</small>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CartaoBanner({ b, grande }: { b: BannerPromo; grande?: boolean }) {
  const estilo = useEstilo(b);
  return (
    <a href={linkAmigavel(b.link)} className={`lj-banner${grande ? " grande" : ""}`} style={estilo}>
      <span className="lj-banner-txt">
        {b.selo && <small>{b.selo}</small>}
        <b>{b.titulo}</b>
        {b.botao && (
          <span className="lj-cta claro">
            {b.botao}
            <span aria-hidden="true" className="lj-cta-seta">
              <Icone d="M9 5l7 7-7 7" />
            </span>
          </span>
        )}
      </span>
      {b.imagem && <img src={b.imagem} alt={b.titulo} loading="lazy" />}
    </a>
  );
}

function Banners({ s }: { s: Extract<Secao, { tipo: "banners" }> }) {
  if (!s.banners.length) return null;
  return (
    <section className="lj-secao lj-banners" data-n={Math.min(s.banners.length, 4)} aria-label="Promoções">
      {s.banners.map((b) => (
        <CartaoBanner key={b.id} b={b} />
      ))}
    </section>
  );
}

const PASSO_CARROSSEL_MS = 3500;

/** "Escolhidos para você": carrossel de produtos com setas, que avança sozinho de um em um. */
function Abas({ s, v, Cartao }: { s: Extract<Secao, { tipo: "abas" }>; v: Vitrine; Cartao: (p: CartaoProps) => React.ReactNode }) {
  const lista = useMemo(() => {
    const ids = s.categorias.length ? s.categorias : null;
    return v.produtos.filter((p) => !ids || p.categorias.some((c) => ids.includes(c))).slice(0, Math.max(s.limite || 8, 8));
  }, [s.categorias, s.limite, v.produtos]);
  const caixa = useRef<HTMLDivElement>(null);
  const [pausado, setPausado] = useState(false);

  const mover = useCallback((dir: 1 | -1) => {
    const el = caixa.current?.querySelector("ul");
    const item = el?.firstElementChild as HTMLElement | null;
    if (!el || !item) return;
    const passo = item.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
    const fim = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    if (dir === 1 && fim) el.scrollTo({ left: 0, behavior: "smooth" });
    else if (dir === -1 && el.scrollLeft <= 4) el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    else el.scrollBy({ left: dir * passo, behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (pausado || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => mover(1), PASSO_CARROSSEL_MS);
    return () => clearInterval(t);
  }, [pausado, mover]);

  if (!lista.length) return null;
  return (
    <section className="lj-secao" aria-labelledby={`t-${s.id}`} aria-roledescription="carrossel">
      <div className="lj-cab">
        <h2 id={`t-${s.id}`} className="lj-titulo">
          {s.titulo}
        </h2>
        <div className="lj-setas">
          <button type="button" onClick={() => mover(-1)} aria-label="Produtos anteriores">
            <Icone d="M15 5l-7 7 7 7" />
          </button>
          <button type="button" onClick={() => mover(1)} aria-label="Próximos produtos">
            <Icone d="M9 5l7 7-7 7" />
          </button>
        </div>
      </div>
      <div className={`lj-abas-grade${s.banner ? " com-banner" : ""}`}>
        {s.banner && <CartaoBanner b={s.banner} grande />}
        {/* No celular o Trilho deixa os cartões do mesmo tamanho das "Ofertas da semana" (um por vez, com setas e bolinhas embaixo). */}
        <div
          ref={caixa}
          className="min-w-0"
          onMouseEnter={() => setPausado(true)}
          onMouseLeave={() => setPausado(false)}
          onFocus={() => setPausado(true)}
          onBlur={() => setPausado(false)}
          onTouchStart={() => setPausado(true)}
        >
          <Trilho className="lj-carrossel" rotulo={s.titulo}>
            {lista.map((p) => (
              <li key={p.id} className="flex">
                {Cartao({ p })}
              </li>
            ))}
          </Trilho>
        </div>
      </div>
    </section>
  );
}

function useContagem(fim: string) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    const t0 = requestAnimationFrame(() => setAgora(Date.now()));
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => {
      cancelAnimationFrame(t0);
      clearInterval(t);
    };
  }, []);
  const alvo = new Date(`${fim}T23:59:59-03:00`).getTime();
  if (agora === null || !fim) return null;
  const r = Math.max(0, alvo - agora);
  return { d: Math.floor(r / 864e5), h: Math.floor(r / 36e5) % 24, m: Math.floor(r / 6e4) % 60, s: Math.floor(r / 1e3) % 60, acabou: r === 0 };
}

function Oferta({ s, v, Cartao }: { s: Extract<Secao, { tipo: "oferta" }>; v: Vitrine; Cartao: (p: CartaoProps) => React.ReactNode }) {
  const t = useContagem(s.termina);
  const lista = (s.produtos.length ? s.produtos.map((id) => v.produtos.find((p) => p.id === id)).filter(Boolean) : v.produtos.filter((p) => emPromocao(p))) as ProdutoV[];
  if (!lista.length || t?.acabou) return null;
  return (
    <section id="ofertas" className="lj-secao lj-oferta" aria-labelledby={`t-${s.id}`}>
      <div className="lj-cab">
        <div>
          <h2 id={`t-${s.id}`} className="lj-titulo">
            {s.titulo}
          </h2>
          {s.texto && <p className="lj-sub">{s.texto}</p>}
        </div>
        {t && (
          <div className="lj-relogio" aria-label={`Termina em ${t.d} dias, ${t.h} horas e ${t.m} minutos`}>
            <span>Termina em</span>
            {(
              [
                [t.d, "dias"],
                [t.h, "horas"],
                [t.m, "min"],
                [t.s, "seg"],
              ] as const
            ).map(([n, r]) => (
              <b key={r}>
                {String(n).padStart(2, "0")}
                <small>{r}</small>
              </b>
            ))}
          </div>
        )}
      </div>
      <Trilho className="lj-grade">
        {lista.slice(0, 8).map((p) => (
          <li key={p.id} className="flex">
            {Cartao({ p })}
          </li>
        ))}
      </Trilho>
    </section>
  );
}

/** Destaca em laranja o trecho entre *asteriscos* do título (ou, sem asteriscos, a última palavra). */
function tituloComDestaque(t: string) {
  const m = t.match(/^(.*?)\*(.+)\*(.*)$/);
  if (m)
    return (
      <>
        {m[1]}
        <em>{m[2]}</em>
        {m[3]}
      </>
    );
  const corte = t.lastIndexOf(" ") + 1;
  if (corte <= 0) return t;
  return (
    <>
      {t.slice(0, corte)}
      <em>{t.slice(corte)}</em>
    </>
  );
}

/** Faixa larga em azul-marinho, com até dois botões e imagem de fundo opcional. */
function Faixa({ s }: { s: Extract<Secao, { tipo: "faixa" }> }) {
  const marca = useMarca();
  const zap = marca.contato.whatsapp;
  const insta = marca.redes.instagram;
  const end = marca.contato.endereco;
  const pos = (x0: number, y0: number, x1: number, y1: number) =>
    ({ left: `${(x0 / 1983) * 100}%`, top: `${(y0 / 793) * 100}%`, width: `${((x1 - x0) / 1983) * 100}%`, height: `${((y1 - y0) / 793) * 100}%` }) as React.CSSProperties;
  const botoesArte = [
    end && { id: "visitar", href: linkMapa(end), rotulo: `Ver no mapa: ${end}`, dica: "Ver no mapa", pos: pos(57, 52, 412, 116) },
    zap && { id: "zap", href: linkWhatsapp(zap, "Olá! Quero fazer um pedido na Doce Mix."), rotulo: `Fazer pedido pelo WhatsApp ${zap}`, dica: "Fazer pedido", pos: pos(46, 642, 470, 752) },
    insta && { id: "insta", href: insta, rotulo: "Seguir a Doce Mix no Instagram", dica: "Seguir no Instagram", pos: pos(1442, 630, 1958, 760) },
  ].filter(Boolean) as { id: string; href: string; rotulo: string; dica: string; pos: React.CSSProperties }[];
  return (
    <section className={`lj-secao lj-faixa-larga${s.imagem ? " com-foto" : ""}${s.imagemCelular ? " com-celular" : ""}`} aria-label={s.titulo.replace(/\*/g, "")}>
      <div className="lj-faixa-txt">
        {s.selo && (
          <span className="lj-kicker">
            <b aria-hidden="true" />
            {s.selo}
          </span>
        )}
        <h2>{tituloComDestaque(s.titulo)}</h2>
        {s.texto && <p>{s.texto}</p>}
        <div className="lj-faixa-ctas">
          {s.botao && s.link && (
            <a className="lj-faixa-btn ouro" href={linkAmigavel(s.link)} {...(/^https?:/.test(s.link) ? { target: "_blank", rel: "noopener" } : {})}>
              {s.botao}
              <Icone d="M9 5l7 7-7 7" />
            </a>
          )}
          {s.botao2 && s.link2 && (
            <a className="lj-faixa-btn vidro" href={linkAmigavel(s.link2)} {...(/^https?:/.test(s.link2) ? { target: "_blank", rel: "noopener" } : {})}>
              {s.botao2}
            </a>
          )}
        </div>
      </div>
      {s.imagem &&
        (s.imagemCelular ? (
          <div className="lj-faixa-quadro">
            <img className="lj-faixa-foto" src={s.imagemCelular} alt={s.titulo.replace(/\*/g, "")} loading="lazy" />
            {/* Áreas da arte que viram botões de verdade (posição em % da imagem 1983×793) */}
            {botoesArte.map((b) => (
              <a key={b.id} className={`lj-faixa-alvo lj-alvo-${b.id}`} href={b.href} target="_blank" rel="noopener" aria-label={b.rotulo} style={b.pos}>
                <span className="lj-alvo-dica" aria-hidden="true">
                  {b.dica}
                </span>
                {/* mãozinha "clicando" (anel no toque), para mostrar que a área é um botão */}
                <span className="lj-alvo-mao" aria-hidden="true">
                  <span className="lj-alvo-toque" />
                  <svg viewBox="0 0 24 24">
                    <path d="M10 9.5V4a2 2 0 0 0-4 0v10l-1.6-1.6a2 2 0 0 0-2.8 2.8l3.6 3.6C6.7 20.3 8.4 21.2 11.2 21.2H13a8 8 0 0 0 8-8V11a2 2 0 0 0-4 0v-1a2 2 0 0 0-4 0v-.5a2 2 0 0 0-3-1.7" />
                  </svg>
                </span>
              </a>
            ))}
          </div>
        ) : (
          <img className="lj-faixa-foto" src={s.imagem} alt={s.titulo.replace(/\*/g, "")} loading="lazy" />
        ))}
    </section>
  );
}

const TONS_BENEFICIO: Record<string, string> = { entrega: "manto", pix: "pix", loja: "ouro", whatsapp: "zap" };

function Beneficios({ s }: { s: Extract<Secao, { tipo: "beneficios" }> }) {
  if (!s.itens.length) return null;
  return (
    <section className="lj-secao" aria-label="Por que comprar aqui">
      <ul className="lj-beneficios">
        {s.itens.map((b) => (
          <li key={b.id} data-tom={TONS_BENEFICIO[b.icone] ?? "manto"}>
            <span className="lj-ben-icone">
              <Icone d={ICONES_LOJA[b.icone] ?? ICONES_LOJA.cruz} />
            </span>
            <span className="lj-ben-txt">
              <b>{b.titulo}</b>
              <small>{b.texto}</small>
            </span>
            <span className="lj-ben-marca" aria-hidden="true">
              <Icone d={ICONES_LOJA[b.icone] ?? ICONES_LOJA.cruz} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MaisVendidos({ s, v }: { s: Extract<Secao, { tipo: "mais-vendidos" }>; v: Vitrine }) {
  const lista = [...v.produtos].sort((a, b) => (b.vendas ?? 0) - (a.vendas ?? 0) || Number(b.destaque) - Number(a.destaque)).slice(0, s.limite || 6);
  if (!lista.length) return null;
  return (
    <section id="mais-vendidos" className="lj-secao lj-ancora" aria-labelledby={`t-${s.id}`}>
      <h2 id={`t-${s.id}`} className="lj-titulo">
        {s.titulo}
      </h2>
      <Trilho className="lj-compacta" rotulo="Mais vendidos">
        {lista.map((p) => {
          const pr = precoAtual(p);
          return (
            <li key={p.id}>
              <a href={urlProduto(p.slug)}>
                <span className="lj-compacta-img">{p.imagens[0] && <img src={p.imagens[0]} alt={p.nome} loading="lazy" />}</span>
                <span className="lj-compacta-txt">
                  <b>{p.nome}</b>
                  <span>
                    {pr === null ? "Sob consulta" : emPromocao(p) ? (
                      <>
                        <del>{brl(p.preco!)}</del> {brl(pr)}
                      </>
                    ) : (
                      brl(pr)
                    )}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </Trilho>
    </section>
  );
}

function Depoimentos({ s }: { s: Extract<Secao, { tipo: "depoimentos" }> }) {
  return (
    <section className="lj-secao" aria-labelledby={`t-${s.id}`}>
      <h2 id={`t-${s.id}`} className="lj-titulo">
        {s.titulo}
      </h2>
      <ul className="lj-depoimentos">
        {s.itens.map((d) => (
          <li key={d.id}>
            <blockquote>“{d.texto}”</blockquote>
            <span className="lj-dep-quem">
              {d.foto ? <img src={d.foto} alt="" /> : <span aria-hidden="true">{d.nome.charAt(0)}</span>}
              <span>
                <b>{d.nome}</b>
                {d.cidade && <small>{d.cidade}</small>}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Parceiros({ s }: { s: Extract<Secao, { tipo: "parceiros" }> }) {
  return (
    <section className="lj-secao" aria-labelledby={`t-${s.id}`}>
      <h2 id={`t-${s.id}`} className="lj-titulo">
        {s.titulo}
      </h2>
      <ul className="lj-parceiros">
        {s.itens.map((x) => {
          const conteudo = x.imagem ? <img src={x.imagem} alt={x.nome} loading="lazy" /> : <b>{x.nome}</b>;
          return <li key={x.id}>{x.link ? <a href={x.link} target="_blank" rel="noopener">{conteudo}</a> : conteudo}</li>;
        })}
      </ul>
    </section>
  );
}

function Whatsapp({ s }: { s: Extract<Secao, { tipo: "whatsapp" }> }) {
  return (
    <section className="lj-secao lj-zap" aria-label={s.titulo}>
      <span className="lj-zap-icone">
        <Icone d={ICONES_LOJA.whatsapp} />
      </span>
      <div>
        <h2>{s.titulo}</h2>
        {s.texto && <p>{s.texto}</p>}
      </div>
      {s.link && (
        <a href={s.link} target="_blank" rel="noopener" className="lj-zap-btn">
          {s.botao || "Falar no WhatsApp"}
        </a>
      )}
    </section>
  );
}
