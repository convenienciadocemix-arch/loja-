"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EVENTO_CARRINHO, lerCarrinhoLocal, salvarCarrinhoLocal } from "@/lib/carrinho-cliente";
import type { Vitrine } from "@/lib/loja-dados";
import { brl, emPromocao, type LinhaCarrinho, precoAtual } from "@/lib/loja-tipos";
import { Stepper } from "./LojaApp";

type ProdutoV = Vitrine["produtos"][number];

/** Galeria da página do produto: foto grande e miniaturas. */
export function GaleriaProduto({ nome, imagens }: { nome: string; imagens: string[] }) {
  const [i, setI] = useState(0);
  if (!imagens.length) return <div className="pp-galeria"><span className="pp-foto lj-sem-foto" /></div>;
  return (
    <div className="pp-galeria">
      <div className="pp-foto">
        <img src={imagens[i]} alt={imagens.length > 1 ? `${nome}, foto ${i + 1} de ${imagens.length}` : nome} width={720} height={720} fetchPriority="high" />
      </div>
      {imagens.length > 1 && (
        <ul className="pp-miniaturas">
          {imagens.map((src, k) => (
            <li key={src}>
              <button type="button" aria-label={`Ver foto ${k + 1}`} aria-pressed={i === k} onClick={() => setI(k)}>
                <img src={src} alt="" width={80} height={80} loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Caixa de compra da página do produto: opções, preço da opção escolhida, quantidade e carrinho. */
export function CompraProduto({ p, lojaAberta, pixDesconto }: { p: ProdutoV; lojaAberta: boolean; pixDesconto: number }) {
  const [esc, setEsc] = useState<Record<string, string>>({});
  const [linhas, setLinhas] = useState<LinhaCarrinho[]>([]);
  const [qtd, setQtd] = useState(1);
  // Barra de compra fixa (celular): aparece quando a caixa de compra sai da tela
  const caixa = useRef<HTMLDivElement>(null);
  const [fora, setFora] = useState(false);
  useEffect(() => {
    const el = caixa.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const ob = new IntersectionObserver(([e]) => setFora(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    ob.observe(el);
    return () => ob.disconnect();
  }, []);

  useEffect(() => {
    const sinc = () => setLinhas(lerCarrinhoLocal());
    sinc();
    addEventListener(EVENTO_CARRINHO, sinc);
    addEventListener("storage", sinc);
    return () => {
      removeEventListener(EVENTO_CARRINHO, sinc);
      removeEventListener("storage", sinc);
    };
  }, []);

  const variavel = p.tipo === "variavel" && p.variacoes.length > 0;
  const va = variavel ? p.variacoes.find((x) => p.atributos.every((a) => x.atributos[a.nome] === esc[a.nome])) : undefined;
  const base = va ? { preco: va.preco ?? p.preco, precoPromo: va.precoPromo } : p;
  const preco = precoAtual(base);
  const promo = emPromocao(base);
  const estoque = va?.estoque ?? (p.gerenciarEstoque ? p.estoque : null);
  const est = typeof estoque === "number" ? estoque : null;
  const semEstoque = est !== null ? est <= 0 && !p.permitirEncomenda : p.situacao === "esgotado";
  const precisaEscolher = variavel && !va;
  const linha = linhas.find((l) => l.produtoId === p.id && l.variacaoId === va?.id);
  let maximo = 99;
  if (p.vendidoIndividualmente) maximo = 1;
  if (p.limitePorPedido) maximo = Math.min(maximo, p.limitePorPedido);
  if (est !== null && !p.permitirEncomenda) maximo = Math.min(maximo, Math.max(0, est));

  const gravar = (n: number) => {
    const outras = lerCarrinhoLocal().filter((x) => !(x.produtoId === p.id && x.variacaoId === va?.id));
    const q = Math.min(Math.max(0, n), maximo);
    const nova = q ? [...outras, { produtoId: p.id, variacaoId: va?.id, qtd: q }] : outras;
    salvarCarrinhoLocal(nova);
    setLinhas(nova);
  };

  return (
    <>
    <div className="pp-compra" ref={caixa}>
      {preco === null ? (
        <p className="pp-preco-consulta">Preço sob consulta</p>
      ) : (
        <div className="pp-preco">
          {promo && <del>{brl(base.preco!)}</del>}
          <strong>{brl(preco)}</strong>
          {pixDesconto > 0 && (
            <span className="pp-pix">
              ou <b>{brl(Math.round(preco * (1 - pixDesconto / 100)))}</b> no Pix ({pixDesconto}% de desconto)
            </span>
          )}
        </div>
      )}

      {variavel &&
        p.atributos.map((a) => (
          <label key={a.nome} className="pp-opcao">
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

      {p.tipo === "externo" && p.linkExterno ? (
        <a href={p.linkExterno} target="_blank" rel="noopener" className="pp-btn ouro">
          {p.textoBotao || "Comprar"}
        </a>
      ) : semEstoque ? (
        <p className="pp-esgotado">Esgotado no momento. Fale com a equipe pelo WhatsApp para saber quando volta.</p>
      ) : linha ? (
        <div className="pp-no-carrinho">
          <p>
            <b>No carrinho:</b>
          </p>
          <Stepper qtd={linha.qtd} mudar={gravar} rotulo={p.nome} />
          <Link href="/carrinho/" className="pp-btn ouro">
            Finalizar compra
          </Link>
          <Link href="/produtos/" className="pp-btn claro">
            Continuar comprando
          </Link>
        </div>
      ) : (
        <div className="pp-acoes">
          {maximo > 1 && <Stepper qtd={qtd} mudar={(q) => setQtd(Math.min(Math.max(1, q), maximo))} rotulo={p.nome} />}
          <button type="button" className="pp-btn ouro" disabled={precisaEscolher || !lojaAberta} onClick={() => gravar(qtd)}>
            {precisaEscolher ? "Escolha as opções" : preco === null ? "Pedir orçamento" : "Adicionar ao carrinho"}
          </button>
        </div>
      )}
      {!lojaAberta && <p className="pp-aviso">A loja está fechada para novos pedidos no momento.</p>}
    </div>

    {fora && p.tipo !== "externo" && !semEstoque && (
      <div className="pp-fixa" role="region" aria-label="Comprar este produto">
        <span className="pp-fixa-txt">
          <small>{p.nome}</small>
          <b>{preco === null ? "Sob consulta" : brl(preco)}</b>
        </span>
        {linha ? (
          <Link href="/carrinho/" className="pp-fixa-btn">
            Finalizar ({linha.qtd})
          </Link>
        ) : (
          <button
            type="button"
            className="pp-fixa-btn"
            disabled={!lojaAberta}
            onClick={() => (precisaEscolher ? caixa.current?.scrollIntoView({ behavior: "smooth", block: "center" }) : gravar(qtd))}
          >
            {precisaEscolher ? "Escolher opções" : preco === null ? "Pedir orçamento" : "Adicionar"}
          </button>
        )}
      </div>
    )}
    </>
  );
}
