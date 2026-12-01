"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BarraApp } from "@/components/loja/BarraApp";
import { AvisoInstalar, CartaoInstalar } from "@/components/loja/InstalarApp";
import type { ItemMiniCarrinho } from "@/lib/carrinho-cliente";
import type { Vitrine } from "@/lib/loja-dados";
import { brl } from "@/lib/loja-tipos";
import { useRadioAoVivo } from "@/lib/radio";
import { linkTelefone, linkWhatsapp, redesDaMarca } from "@/lib/marca";
import { linkMapa } from "@/lib/seo";
import { urlCategoria, urlProduto } from "@/lib/urls";
import { useMarca } from "./MarcaContexto";

function Icone({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d={d} />
    </svg>
  );
}
const I = {
  pedido: "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
  carrinho: "M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2M9.5 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17.5 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  chat: "M3 5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H8l-4 3v-3H5a2 2 0 0 1-2-2V5zM16 9h3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v2l-3-2h-4a2 2 0 0 1-2-2v-1",
  telefone: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  ajuda: "M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1a4 4 0 0 1-2-2l1-1-1-2z",
  email: "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM22 8l-10 6L2 8",
  relogio: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  usuario: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 12a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM6.5 19.2a6.5 6.5 0 0 1 11 0",
  coracao: "M12 20.5s-7.5-4.7-7.5-10.3a4.3 4.3 0 0 1 7.5-2.8 4.3 4.3 0 0 1 7.5 2.8c0 5.6-7.5 10.3-7.5 10.3z",
  caminhao: "M2 7h12v9H2zM14 10h4.5L21 13v3h-7M6.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  menu: "M4 6h16M4 12h16M4 18h16",
  lupa: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  seta: "M6 9l6 6 6-6",
  loja: "M4 9.5 5.5 4h13L20 9.5M4 9.5h16v10.5H4zM4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M10 20v-5h4v5",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 11v6M12 7.6v.4",
  sacola: "M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8",
  mapa: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  todos: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
};

/** Ícone de cada categoria (por nome), no mesmo traço fino dos demais. */
const ICONE_CATEGORIA: Record<string, string> = {
  sorvetes: "M8 10a4 4 0 0 1 8 0M7 10h10l-5 11zM9.6 6.4a2.4 2.4 0 0 1 4.8 0",
  doces: "M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0M8 12 4 8.8v6.4zM16 12l4-3.2v6.4z",
  balas: "M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12M12 15v6M9.2 8.6a3 3 0 0 1 5.6 1.4",
  bebidas: "M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3zM8 13h8",
  chocolates: "M6 3h12v18H6zM6 9h12M6 15h12M12 3v18",
  salgadinhos: "M6 4h12l-1 3 1 13H6l1-13zM9 12c1 1 2 1 3 0s2-1 3 0",
  pastilhas: "M3.5 12a4 4 0 0 1 4-4h9a4 4 0 0 1 0 8h-9a4 4 0 0 1-4-4zM12 8v8",
  chicletes: "M4.5 8.5 16 4.2l3.5 11.3L8 19.8zM8.6 7l3.6 11.4",
  mercearia: "M4 9h16l-1.5 10a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1zM8 9l3-5M16 9l-3-5M9.5 13v3.5M14.5 13v3.5",
};
const iconeCategoria = (slug: string) => ICONE_CATEGORIA[slug] ?? I.todos;


type Props = {
  v: Vitrine | null;
  cat: string;
  buscar: (texto: string, cat: string) => void;
  qtd: number;
  total: number;
  abrirCarrinho?: () => void;
  itensCarrinho?: ItemMiniCarrinho[];
  removerDoCarrinho?: (produtoId: string, variacaoId?: string) => void;
  naHome?: boolean;
};

/** Cabeçalho da loja: faixa de links, logo + busca + Central de Atendimento + Conta + carrinho e menu de categorias. */
export function Cabecalho({
  v,
  cat,
  buscar,
  qtd,
  total,
  abrirCarrinho,
  itensCarrinho = [],
  removerDoCarrinho,
  naHome = true,
}: Props) {
  const [texto, setTexto] = useState("");
  const [menu, setMenu] = useState(false);
  const [rolado, setRolado] = useState(false);
  const [catsAbertas, setCatsAbertas] = useState(false);
  const [atendFixo, setAtendFixo] = useState(false);
  const [atendHover, setAtendHover] = useState(false);
  const [contaFixo, setContaFixo] = useState(false);
  const [contaHover, setContaHover] = useState(false);
  const [cartHover, setCartHover] = useState(false);
  const [gaveta, setGaveta] = useState(false);
  const [saudacao, setSaudacao] = useState("Olá");
  const [clienteNome, setClienteNome] = useState<string | null>(null);
  const [clienteFoto, setClienteFoto] = useState<string | null>(null);
  const marca = useMarca();
  // "Fale conosco" já tem link fixo: não repete o da marca
  const linksTopo = marca.topo.links.filter((l) => !/fale-conosco/.test(l.link));
  const c = marca.contato;
  const redes = redesDaMarca(marca);
  const radioLigado = marca.radio.ativo && !!marca.radio.stream;
  const { status: radioStatus, alternar: alternarRadio } = useRadioAoVivo(marca.radio.stream);
  const msgAtendimento = `Olá! Preciso de atendimento sobre a loja ${marca.nome}.`;

  const atend = atendFixo || atendHover;
  const conta = contaFixo || contaHover;
  const headerRef = useRef<HTMLElement>(null);
  const caixaMenu = useRef<HTMLDivElement>(null);
  const caixaAtend = useRef<HTMLDivElement>(null);
  const caixaConta = useRef<HTMLDivElement>(null);
  const caixaCart = useRef<HTMLDivElement>(null);

  const categorias = v ? v.categorias.filter((c) => v.produtos.some((p) => p.categorias.includes(c.id))) : [];
  const temOferta = v?.config.secoes.some((s) => s.tipo === "oferta") && v.produtos.some((p) => p.precoPromo !== null && p.precoPromo !== undefined && p.preco !== null && p.precoPromo < p.preco);
  const temMaisVendidos = v?.config.secoes.some((s) => s.tipo === "mais-vendidos");

  const fecharAtend = () => {
    setAtendFixo(false);
    setAtendHover(false);
  };
  const fecharConta = () => {
    setContaFixo(false);
    setContaHover(false);
  };
  // Aba "Retirar" (celular): compre online e retire na loja
  const [retira, setRetira] = useState(false);
  useEffect(() => {
    if (!retira) return;
    const fora = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".lc-retira-aba")) setRetira(false);
    };
    addEventListener("pointerdown", fora);
    return () => removeEventListener("pointerdown", fora);
  }, [retira]);

  useEffect(() => {
    fetch("/api/conta", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.cliente?.nome) setClienteNome(String(j.cliente.nome).split(" ")[0]);
        if (j?.cliente?.foto) setClienteFoto(String(j.cliente.foto));
      })
      .catch(() => {});
  }, []);

  // Detecta rolagem com histerese para ocultar a faixa de categorias e exibir o ícone de 3 barrinhas sem tremor
  useEffect(() => {
    const aoRolar = () => {
      const y = window.scrollY;
      setRolado((atual) => {
        if (!atual && y > 120) return true;
        if (atual && y < 35) {
          setCatsAbertas(false);
          return false;
        }
        return atual;
      });
    };
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  // Fecha menus suspensos ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!menu && !catsAbertas && !atend && !conta && !cartHover) return;
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (menu && !caixaMenu.current?.contains(alvo)) setMenu(false);
      if (catsAbertas && !headerRef.current?.contains(alvo)) setCatsAbertas(false);
      if (atend && !caixaAtend.current?.contains(alvo)) fecharAtend();
      if (conta && !caixaConta.current?.contains(alvo)) fecharConta();
      if (cartHover && !caixaCart.current?.contains(alvo)) setCartHover(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        setCatsAbertas(false);
        fecharAtend();
        fecharConta();
        setCartHover(false);
      }
    };
    addEventListener("pointerdown", fora);
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("pointerdown", fora);
      removeEventListener("keydown", esc);
    };
  }, [menu, catsAbertas, atend, conta, cartHover]);

  useEffect(() => {
    if (!gaveta) return;
    const h = new Date().getHours();
    setSaudacao(h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite");
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setGaveta(false);
    document.documentElement.classList.add("ba-travado");
    addEventListener("keydown", esc);
    return () => {
      document.documentElement.classList.remove("ba-travado");
      removeEventListener("keydown", esc);
    };
  }, [gaveta]);

  async function sairDaConta() {
    await fetch("/api/conta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao: "sair" }),
    });
    setClienteNome(null);
    setClienteFoto(null);
    fecharConta();
    if (!naHome) location.reload();
  }

  return (
    <>
      {/* Faixa de cima */}
      <div className="lc-topo">
        <div className="max-w-site lc-topo-in">
          <nav aria-label="Links rápidos" className="lc-links">
            <Link href="/rastrear/">
              <Icone d={I.pedido} />
              Acompanhar pedido
            </Link>
            {linksTopo.map((l) => (
              <a key={l.nome + l.link} href={l.link} {...(/^https?:/.test(l.link) ? { target: "_blank", rel: "noopener" } : {})}>
                {l.nome}
              </a>
            ))}
            <Link href="/fale-conosco/">Fale conosco</Link>
          </nav>
          {redes.length > 0 && (
          <div className="lc-redes">
            {marca.topo.textoRedes && <span>{marca.topo.textoRedes}</span>}
            <ul>
              {redes.map((r) => (
                <li key={r.nome}>
                  <a href={r.href} target="_blank" rel="noopener" aria-label={r.nome} title={r.nome}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      {r.d.map((d) => (
                        <path key={d} d={d} />
                      ))}
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          )}
        </div>
      </div>

      {/* Cabeçalho fixo no topo */}
      <header
        ref={headerRef}
        className={`lc${rolado ? " rolado" : ""}${catsAbertas ? " cats-abertas" : ""}`}
      >
        {/* Logo, busca, atendimento, conta e carrinho */}
        <div className="lc-meio">
          <div className="max-w-site lc-meio-in">
            <Link href="/" className="lc-marca" aria-label={`${marca.nome}, início`}>
              {marca.logo.tipo === "imagem" && marca.logo.imagem ? (
                <img className="lc-marca-img" src={marca.logo.imagem} alt={marca.nome} width={marca.logo.altura || 44} height={marca.logo.altura || 44} fetchPriority="high" style={{ "--logo-h": `${marca.logo.altura || 44}px` } as React.CSSProperties} />
              ) : (
                <span className="lc-marca-txt">
                  {marca.logo.texto}
                  {marca.logo.destaque && <em className="lc-marca-s">{marca.logo.destaque}</em>}
                </span>
              )}
            </Link>

            <div className="lc-busca-wrap">
              {rolado && (
                <button
                  type="button"
                  className={`lc-hamb${catsAbertas ? " ativo" : ""}`}
                  aria-label={catsAbertas ? "Ocultar faixa de categorias" : "Mostrar faixa de categorias"}
                  aria-expanded={catsAbertas}
                  aria-controls="lc-faixa-categorias"
                  title={catsAbertas ? "Ocultar categorias" : "Mostrar categorias"}
                  onClick={() => {
                    setCatsAbertas((aberto) => !aberto);
                    setMenu(false);
                    fecharAtend();
                    fecharConta();
                    setCartHover(false);
                  }}
                >
                  <span aria-hidden="true" />
                  <span aria-hidden="true" />
                  <span aria-hidden="true" />
                </button>
              )}

              <form
                className="lc-busca"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  buscar(texto, "");
                }}
              >
                <input
                  type="search"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  placeholder="Digite o que você procura"
                  aria-label="Buscar produtos"
                />
                <button type="submit" aria-label="Buscar">
                  <Icone d={I.lupa} />
                </button>
              </form>

              <button
                type="button"
                className="lc-hamb lc-hamb-m"
                aria-label="Abrir menu de categorias"
                aria-expanded={gaveta}
                aria-controls="lc-gaveta"
                onClick={() => setGaveta(true)}
              >
                <span aria-hidden="true" />
                <span aria-hidden="true" />
                <span aria-hidden="true" />
              </button>
            </div>

          <div className="lc-acoes">
            {/* Central de Atendimento */}
            <div
              className="lc-atend"
              ref={caixaAtend}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") {
                  setAtendHover(true);
                  setMenu(false);
                  fecharConta();
                  setCartHover(false);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setAtendHover(false);
              }}
            >
              <button
                type="button"
                className={`lc-acao lc-atend-btn${atend ? " aberto" : ""}`}
                aria-expanded={atend}
                aria-controls="lc-atend-painel"
                onClick={() => {
                  if (atendFixo) fecharAtend();
                  else setAtendFixo(true);
                  setMenu(false);
                  fecharConta();
                }}
              >
                <Icone d={I.chat} />
                <em className="lc-tab">Atendimento</em>
                <span>
                  <small>Central de</small>
                  <b>
                    Atendimento
                    <Icone d={I.seta} />
                  </b>
                </span>
              </button>
              {atend && (
                <div id="lc-atend-painel" className="lc-atend-painel" role="region" aria-label="Central de Atendimento">
                  {c.telefone && (
                    <div className="lc-atend-bloco">
                      <div className="lc-atend-tit">
                        <Icone d={I.telefone} />
                        <span>Telefone:</span>
                      </div>
                      <div className="lc-atend-lista">
                        <a className="lc-atend-linha" href={linkTelefone(c.telefone)}>
                          <span>{c.telefone}</span>
                          {c.local && <em className="lc-atend-tag">{c.local}</em>}
                        </a>
                      </div>
                    </div>
                  )}
                  {(c.whatsapp || c.whatsapp2) && (
                    <div className="lc-atend-bloco">
                      <div className="lc-atend-tit">
                        <Icone d={I.ajuda} />
                        <span>Whatsapp:</span>
                      </div>
                      <div className="lc-atend-lista">
                        {[c.whatsapp, c.whatsapp2].filter(Boolean).map((n, i, l) => (
                          <a key={n} className="lc-atend-linha" href={linkWhatsapp(n, msgAtendimento)} target="_blank" rel="noopener">
                            <span>{n}</span>
                            {l.length > 1 && <em className="lc-atend-tag">WhatsApp {i + 1}</em>}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                  {c.email && (
                    <div className="lc-atend-bloco">
                      <div className="lc-atend-tit">
                        <Icone d={I.email} />
                        <span>E-mail:</span>
                      </div>
                      <a className="lc-atend-linha" href={`mailto:${c.email}`}>
                        {c.email}
                      </a>
                    </div>
                  )}
                  {c.horario && (
                    <div className="lc-atend-bloco">
                      <div className="lc-atend-tit lc-atend-tit-sm">
                        <Icone d={I.relogio} />
                        <span>Horário de atendimento</span>
                      </div>
                      <p className="lc-atend-hor">{c.horario}</p>
                    </div>
                  )}
                  {!c.telefone && !c.whatsapp && !c.whatsapp2 && !c.email && (
                    <div className="lc-atend-bloco">
                      <Link className="lc-atend-linha" href="/fale-conosco/" onClick={fecharAtend}>
                        Fale conosco
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Celular: compre online e retire na loja (mesmo estilo da aba Atendimento) */}
            <div className="lc-retira-aba">
              <button
                type="button"
                className={`lc-acao lc-retira-btn${retira ? " aberto" : ""}`}
                aria-expanded={retira}
                aria-controls="lc-retira-painel"
                onClick={() => {
                  setRetira((r) => !r);
                  fecharAtend();
                  fecharConta();
                }}
              >
                <Icone d={I.loja} />
                <em className="lc-tab">Retirar</em>
              </button>
              {retira && (
                <div id="lc-retira-painel" className="lc-retira-painel" role="region" aria-label="Compre online e retire na loja">
                  <span className="lc-retira-ic" aria-hidden="true">
                    <Icone d={I.loja} />
                  </span>
                  <b>Compre online e retire na loja</b>
                  <p>Escolha no site, pague com Pix e retire grátis{marca.contato.endereco ? ` na ${marca.contato.endereco.split(" - ")[0]}` : " na loja"}, sem fila.</p>
                  <div className="lc-retira-acoes">
                    <Link href="/produtos/" className="lc-retira-pri" onClick={() => setRetira(false)}>
                      Ver produtos
                    </Link>
                    {marca.contato.endereco && (
                      <a href={linkMapa(marca.contato.endereco)} target="_blank" rel="noopener" onClick={() => setRetira(false)}>
                        <Icone d={I.mapa} />
                        Como chegar
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Bem-vindo(a) / Entrar ou Cadastrar */}
            <div
              className="lc-conta"
              ref={caixaConta}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") {
                  setContaHover(true);
                  setMenu(false);
                  fecharAtend();
                  setCartHover(false);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setContaHover(false);
              }}
            >
              <button
                type="button"
                className={`lc-acao lc-conta-btn${conta ? " aberto" : ""}`}
                aria-expanded={conta}
                aria-controls="lc-conta-painel"
                onClick={() => {
                  if (contaFixo) fecharConta();
                  else setContaFixo(true);
                  setMenu(false);
                  fecharAtend();
                }}
              >
                <Icone d={I.usuario} />
                <em className="lc-tab">{clienteNome ? clienteNome.split(" ")[0] : "Entrar"}</em>
                <span>
                  <small>{clienteNome ? "Olá," : "Bem-vindo(a)"}</small>
                  <b>
                    {clienteNome ? (
                      clienteNome
                    ) : (
                      <>
                        Entrar <i className="lc-conta-ou">ou</i> Cadastrar
                      </>
                    )}
                    <Icone d={I.seta} />
                  </b>
                </span>
              </button>
              {conta && (
                <div id="lc-conta-painel" className="lc-conta-painel" role="region" aria-label="Menu da conta">
                  <div className="lc-conta-topo">
                    <span className="lc-conta-avatar" aria-hidden="true">
                      {clienteFoto ? (
                        <img src={clienteFoto} alt="" referrerPolicy="no-referrer" />
                      ) : (
                        <svg viewBox="0 0 24 24">
                          <circle cx="12" cy="8.5" r="4" fill="currentColor" stroke="none" />
                          <path d="M4.5 20c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5" fill="currentColor" stroke="none" />
                        </svg>
                      )}
                    </span>
                    <p>
                      Olá, <strong>{clienteNome ?? "visitante"}</strong>
                    </p>
                  </div>
                  <nav className="lc-conta-menu" aria-label="Atalhos da conta">
                    <Link href="/conta/" onClick={fecharConta}>
                      <Icone d={I.usuario} />
                      <span>Minha Conta</span>
                    </Link>
                    <Link href="/conta/?aba=pedidos" onClick={fecharConta}>
                      <Icone d={I.pedido} />
                      <span>Meus Pedidos</span>
                    </Link>
                    <Link href="/conta/?aba=desejos" onClick={fecharConta}>
                      <Icone d={I.coracao} />
                      <span>Desejos</span>
                    </Link>
                    <Link href="/rastrear/" onClick={fecharConta}>
                      <Icone d={I.caminhao} />
                      <span>Rastrear Pedido</span>
                    </Link>
                    {clienteNome && (
                      <button type="button" className="lc-conta-sair" onClick={sairDaConta}>
                        Sair da conta
                      </button>
                    )}
                  </nav>
                </div>
              )}
            </div>

            {/* Carrinho + mini-carrinho ao passar o mouse */}
            <div
              className="lc-cart-wrap"
              ref={caixaCart}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") {
                  setCartHover(true);
                  setMenu(false);
                  fecharAtend();
                  fecharConta();
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setCartHover(false);
              }}
            >
              <Link
                href="/carrinho/"
                className={`lc-acao lc-carrinho${cartHover ? " aberto" : ""}`}
                onClick={() => setCartHover(false)}
                aria-label={`Meu carrinho: ${qtd} ${qtd === 1 ? "item" : "itens"}, ${brl(total)}`}
              >
                <span className="lc-carrinho-ic">
                  <Icone d={I.carrinho} />
                  <i>{qtd}</i>
                </span>
                <span>
                  <small>Meu carrinho</small>
                  <b>{brl(total)}</b>
                </span>
              </Link>

              {cartHover && (
                <div className="lc-cart-painel" role="region" aria-label="Resumo do carrinho">
                  {itensCarrinho.length === 0 ? (
                    <div className="lc-cart-vazio">
                      <p>Seu carrinho está vazio.</p>
                      <Link href="/produtos/" className="lc-cart-cta" onClick={() => setCartHover(false)}>
                        Ver produtos
                      </Link>
                    </div>
                  ) : (
                    <>
                      <ul className="lc-cart-lista">
                        {itensCarrinho.map((item) => (
                          <li key={item.produtoId + (item.variacaoId ?? "")} className="lc-cart-item">
                            <Link href={urlProduto(item.slug)} className="lc-cart-thumb" onClick={() => setCartHover(false)}>
                              {item.imagem ? (
                                <img src={item.imagem} alt={item.nome} />
                              ) : (
                                <span className="lc-cart-thumb-vazio" />
                              )}
                            </Link>
                            <div className="lc-cart-info">
                              <Link href={urlProduto(item.slug)} className="lc-cart-nome" onClick={() => setCartHover(false)}>
                                {item.nome}
                              </Link>
                              {(item.detalhe || item.qtd > 1) && (
                                <small className="lc-cart-det">
                                  {item.qtd > 1 ? `${item.qtd}×` : ""}
                                  {item.qtd > 1 && item.detalhe ? " · " : ""}
                                  {item.detalhe ?? ""}
                                </small>
                              )}
                            </div>
                            <div className="lc-cart-dir">
                              <span className="lc-cart-preco">
                                {item.preco !== null ? brl(item.preco * item.qtd) : "Sob consulta"}
                              </span>
                              {removerDoCarrinho && (
                                <button
                                  type="button"
                                  className="lc-cart-rem"
                                  title="Remover item"
                                  aria-label={`Remover ${item.nome}`}
                                  onClick={() => removerDoCarrinho(item.produtoId, item.variacaoId)}
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                      <div className="lc-cart-resumo">
                        <span>
                          {qtd} {qtd === 1 ? "produto" : "produtos"} no carrinho
                        </span>
                        <span>
                          Total: <strong>{brl(total)}</strong>
                        </span>
                      </div>
                      <Link href="/carrinho/" className="lc-cart-cta" onClick={() => setCartHover(false)}>
                        Ir para o carrinho
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Menu / Faixa de categorias */}
      <div id="lc-faixa-categorias" className="lc-menu">
        <div className="max-w-site lc-menu-in">
          <div className="lc-todas" ref={caixaMenu}>
            <button
              type="button"
              aria-expanded={menu}
              aria-controls="lc-cats"
              onClick={() => {
                setMenu((m) => !m);
                fecharAtend();
                fecharConta();
              }}
            >
              <Icone d={I.menu} />
              Todas as categorias
            </button>
            {menu && (
              <ul id="lc-cats" className="lc-cats">
                <li>
                  <a href="/produtos/" aria-current={!cat ? "true" : undefined} onClick={() => { setMenu(false); setCatsAbertas(false); }}>
                    Todos os produtos
                  </a>
                </li>
                {categorias.map((c) => (
                  <li key={c.id}>
                    <a href={urlCategoria(c.slug || c.id)} aria-current={cat === c.id ? "true" : undefined} onClick={() => { setMenu(false); setCatsAbertas(false); }}>
                      {c.nome}
                      <small>{v!.produtos.filter((p) => p.categorias.includes(c.id)).length}</small>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <nav className="lc-nav" aria-label="Seções da loja">
            <a href="/" onClick={() => setCatsAbertas(false)}>Início</a>
            <a href="/produtos/" onClick={() => setCatsAbertas(false)}>Produtos</a>
            {categorias.slice(0, 3).map((c) => (
              <a key={c.id} href={urlCategoria(c.slug || c.id)} onClick={() => setCatsAbertas(false)}>
                {c.nome}
              </a>
            ))}
            {temOferta && (
              <a href="/ofertas/" onClick={() => setCatsAbertas(false)}>
                Ofertas
              </a>
            )}
            {temMaisVendidos && (
              <a href="/mais-vendidos/" onClick={() => setCatsAbertas(false)}>
                Mais vendidos
              </a>
            )}
          </nav>
          {radioLigado && (
          <button
            type="button"
            onClick={alternarRadio}
            className={`lc-radio-btn${radioStatus === "tocando" ? " tocando" : ""}`}
            aria-pressed={radioStatus === "tocando"}
            aria-label={radioStatus === "tocando" ? `Pausar ${marca.radio.nome}` : `Ouvir ${marca.radio.nome}`}
          >
            {radioStatus === "tocando" ? (
              <span className="lc-radio-eq" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
            ) : (
              <svg className="lc-radio-play" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5.5v13l10.5-6.5z" />
              </svg>
            )}
            <span>
              {radioStatus === "conectando" ? "Conectando…" : radioStatus === "tocando" ? "Tocando" : "Ouvir ao vivo"}
            </span>
          </button>
          )}
        </div>
      </div>
    </header>

    {/* Celular: menu lateral com categorias (e o áudio ao vivo, se ligado na marca) */}
    {gaveta && <button type="button" className="lc-gaveta-veu" aria-label="Fechar menu" onClick={() => setGaveta(false)} />}
    <aside id="lc-gaveta" className={`lc-gaveta${gaveta ? " aberta" : ""}`} aria-label="Menu da loja" aria-hidden={!gaveta} inert={!gaveta}>
      <div className="lg-topo">
        <img className="lg-logo" src={marca.logo.imagem || "/marca/logo.png"} alt="" width={44} height={44} />
        <div>
          <small>{saudacao}{clienteNome ? `, ${clienteNome.split(" ")[0]}` : ""}</small>
          <b>O que você procura hoje?</b>
        </div>
        <button type="button" className="lg-fechar" aria-label="Fechar menu" onClick={() => setGaveta(false)}>
          <Icone d="M6 6l12 12M18 6 6 18" />
        </button>
      </div>

      <Link href="/conta/" className="lg-conta" onClick={() => setGaveta(false)} style={{ "--i": 0 } as React.CSSProperties}>
        <span className="lg-ic lg-ic-azul">
          <Icone d={I.usuario} />
        </span>
        <span className="lg-txt">
          <b>{clienteNome ? `Olá, ${clienteNome.split(" ")[0]}` : "Entrar ou cadastrar"}</b>
          <small>{clienteNome ? "Minha conta, pedidos e favoritos" : "Acompanhe seus pedidos e compre mais rápido"}</small>
        </span>
        <Icone d="m9 6 6 6-6 6" className="lg-chev" />
      </Link>

      <a className="lg-retira" href={marca.contato.endereco ? linkMapa(marca.contato.endereco) : "/como-comprar/"} target="_blank" rel="noopener" style={{ "--i": 1 } as React.CSSProperties}>
        <span className="lg-ic lg-ic-laranja">
          <Icone d={I.loja} />
        </span>
        <span className="lg-txt">
          <b>Compre online e retire na loja</b>
          <small>Grátis · {marca.contato.endereco ? marca.contato.endereco.split(" - ")[0] : "na loja"}</small>
        </span>
        <span className="lg-retira-mapa">
          <Icone d={I.mapa} />
          Mapa
        </span>
      </a>

      {radioLigado && (
      <button
        type="button"
        onClick={alternarRadio}
        className={`lg-radio${radioStatus === "tocando" ? " tocando" : ""}`}
        aria-pressed={radioStatus === "tocando"}
        style={{ "--i": 0 } as React.CSSProperties}
      >
        <span className="lg-radio-txt">
          <em><i aria-hidden="true" />Ao vivo</em>
          <b>{marca.radio.nome}</b>
          <small>{radioStatus === "conectando" ? "Conectando…" : radioStatus === "tocando" ? "Tocando agora" : "Toque para ouvir"}</small>
        </span>
        <span className="lg-radio-play" aria-hidden="true">
          {radioStatus === "tocando" ? (
            <span className="lc-radio-eq">
              <i />
              <i />
              <i />
              <i />
            </span>
          ) : (
            <svg viewBox="0 0 24 24">
              <path d="M8 5.5v13l10.5-6.5z" />
            </svg>
          )}
        </span>
      </button>
      )}

      <p className="lg-tit">Categorias</p>
      <ul className="lg-cats">
        {categorias.map((c, i) => (
          <li key={c.id} style={{ "--i": i + 1 } as React.CSSProperties}>
            <a href={urlCategoria(c.slug || c.id)} aria-current={cat === c.id ? "true" : undefined} onClick={() => setGaveta(false)}>
              <span className="lg-ic">
                <Icone d={iconeCategoria(c.slug || c.id)} />
              </span>
              <span className="lg-txt">
                <b>{c.nome}</b>
                <small>{v ? v.produtos.filter((p) => p.categorias.includes(c.id)).length : 0} produtos</small>
              </span>
              <Icone d="m9 6 6 6-6 6" className="lg-chev" />
            </a>
          </li>
        ))}
      </ul>

      <div className="lg-chips" style={{ "--i": categorias.length + 1 } as React.CSSProperties}>
        <a href="/produtos/" onClick={() => setGaveta(false)}>Todos</a>
        {temOferta && <a href="/ofertas/" onClick={() => setGaveta(false)}>Ofertas</a>}
        {temMaisVendidos && <a href="/mais-vendidos/" onClick={() => setGaveta(false)}>Mais vendidos</a>}
      </div>

      <p className="lg-tit">Ajuda</p>
      <nav className="lg-atalhos" aria-label="Ajuda" style={{ "--i": categorias.length + 2 } as React.CSSProperties}>
        <Link href="/rastrear/" onClick={() => setGaveta(false)}>
          <span className="lg-ic"><Icone d={I.caminhao} /></span>
          <span className="lg-txt"><b>Acompanhar pedido</b></span>
          <Icone d="m9 6 6 6-6 6" className="lg-chev" />
        </Link>
        {marca.contato.whatsapp && (
          <a href={linkWhatsapp(marca.contato.whatsapp, "Olá! Vim pelo app da Doce Mix.")} target="_blank" rel="noopener">
            <span className="lg-ic lg-ic-verde"><Icone d={I.ajuda} /></span>
            <span className="lg-txt"><b>Falar no WhatsApp</b><small>{marca.contato.whatsapp}</small></span>
            <Icone d="m9 6 6 6-6 6" className="lg-chev" />
          </a>
        )}
        <Link href="/como-comprar/" onClick={() => setGaveta(false)}>
          <span className="lg-ic"><Icone d={I.sacola} /></span>
          <span className="lg-txt"><b>Como comprar</b></span>
          <Icone d="m9 6 6 6-6 6" className="lg-chev" />
        </Link>
        <Link href="/fale-conosco/" onClick={() => setGaveta(false)}>
          <span className="lg-ic"><Icone d={I.chat} /></span>
          <span className="lg-txt"><b>Fale conosco</b></span>
          <Icone d="m9 6 6 6-6 6" className="lg-chev" />
        </Link>
        {linksTopo.map((l) => (
          <a key={l.nome + l.link} href={l.link} onClick={() => setGaveta(false)}>
            <span className="lg-ic"><Icone d={I.info} /></span>
            <span className="lg-txt"><b>{l.nome}</b></span>
            <Icone d="m9 6 6 6-6 6" className="lg-chev" />
          </a>
        ))}
      </nav>

      <CartaoInstalar />

      <ul className="lg-redes" style={{ "--i": categorias.length + 3 } as React.CSSProperties}>
        {redes.map((r) => (
          <li key={r.nome}>
            <a href={r.href} target="_blank" rel="noopener" aria-label={r.nome}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {r.d.map((d) => (
                  <path key={d} d={d} />
                ))}
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </aside>

    <AvisoInstalar />
    <BarraApp
      categorias={categorias.map((c) => {
        const deles = v!.produtos.filter((p) => p.categorias.includes(c.id));
        return { ...c, qtd: deles.length, foto: c.imagem || deles[0]?.imagens[0] };
      })}
      clienteNome={clienteNome}
      temOferta={!!temOferta}
      temMaisVendidos={!!temMaisVendidos}
    />
    </>
  );
}
