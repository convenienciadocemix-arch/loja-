"use client";

import { QrPix } from "./QrPix";
import Link from "next/link";
import { Trilho } from "@/components/loja/Trilho";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EVENTO_CARRINHO, resolverItensCarrinho, salvarCarrinhoLocal } from "@/lib/carrinho-cliente";
import { brl, type Calculo, emPromocao, type LinhaCarrinho, precoAtual, soDigitos, ufDoCep } from "@/lib/loja-tipos";
import type { Vitrine } from "@/lib/loja-dados";
import { buscarLoja } from "@/lib/loja-viva";
import { linkAmigavel, urlProduto } from "@/lib/urls";
import { Cabecalho } from "./Cabecalho";
import { useMarca } from "./MarcaContexto";
import { CartaoBanner, SecoesLoja } from "./SecoesLoja";

type ProdutoV = Vitrine["produtos"][number];
type Linha = LinhaCarrinho;

const CHAVE = "cc-carrinho-v2";
const CHAVE_DADOS = "cc-loja-cliente";

function lerJson<T>(k: string, padrao: T): T {
  try {
    return { ...padrao, ...JSON.parse(localStorage.getItem(k) ?? "null") } as T;
  } catch {
    return padrao;
  }
}
function gravar(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* navegação privada */
  }
}

const estoqueVisivel = (p: ProdutoV, v?: ProdutoV["variacoes"][number]) => {
  const e = v?.estoque ?? (p.gerenciarEstoque ? p.estoque : null);
  return typeof e === "number" ? e : null;
};
const esgotado = (p: ProdutoV, v?: ProdutoV["variacoes"][number]) => {
  const e = estoqueVisivel(p, v);
  if (e !== null) return e <= 0 && !p.permitirEncomenda;
  return p.situacao === "esgotado";
};

type Cliente = { nome: string; email: string; telefone: string; cpf: string; cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string };
const CLIENTE: Cliente = { nome: "", email: "", telefone: "", cpf: "", cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "" };

type Resultado = {
  pedido: { numero: number; chave: string; total: number; statusNome: string; statusTexto: string; itens: { nome: string; detalhe?: string; qtd: number; preco: number | null }[]; temSobConsulta: boolean; pagamento: string; metodo: string; rastreio?: { codigo: string; transportadora: string }; notas: { texto: string; em: string }[] };
  whatsapp: string;
  pix?: { codigo: string; qr: string; instrucoes: string };
  transferencia?: { dados: string; instrucoes: string };
  cartao?: { link: string; instrucoes: string };
};

const DESTAQUES_NA_VITRINE = 3;

/** Página inicial da loja: catálogo do painel, carrinho, frete pelo CEP, cupom e finalização com Pix, cartão ou WhatsApp. */
export function LojaApp({ inicial }: { inicial?: Vitrine }) {
  const marca = useMarca();
  const [v, setV] = useState<Vitrine | null>(inicial ?? null);
  const [erroCarga, setErroCarga] = useState(false);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [aberto, setAberto] = useState(false);
  const [acompanhar, setAcompanhar] = useState<Resultado | null>(null);

  useEffect(() => {
    // Sempre troca os dados do build pelos dados ao vivo do servidor
    buscarLoja().then((d) => (d ? setV(d) : !inicial && setErroCarga(true)));
    queueMicrotask(() => {
      try {
        setLinhas(JSON.parse(localStorage.getItem(CHAVE) ?? "[]"));
      } catch {
        /* nada */
      }
    });
    // Acompanhar pedido, busca (vai para /produtos) ou abrir carrinho
    const q = new URLSearchParams(location.search);
    if (q.get("busca")) location.replace(`/produtos/?busca=${encodeURIComponent(q.get("busca")!)}`);
    if (q.get("carrinho") === "1") setAberto(true);
    if (q.get("pedido") && q.get("chave"))
      fetch(`/api/loja/pedido?n=${q.get("pedido")}&chave=${encodeURIComponent(q.get("chave")!)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => j && setAcompanhar(j));
  }, []);

  // Endereços antigos com âncora (/#cat-livros, /#slug-do-produto…) vão direto para o endereço amigável
  useEffect(() => {
    if (location.hash.length > 1) location.replace(linkAmigavel(location.hash));
  }, []);

  const mudarLinhas = useCallback((f: (l: Linha[]) => Linha[]) => {
    setLinhas((l) => {
      const n = f(l).filter((x) => x.qtd > 0);
      salvarCarrinhoLocal(n);
      return n;
    });
  }, []);

  useEffect(() => {
    const sinc = () => {
      try {
        setLinhas(JSON.parse(localStorage.getItem(CHAVE) ?? "[]"));
      } catch {
        /* nada */
      }
    };
    window.addEventListener(EVENTO_CARRINHO, sinc);
    window.addEventListener("storage", sinc);
    return () => {
      window.removeEventListener(EVENTO_CARRINHO, sinc);
      window.removeEventListener("storage", sinc);
    };
  }, []);

  const destaques = useMemo(() => {
    if (!v) return [];
    return [...v.produtos].sort((a, b) => Number(b.destaque) - Number(a.destaque) || (b.vendas ?? 0) - (a.vendas ?? 0) || (a.ordem ?? 0) - (b.ordem ?? 0)).slice(0, DESTAQUES_NA_VITRINE);
  }, [v]);

  const itensMini = useMemo(() => resolverItensCarrinho(v, linhas), [v, linhas]);
  const qtdNoCarrinho = linhas.reduce((s, l) => s + l.qtd, 0);
  const totalRapido = useMemo(() => itensMini.reduce((s, it) => s + (it.preco ?? 0) * it.qtd, 0), [itensMini]);

  const removerDoCarrinho = useCallback(
    (produtoId: string, variacaoId?: string) => {
      mudarLinhas((l) => l.filter((x) => !(x.produtoId === produtoId && x.variacaoId === variacaoId)));
    },
    [mudarLinhas],
  );

  const buscar = (texto: string, c: string) => {
    const q = new URLSearchParams();
    if (texto.trim()) q.set("busca", texto.trim());
    if (c) q.set("cat", c);
    location.assign(`/produtos${q.size ? `?${q}` : ""}`);
  };
  const cabecalho = (
    <Cabecalho
      v={v}
      cat=""
      buscar={buscar}
      qtd={qtdNoCarrinho}
      total={totalRapido}
      itensCarrinho={itensMini}
      removerDoCarrinho={removerDoCarrinho}
      abrirCarrinho={() => setAberto(true)}
    />
  );

  if (erroCarga || !v)
    return (
      <>
        {cabecalho}
        <main className="max-w-site lj-pagina">
          {erroCarga ? (
            <p className="lj-aviso">Não foi possível carregar a loja agora. Tente de novo em instantes ou fale com a equipe pelo WhatsApp.</p>
          ) : (
            <div className="lj-carregando" aria-busy="true">Carregando os produtos…</div>
          )}
        </main>
      </>
    );


  return (
    <>
    {cabecalho}
    <main id="topo" className="max-w-site lj-pagina lj">
      <h1 className="sr-only">{marca.nome}: doces, sorvetes, chocolates, salgadinhos e bebidas no Jardim São João, Francisco Morato</h1>
      {acompanhar && <Acompanhar r={acompanhar} fechar={() => setAcompanhar(null)} />}
      {v.config.avisoLoja && <p className="lj-faixa">{v.config.avisoLoja}</p>}
      {!v.config.lojaAberta && <p className="lj-faixa lj-fechada">A loja está fechada para novos pedidos no momento. Você ainda pode ver os produtos e falar com a equipe pelo WhatsApp.</p>}

      <SecoesLoja
        v={v}
        Cartao={({ p }) => <Cartao key={p.id} p={p} v={v} linhas={linhas} mudar={mudarLinhas} abrir={() => setAberto(true)} />}
        catalogo={(s) => (
          <section id="catalogo" className="lj-secao scroll-mt-28" aria-labelledby="lj-cat-t">
            <div className="lj-cab">
              <div>
                <h2 id="lj-cat-t" className="lj-titulo">
                  {s.titulo}
                </h2>
                {s.texto && <p className="lj-sub">{s.texto}</p>}
              </div>
            </div>
            <div className={`lj-dest-grade${s.banner ? " com-banner" : ""}`}>
              {s.banner && <CartaoBanner b={s.banner} grande />}
              <Trilho className="lj-grade lj-dest-produtos" rotulo="Destaques">
                {destaques.map((p) => (
                  <li key={p.id} className="flex">
                    <Cartao p={p} v={v} linhas={linhas} mudar={mudarLinhas} abrir={() => setAberto(true)} />
                  </li>
                ))}
              </Trilho>
            </div>
          </section>
        )}
      />

      {aberto && <Finalizar v={v} linhas={linhas} mudar={mudarLinhas} fechar={() => setAberto(false)} />}
    </main>
    </>
  );
}

/* ---------- card do produto ---------- */

export function Cartao({ p, v, linhas, mudar, abrir }: { p: ProdutoV; v: Vitrine; linhas: Linha[]; mudar: (f: (l: Linha[]) => Linha[]) => void; abrir: () => void }) {
  const [esc, setEsc] = useState<Record<string, string>>({});
  const [foto, setFoto] = useState(0);
  const variavel = p.tipo === "variavel" && p.variacoes.length > 0;
  const va = variavel ? p.variacoes.find((x) => p.atributos.every((a) => x.atributos[a.nome] === esc[a.nome])) : undefined;
  const base = va ? { preco: va.preco ?? p.preco, precoPromo: va.precoPromo } : p;
  const preco = precoAtual(base);
  const promo = emPromocao(base);
  const semEstoque = esgotado(p, va);
  const est = estoqueVisivel(p, va);
  const mostrar = v.config.mostrarEstoque === "sempre" ? est !== null : v.config.mostrarEstoque === "pouco" ? est !== null && est > 0 && est <= v.config.estoqueBaixo : false;
  const linha = linhas.find((l) => l.produtoId === p.id && l.variacaoId === va?.id);
  const precisaEscolher = variavel && !va;
  const nomeCat = v.categorias.find((c) => c.id === p.categorias[0])?.nome;

  const por = (q: number) =>
    mudar((l) => {
      const outras = l.filter((x) => !(x.produtoId === p.id && x.variacaoId === va?.id));
      let n = Math.max(0, q);
      if (p.vendidoIndividualmente) n = Math.min(n, 1);
      if (p.limitePorPedido) n = Math.min(n, p.limitePorPedido);
      if (est !== null && !p.permitirEncomenda) n = Math.min(n, est);
      return n ? [...outras, { produtoId: p.id, variacaoId: va?.id, qtd: n }] : outras;
    });

  return (
    <article id={p.slug} className="product-card scroll-mt-40">
      <div className="product-media">
        <Link href={urlProduto(p.slug)} className="product-link" tabIndex={-1} aria-hidden="true">
          {p.imagens[foto] ? <img src={p.imagens[foto]} alt={p.nome} loading="lazy" width={480} height={480} className="product-img" /> : <span className="product-img lj-sem-foto" />}
        </Link>
        {nomeCat && <span className="product-cat">{nomeCat}</span>}
        {promo ? <span className="product-badge lj-promo">Promoção</span> : p.destaque && <span className="product-badge">Mais pedido</span>}
        {p.imagens.length > 1 && (
          <span className="lj-fotos">
            {p.imagens.map((_, i) => (
              <button key={i} type="button" aria-label={`Foto ${i + 1}`} aria-pressed={foto === i} onClick={() => setFoto(i)} />
            ))}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="headline text-[1.2rem] font-bold leading-tight">
          <Link href={urlProduto(p.slug)} className="product-nome">
            {p.nome}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-3 text-sm text-[var(--tinta-2)]">{p.descricaoCurta || p.descricao}</p>

        {variavel &&
          p.atributos.map((a) => (
            <label key={a.nome} className="lj-atributo">
              <span>{a.nome}</span>
              <select value={esc[a.nome] ?? ""} onChange={(e) => setEsc({ ...esc, [a.nome]: e.target.value })}>
                <option value="">Escolha</option>
                {a.opcoes.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          ))}

        {mostrar && <p className="lj-estoque">{v.config.mostrarEstoque === "sempre" ? `${est} em estoque` : `Últimas ${est} unidades`}</p>}

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          {preco === null ? (
            <span className="rounded-full bg-[var(--nevoa)] px-3 py-1 text-sm font-semibold text-[var(--acento)]">Sob consulta</span>
          ) : (
            <span className="leading-none">
              {promo ? <del className="block text-[0.8rem] text-[var(--tinta-3)]">{brl(base.preco!)}</del> : <span className="block text-[0.7rem] font-semibold text-[var(--tinta-3)]">por</span>}
              <span className="headline text-[1.6rem] font-extrabold text-[var(--acento)]">{brl(preco)}</span>
            </span>
          )}
          {p.tipo === "externo" && p.linkExterno ? (
            <a href={p.linkExterno} target="_blank" rel="noopener" className="pill-btn pill-gold">
              {p.textoBotao || "Comprar"}
            </a>
          ) : semEstoque ? (
            <span className="lj-esgotado">Esgotado</span>
          ) : linha ? (
            <span className="lj-no-carrinho">
              <Stepper qtd={linha.qtd} mudar={por} rotulo={p.nome} />
              <Link href="/carrinho/" className="lj-ver">
                Ver carrinho
              </Link>
            </span>
          ) : (
            <button type="button" onClick={() => por(1)} className="pill-btn pill-gold" disabled={precisaEscolher || !v.config.lojaAberta} title={precisaEscolher ? "Escolha as opções" : undefined}>
              {precisaEscolher ? "Escolha as opções" : preco === null ? "Pedir orçamento" : "Adicionar"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function Stepper({ qtd, mudar, rotulo }: { qtd: number; mudar: (q: number) => void; rotulo: string }) {
  return (
    <div className="stepper" role="group" aria-label={`Quantidade de ${rotulo}`}>
      <button type="button" onClick={() => mudar(qtd - 1)} aria-label="Diminuir">
        −
      </button>
      <span aria-live="polite">{qtd}</span>
      <button type="button" onClick={() => mudar(qtd + 1)} aria-label="Aumentar">
        +
      </button>
    </div>
  );
}

/* ---------- carrinho e finalização ---------- */

function Finalizar({ v, linhas, mudar, fechar }: { v: Vitrine; linhas: Linha[]; mudar: (f: (l: Linha[]) => Linha[]) => void; fechar: () => void }) {
  const [passo, setPasso] = useState<"carrinho" | "dados" | "pronto">("carrinho");
  const [cl, setCl] = useState<Cliente>(() => lerJson(CHAVE_DADOS, CLIENTE));
  const [cupom, setCupom] = useState("");
  const [cupomAplicado, setCupomAplicado] = useState("");
  const [freteId, setFreteId] = useState<string>();
  const [pagamento, setPagamento] = useState(v.config.pagamentos[0]?.id ?? "");
  const [obs, setObs] = useState("");
  const [calc, setCalc] = useState<Calculo | null>(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [res, setRes] = useState<Resultado | null>(null);
  const caixa = useRef<HTMLElement>(null);

  const cepOk = soDigitos(cl.cep).length === 8;
  const recalcular = useCallback(async () => {
    const r = await fetch("/api/loja/calcular", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ linhas, cupom: cupomAplicado, cep: cepOk ? cl.cep : undefined, freteId, email: cl.email, pagamento }),
    });
    setCalc(await r.json());
  }, [linhas, cupomAplicado, cepOk, cl.cep, freteId, cl.email, pagamento]);

  useEffect(() => {
    const t = setTimeout(recalcular, 250);
    return () => clearTimeout(t);
  }, [recalcular]);

  // Endereço pelo CEP (ViaCEP), para o cliente não digitar tudo
  useEffect(() => {
    if (!cepOk) return;
    const c = soDigitos(cl.cep);
    const ctrl = new AbortController();
    fetch(`https://viacep.com.br/ws/${c}/json/`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j: { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string }) => {
        if (j.erro) return;
        setCl((x) => ({ ...x, rua: x.rua || j.logradouro || "", bairro: x.bairro || j.bairro || "", cidade: j.localidade || x.cidade, uf: j.uf || x.uf }));
      })
      .catch(() => setCl((x) => ({ ...x, uf: x.uf || ufDoCep(c) || "" })));
    return () => ctrl.abort();
  }, [cepOk, cl.cep]);

  useEffect(() => {
    const fecharEsc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    addEventListener("keydown", fecharEsc);
    const ov = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    caixa.current?.focus();
    return () => {
      removeEventListener("keydown", fecharEsc);
      document.body.style.overflow = ov;
    };
  }, [fechar]);

  const muda = (m: Partial<Cliente>) => setCl((x) => ({ ...x, ...m }));
  const pg = v.config.pagamentos.find((x) => x.id === pagamento);
  const itens = calc?.itens ?? [];

  const finalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    if (v.config.exigirEndereco && !calc?.frete) return setErro(calc?.erro ?? "Informe o CEP para calcular a entrega.");
    setEnviando(true);
    gravar(CHAVE_DADOS, cl);
    try {
      const r = await fetch("/api/loja/pedido", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linhas,
          cupom: cupomAplicado || undefined,
          freteId: calc?.frete?.metodo,
          pagamento,
          cliente: { nome: cl.nome, email: cl.email, telefone: cl.telefone, cpf: cl.cpf },
          entrega: cepOk && cl.rua ? { cep: cl.cep, rua: cl.rua, numero: cl.numero, complemento: cl.complemento, bairro: cl.bairro, cidade: cl.cidade, uf: cl.uf } : null,
          observacao: obs,
        }),
      });
      const j = await r.json();
      if (!r.ok) return setErro(j.erro ?? "Não foi possível fechar o pedido.");
      setRes(j);
      setPasso("pronto");
      mudar(() => []);
      caixa.current?.scrollTo({ top: 0 });
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="cart-sheet-backdrop" onClick={fechar}>
      <section ref={caixa} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Seu carrinho" className="cart-sheet lj-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="headline text-2xl font-extrabold">{passo === "pronto" ? "Pedido feito!" : passo === "dados" ? "Finalizar compra" : "Seu carrinho"}</h2>
          <button type="button" onClick={fechar} className="chip">
            Fechar
          </button>
        </div>

        {passo === "pronto" && res ? (
          <Pronto r={res} texto={v.config.textoFinalizar} />
        ) : linhas.length === 0 ? (
          <p className="mt-4 text-[var(--tinta-2)]">Seu carrinho está vazio. Escolha um produto para começar.</p>
        ) : (
          <>
            {passo === "carrinho" && (
              <ul className="mt-4 divide-y divide-[var(--linha)]">
                {itens.map((i) => (
                  <li key={i.produtoId + (i.variacaoId ?? "")} className="flex items-center gap-3 py-3">
                    {i.imagem ? <img src={i.imagem} alt="" className="size-14 rounded-lg bg-[var(--nevoa)] object-cover" /> : <span className="size-14 rounded-lg bg-[var(--nevoa)]" />}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{i.nome}</p>
                      {i.detalhe && <p className="text-xs text-[var(--tinta-3)]">{i.detalhe}</p>}
                      <p className="text-sm text-[var(--tinta-3)]">{i.preco === null ? "Sob consulta" : brl(i.preco * i.qtd)}</p>
                      {i.erro && <p className="text-xs font-bold text-[#b42318]">{i.erro}</p>}
                    </div>
                    <Stepper
                      qtd={i.qtd}
                      rotulo={i.nome}
                      mudar={(q) => mudar((l) => l.map((x) => (x.produtoId === i.produtoId && x.variacaoId === i.variacaoId ? { ...x, qtd: q } : x)))}
                    />
                  </li>
                ))}
              </ul>
            )}

            {passo === "dados" && (
              <form id="lj-form" onSubmit={finalizar} className="lj-form">
                <fieldset>
                  <legend>Seus dados</legend>
                  <label className="lj-campo largo">
                    <span>Nome completo</span>
                    <input value={cl.nome} onChange={(e) => muda({ nome: e.target.value })} autoComplete="name" required />
                  </label>
                  <label className="lj-campo">
                    <span>E-mail</span>
                    <input type="email" value={cl.email} onChange={(e) => muda({ email: e.target.value })} autoComplete="email" required />
                  </label>
                  <label className="lj-campo">
                    <span>WhatsApp{v.config.exigirTelefone ? "" : " (opcional)"}</span>
                    <input type="tel" value={cl.telefone} onChange={(e) => muda({ telefone: e.target.value })} autoComplete="tel" inputMode="tel" required={v.config.exigirTelefone} placeholder="(11) 90000-0000" />
                  </label>
                  {v.config.exigirCpf && (
                    <label className="lj-campo">
                      <span>CPF</span>
                      <input value={cl.cpf} onChange={(e) => muda({ cpf: e.target.value })} inputMode="numeric" required />
                    </label>
                  )}
                </fieldset>
                <fieldset>
                  <legend>Entrega</legend>
                  <label className="lj-campo">
                    <span>CEP</span>
                    <input value={cl.cep} onChange={(e) => muda({ cep: e.target.value })} autoComplete="postal-code" inputMode="numeric" required={v.config.exigirEndereco} placeholder="00000-000" />
                  </label>
                  {cepOk && (
                    <>
                      <label className="lj-campo largo">
                        <span>Rua</span>
                        <input value={cl.rua} onChange={(e) => muda({ rua: e.target.value })} autoComplete="address-line1" required={v.config.exigirEndereco} />
                      </label>
                      <label className="lj-campo">
                        <span>Número</span>
                        <input value={cl.numero} onChange={(e) => muda({ numero: e.target.value })} required={v.config.exigirEndereco} />
                      </label>
                      <label className="lj-campo">
                        <span>Complemento</span>
                        <input value={cl.complemento} onChange={(e) => muda({ complemento: e.target.value })} autoComplete="address-line2" />
                      </label>
                      <label className="lj-campo">
                        <span>Bairro</span>
                        <input value={cl.bairro} onChange={(e) => muda({ bairro: e.target.value })} required={v.config.exigirEndereco} />
                      </label>
                      <label className="lj-campo">
                        <span>Cidade</span>
                        <input value={cl.cidade} onChange={(e) => muda({ cidade: e.target.value })} autoComplete="address-level2" required={v.config.exigirEndereco} />
                      </label>
                      <label className="lj-campo">
                        <span>Estado</span>
                        <input value={cl.uf} onChange={(e) => muda({ uf: e.target.value.toUpperCase().slice(0, 2) })} autoComplete="address-level1" required={v.config.exigirEndereco} />
                      </label>
                    </>
                  )}
                  {calc?.opcoesFrete.length ? (
                    <div className="lj-opcoes largo" role="radiogroup" aria-label="Forma de entrega">
                      {calc.opcoesFrete.map((o) => (
                        <label key={o.id} className="lj-opcao">
                          <input type="radio" name="frete" checked={calc.frete?.metodo === o.id} onChange={() => setFreteId(o.id)} />
                          {o.logo && (
                            <img
                              src={o.logo}
                              alt={o.transportadora ?? o.nome}
                              style={{ width: 48, height: 20, objectFit: "contain", flex: "none" }}
                              loading="lazy"
                            />
                          )}
                          <span>
                            <b>{o.nome}</b>
                            {o.prazo && <small>{o.prazo}</small>}
                          </span>
                          <em>{o.valor ? brl(o.valor) : "Grátis"}</em>
                        </label>
                      ))}
                    </div>
                  ) : (
                    calc?.erro && <p className="lj-erro largo">{calc.erro}</p>
                  )}
                </fieldset>
                <fieldset>
                  <legend>Pagamento</legend>
                  {v.config.pagamentos.length === 0 ? (
                    <p className="lj-erro largo">Nenhuma forma de pagamento disponível. Fale com a equipe pelo WhatsApp.</p>
                  ) : (
                    <div className="lj-opcoes largo" role="radiogroup" aria-label="Forma de pagamento">
                      {v.config.pagamentos.map((x) => (
                        <label key={x.id} className="lj-opcao">
                          <input type="radio" name="pagamento" checked={pagamento === x.id} onChange={() => setPagamento(x.id)} />
                          <span>
                            <b>{x.titulo}</b>
                            {(x.credito || x.debito) && (
                              <small>{[x.credito && "Crédito", x.debito && "Débito"].filter(Boolean).join(" · ")}</small>
                            )}
                            {pagamento === x.id && <small>{x.instrucoes}</small>}
                          </span>
                          {x.desconto ? <em>{x.desconto}% off</em> : x.gateway ? <em>Cartão</em> : null}
                        </label>
                      ))}
                    </div>
                  )}
                  <label className="lj-campo largo">
                    <span>Observação (opcional)</span>
                    <textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: é para presente" />
                  </label>
                </fieldset>
                <p className="lj-privacidade">
                  {v.config.textoPrivacidade}{" "}
                  {v.config.linkTermos && (
                    <a href={v.config.linkTermos} target="_blank" rel="noopener">
                      Termos e privacidade
                    </a>
                  )}
                </p>
              </form>
            )}

            {/* Cupom e totais */}
            <div className="lj-cupom">
              {cupomAplicado ? (
                <p>
                  Cupom <b>{cupomAplicado}</b> aplicado{" "}
                  <button type="button" className="lj-link" onClick={() => setCupomAplicado("")}>
                    tirar
                  </button>
                </p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setCupomAplicado(cupom.trim().toUpperCase());
                  }}
                >
                  <input value={cupom} onChange={(e) => setCupom(e.target.value)} placeholder="Cupom de desconto" aria-label="Cupom de desconto" />
                  <button type="submit" className="chip" disabled={!cupom.trim()}>
                    Aplicar
                  </button>
                </form>
              )}
              {cupomAplicado && calc?.erroCupom && <p className="lj-erro">{calc.erroCupom}</p>}
            </div>

            {calc && (
              <dl className="lj-totais">
                <div>
                  <dt>Subtotal</dt>
                  <dd>{brl(calc.subtotal)}</dd>
                </div>
                {calc.desconto > 0 && (
                  <div>
                    <dt>Descontos</dt>
                    <dd>− {brl(calc.desconto)}</dd>
                  </div>
                )}
                {calc.frete && (
                  <div>
                    <dt>Entrega ({calc.frete.nome})</dt>
                    <dd>{calc.frete.valor ? brl(calc.frete.valor) : "Grátis"}</dd>
                  </div>
                )}
                <div className="lj-total">
                  <dt>Total</dt>
                  <dd>
                    {brl(calc.total)}
                    {calc.temSobConsulta && <small> + itens sob consulta</small>}
                  </dd>
                </div>
              </dl>
            )}
            {v.config.avisoImposto && <p className="lj-privacidade">{v.config.avisoImposto}</p>}
            {erro && (
              <p className="lj-erro" role="alert">
                {erro}
              </p>
            )}

            {passo === "carrinho" ? (
              <button type="button" className="lj-btn-final" onClick={() => setPasso("dados")} disabled={!v.config.lojaAberta || !itens.length}>
                {v.config.lojaAberta ? "Continuar para finalizar" : "Loja fechada no momento"}
              </button>
            ) : (
              <div className="lj-acoes">
                <button type="button" className="chip" onClick={() => setPasso("carrinho")}>
                  Voltar ao carrinho
                </button>
                <button type="submit" form="lj-form" className="lj-btn-final" disabled={enviando || !pg}>
                  {enviando ? "Enviando…" : `Fazer pedido${calc ? ` · ${brl(calc.total)}` : ""}`}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Pronto({ r, texto }: { r: Resultado; texto: string }) {
  const [copiado, setCopiado] = useState(false);
  const link = `${location.origin}/?pedido=${r.pedido.numero}&chave=${r.pedido.chave}`;
  return (
    <div className="lj-pronto">
      <p className="lj-numero">
        Pedido <b>#{r.pedido.numero}</b> · {brl(r.pedido.total)}
        {r.pedido.temSobConsulta ? " + itens sob consulta" : ""}
      </p>
      <p>{texto}</p>
      {r.pix && (
        <div className="lj-pix">
          <h3>Pague com Pix</h3>
          <QrPix codigo={r.pix.codigo} tamanho={220} />
          <label className="lj-campo largo">
            <span>Pix copia e cola</span>
            <textarea readOnly rows={3} value={r.pix.codigo} onFocus={(e) => e.currentTarget.select()} />
          </label>
          <button
            type="button"
            className="lj-btn-final"
            onClick={() => {
              void navigator.clipboard?.writeText(r.pix!.codigo);
              setCopiado(true);
            }}
          >
            {copiado ? "Código copiado!" : "Copiar código Pix"}
          </button>
          <p className="lj-privacidade">{r.pix.instrucoes}</p>
        </div>
      )}
      {r.cartao && (
        <a className="lj-btn-final" href={r.cartao.link} target="_blank" rel="noopener">
          Pagar com cartão
        </a>
      )}
      {r.transferencia && (
        <div className="lj-pix">
          <h3>Dados para transferência</h3>
          <p className="whitespace-pre-wrap">{r.transferencia.dados}</p>
          <p className="lj-privacidade">{r.transferencia.instrucoes}</p>
        </div>
      )}
      <a href={r.whatsapp} target="_blank" rel="noopener" className="lj-btn-zap">
        {r.pedido.metodo === "whatsapp" ? "Combinar o pagamento pelo WhatsApp" : "Enviar o comprovante pelo WhatsApp"}
      </a>
      <p className="lj-privacidade">
        Guarde este link para acompanhar o pedido:{" "}
        <a href={link} className="lj-link">
          acompanhar pedido #{r.pedido.numero}
        </a>
      </p>
    </div>
  );
}

function Acompanhar({ r, fechar }: { r: Resultado; fechar: () => void }) {
  const p = r.pedido;
  return (
    <section className="lj-acompanhar" aria-label={`Pedido ${p.numero}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="headline text-xl font-extrabold">Pedido #{p.numero}</h2>
        <button type="button" className="chip" onClick={fechar}>
          Fechar
        </button>
      </div>
      <p className="lj-status">
        <b>{p.statusNome}</b> · {p.statusTexto}
      </p>
      <ul>
        {p.itens.map((i, k) => (
          <li key={k}>
            {i.qtd}x {i.nome}
            {i.detalhe ? ` (${i.detalhe})` : ""}
          </li>
        ))}
      </ul>
      <p>
        Total: <b>{brl(p.total)}</b> · {p.pagamento}
      </p>
      {p.rastreio && (
        <p>
          Rastreio ({p.rastreio.transportadora}): <b>{p.rastreio.codigo}</b>{" "}
          {p.rastreio.transportadora.toLowerCase().includes("correios") && (
            <a className="lj-link" href={`https://rastreamento.correios.com.br/app/index.php?objeto=${p.rastreio.codigo}`} target="_blank" rel="noopener">
              rastrear
            </a>
          )}
        </p>
      )}
      {p.notas.map((n) => (
        <p key={n.em} className="lj-privacidade">
          {new Date(n.em).toLocaleDateString("pt-BR")}: {n.texto}
        </p>
      ))}
      {r.pix && (
        <details>
          <summary>Pagar com Pix</summary>
          <QrPix codigo={r.pix.codigo} tamanho={200} />
          <textarea readOnly rows={3} value={r.pix.codigo} className="w-full" />
        </details>
      )}
    </section>
  );
}
