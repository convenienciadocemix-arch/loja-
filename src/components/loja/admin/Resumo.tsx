"use client";

import { useMemo, useState } from "react";
import { brl, type Pedido, STATUS_PEDIDO } from "@/lib/loja-tipos";
import type { PropsSecao } from "./PainelLoja";
import { Caixa, dataBr, Selo, Vazio } from "./ui";

/** Pedidos que contam como venda (pagos ou a caminho). */
const VENDA = new Set(["processando", "enviado", "concluido"]);
const dia = (d: Date) => d.toISOString().slice(0, 10);

function somar(pedidos: Pedido[]) {
  const vendas = pedidos.filter((p) => VENDA.has(p.status));
  const bruto = vendas.reduce((s, p) => s + p.total, 0);
  const itens = vendas.reduce((s, p) => s + p.itens.reduce((k, i) => k + i.qtd, 0), 0);
  return { n: vendas.length, bruto, itens, ticket: vendas.length ? Math.round(bruto / vendas.length) : 0, frete: vendas.reduce((s, p) => s + (p.frete?.valor ?? 0), 0), desconto: vendas.reduce((s, p) => s + p.desconto, 0) };
}

/* ---------- início ---------- */

export function Inicio({ dados }: PropsSecao) {
  const hoje = dia(new Date());
  const inicioMes = hoje.slice(0, 8) + "01";
  const mes = somar(dados.pedidos.filter((p) => p.criado.slice(0, 10) >= inicioMes));
  const doDia = somar(dados.pedidos.filter((p) => p.criado.slice(0, 10) === hoje));
  const aFazer = dados.pedidos.filter((p) => ["pendente", "aguardando", "processando"].includes(p.status));
  const baixo = dados.produtos.filter((p) => p.gerenciarEstoque && (p.estoque ?? 0) <= dados.config.produtos.estoqueBaixo && p.status === "publicado");
  const semPagamento = !Object.values(dados.config.pagamentos).some((x) => x.ativo);

  const passos = [
    { feito: dados.produtos.some((p) => p.status === "publicado"), texto: "Cadastrar produtos", link: "#novo-produto" },
    { feito: !!dados.config.geral.endereco, texto: "Preencher o endereço da loja", link: "#config/geral" },
    { feito: dados.config.pagamentos.pix.ativo && !!dados.config.pagamentos.pix.chave, texto: "Ativar o Pix com a chave da loja", link: "#config/pagamentos" },
    { feito: dados.config.frete.zonas.length > 0, texto: "Conferir as zonas e valores de frete", link: "#config/entrega" },
    { feito: !!dados.config.emails.avisarNovoPedido, texto: "Escolher quem é avisado de novos pedidos", link: "#config/emails" },
  ];
  const faltam = passos.filter((p) => !p.feito);

  return (
    <>
      <div className="la-titulo">
        <h1>Início</h1>
      </div>
      {semPagamento && <p className="la-faixa erro">Nenhuma forma de pagamento está ativa: ninguém consegue finalizar a compra. Ative uma em Configurações › Pagamentos.</p>}
      {!dados.config.geral.lojaAberta && <p className="la-faixa">A loja está fechada para compras. Abra em Configurações › Geral.</p>}

      <div className="la-cartoes">
        <div className="la-cartao-num"><small>Vendas hoje</small><b>{brl(doDia.bruto)}</b><span>{doDia.n} pedido(s)</span></div>
        <div className="la-cartao-num"><small>Vendas no mês</small><b>{brl(mes.bruto)}</b><span>{mes.n} pedido(s) · {mes.itens} item(ns)</span></div>
        <div className="la-cartao-num"><small>Ticket médio no mês</small><b>{brl(mes.ticket)}</b><span>por pedido pago</span></div>
        <div className="la-cartao-num"><small>Pedidos para cuidar</small><b>{aFazer.length}</b><span>pendentes ou em separação</span></div>
      </div>

      <div className="la-duas">
        <Caixa titulo="Pedidos para cuidar" acoes={<a href="#pedidos" className="la-mini-link">Todos os pedidos</a>}>
          {aFazer.length === 0 ? (
            <p className="la-ajuda">Nada pendente.</p>
          ) : (
            <ul className="la-lista-simples">
              {aFazer.slice(0, 8).map((p) => (
                <li key={p.id}>
                  <a href={`#pedido/${p.id}`}>
                    <b>#{p.numero}</b> {p.cliente.nome}
                  </a>
                  <Selo cor={STATUS_PEDIDO[p.status].cor}>{STATUS_PEDIDO[p.status].nome}</Selo>
                  <span>{brl(p.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </Caixa>
        <div className="la-pilha">
          {faltam.length > 0 && (
            <Caixa titulo="Deixe a loja pronta">
              <ul className="la-passos">
                {passos.map((p) => (
                  <li key={p.texto} className={p.feito ? "feito" : ""}>
                    <a href={p.link}>{p.texto}</a>
                  </li>
                ))}
              </ul>
            </Caixa>
          )}
          <Caixa titulo="Estoque baixo" acoes={<a href="#produtos" className="la-mini-link">Produtos</a>}>
            {baixo.length === 0 ? (
              <p className="la-ajuda">Nenhum produto com estoque baixo.</p>
            ) : (
              <ul className="la-lista-simples">
                {baixo.map((p) => (
                  <li key={p.id}>
                    <a href={`#produto/${p.id}`}>{p.nome}</a>
                    <span className="la-alerta">{p.estoque ?? 0} un.</span>
                  </li>
                ))}
              </ul>
            )}
          </Caixa>
        </div>
      </div>
    </>
  );
}

/* ---------- clientes (a partir dos pedidos) ---------- */

export function Clientes({ dados }: PropsSecao) {
  const [busca, setBusca] = useState("");
  const clientes = useMemo(() => {
    const m = new Map<string, { nome: string; email: string; telefone: string; cidade: string; pedidos: Pedido[] }>();
    for (const p of dados.pedidos) {
      const k = p.cliente.email;
      const c = m.get(k) ?? { nome: p.cliente.nome, email: k, telefone: p.cliente.telefone, cidade: p.entrega ? `${p.entrega.cidade}/${p.entrega.uf}` : "", pedidos: [] };
      c.pedidos.push(p);
      m.set(k, c);
    }
    const t = busca.trim().toLowerCase();
    return [...m.values()].filter((c) => !t || `${c.nome} ${c.email} ${c.telefone} ${c.cidade}`.toLowerCase().includes(t)).sort((a, b) => b.pedidos[0].criado.localeCompare(a.pedidos[0].criado));
  }, [dados.pedidos, busca]);

  const exportar = () => {
    const linhas = [["Nome", "E-mail", "Telefone", "Cidade", "Pedidos", "Total gasto", "Último pedido"], ...clientes.map((c) => [c.nome, c.email, c.telefone, c.cidade, String(c.pedidos.length), (somar(c.pedidos).bruto / 100).toFixed(2), dataBr(c.pedidos[0].criado)])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + linhas.map((l) => l.map((x) => `"${x.replaceAll('"', '""')}"`).join(";")).join("\n")], { type: "text/csv;charset=utf-8" }));
    a.download = "clientes.csv";
    a.click();
  };

  return (
    <>
      <div className="la-titulo">
        <h1>Clientes</h1>
        <button type="button" className="la-btn" onClick={exportar} disabled={!clientes.length}>
          Exportar planilha (CSV)
        </button>
      </div>
      <div className="la-barra-filtros">
        <input className="la-input" type="search" placeholder="Buscar por nome, e-mail, telefone ou cidade" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>
      {clientes.length === 0 ? (
        <Vazio titulo="Nenhum cliente ainda" texto="Cada pessoa que faz um pedido aparece aqui, com o histórico de compras." />
      ) : (
        <div className="la-tabela-area">
          <table className="la-tabela">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Contato</th>
                <th>Cidade</th>
                <th>Pedidos</th>
                <th>Total gasto</th>
                <th>Último pedido</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => {
                const fone = c.telefone.replace(/\D/g, "");
                return (
                  <tr key={c.email}>
                    <td data-rotulo="Cliente"><b>{c.nome}</b></td>
                    <td data-rotulo="Contato">
                      <a href={`mailto:${c.email}`}>{c.email}</a>
                      {fone && (
                        <small className="la-sub-linha">
                          <a href={`https://wa.me/${fone.length <= 11 ? `55${fone}` : fone}`} target="_blank" rel="noopener">{c.telefone}</a>
                        </small>
                      )}
                    </td>
                    <td data-rotulo="Cidade">{c.cidade || "—"}</td>
                    <td data-rotulo="Pedidos">
                      {c.pedidos.map((p) => (
                        <a key={p.id} href={`#pedido/${p.id}`} className="la-pedido-mini">#{p.numero}</a>
                      ))}
                    </td>
                    <td data-rotulo="Total gasto">{brl(somar(c.pedidos).bruto)}</td>
                    <td data-rotulo="Último pedido">{dataBr(c.pedidos[0].criado)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/* ---------- relatórios ---------- */

const PERIODOS = { "7": "Últimos 7 dias", "30": "Últimos 30 dias", mes: "Este mês", "mes-passado": "Mês passado", ano: "Este ano", tudo: "Desde o começo" } as const;

export function Relatorios({ dados }: PropsSecao) {
  const [periodo, setPeriodo] = useState<keyof typeof PERIODOS>("30");
  const { de, ate } = useMemo(() => {
    const h = new Date();
    if (periodo === "7" || periodo === "30") return { de: dia(new Date(h.getTime() - (Number(periodo) - 1) * 864e5)), ate: dia(h) };
    if (periodo === "mes") return { de: dia(h).slice(0, 8) + "01", ate: dia(h) };
    if (periodo === "mes-passado") {
      const a = new Date(h.getFullYear(), h.getMonth() - 1, 1);
      const b = new Date(h.getFullYear(), h.getMonth(), 0);
      return { de: dia(a), ate: dia(b) };
    }
    if (periodo === "ano") return { de: `${h.getFullYear()}-01-01`, ate: dia(h) };
    return { de: "0000", ate: "9999" };
  }, [periodo]);

  const pedidos = dados.pedidos.filter((p) => p.criado.slice(0, 10) >= de && p.criado.slice(0, 10) <= ate);
  const s = somar(pedidos);
  const vendas = pedidos.filter((p) => VENDA.has(p.status));

  // Por dia (gráfico de barras)
  const porDia = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of vendas) m.set(p.criado.slice(0, 10), (m.get(p.criado.slice(0, 10)) ?? 0) + p.total);
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [vendas]);
  const maior = Math.max(1, ...porDia.map(([, v]) => v));

  const ranking = (chave: (p: Pedido) => { k: string; nome: string; qtd: number; valor: number }[]) => {
    const m = new Map<string, { nome: string; qtd: number; valor: number }>();
    for (const p of vendas)
      for (const x of chave(p)) {
        const a = m.get(x.k) ?? { nome: x.nome, qtd: 0, valor: 0 };
        a.qtd += x.qtd;
        a.valor += x.valor;
        m.set(x.k, a);
      }
    return [...m.values()].sort((a, b) => b.valor - a.valor || b.qtd - a.qtd).slice(0, 10);
  };
  const produtos = ranking((p) => p.itens.map((i) => ({ k: i.produtoId, nome: i.nome, qtd: i.qtd, valor: (i.preco ?? 0) * i.qtd })));
  const categorias = ranking((p) =>
    p.itens.flatMap((i) => (dados.produtos.find((x) => x.id === i.produtoId)?.categorias ?? []).map((c) => ({ k: c, nome: dados.categorias.find((x) => x.id === c)?.nome ?? c, qtd: i.qtd, valor: (i.preco ?? 0) * i.qtd }))),
  );
  const cupons = ranking((p) => p.cupons.map((c) => ({ k: c, nome: c, qtd: 1, valor: p.desconto })));
  const pagamentos = ranking((p) => [{ k: p.pagamento.metodo, nome: p.pagamento.nome, qtd: 1, valor: p.total }]);
  const estados = ranking((p) => (p.entrega ? [{ k: p.entrega.uf, nome: p.entrega.uf, qtd: 1, valor: p.total }] : []));

  return (
    <>
      <div className="la-titulo">
        <h1>Relatórios</h1>
        <select className="la-input la-input-curto" value={periodo} onChange={(e) => setPeriodo(e.target.value as keyof typeof PERIODOS)} aria-label="Período">
          {Object.entries(PERIODOS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <p className="la-ajuda">Contam como venda os pedidos processando, enviados e concluídos.</p>
      <div className="la-cartoes">
        <div className="la-cartao-num"><small>Vendas brutas</small><b>{brl(s.bruto)}</b><span>{s.n} pedido(s)</span></div>
        <div className="la-cartao-num"><small>Ticket médio</small><b>{brl(s.ticket)}</b><span>por pedido</span></div>
        <div className="la-cartao-num"><small>Itens vendidos</small><b>{s.itens}</b><span>unidades</span></div>
        <div className="la-cartao-num"><small>Descontos dados</small><b>{brl(s.desconto)}</b><span>frete cobrado {brl(s.frete)}</span></div>
      </div>

      <Caixa titulo="Vendas por dia">
        {porDia.length === 0 ? (
          <p className="la-ajuda">Sem vendas neste período.</p>
        ) : (
          <div className="la-grafico" role="img" aria-label="Gráfico de vendas por dia">
            {porDia.map(([d, v]) => (
              <div key={d} className="la-barra" title={`${new Date(`${d}T12:00`).toLocaleDateString("pt-BR")}: ${brl(v)}`}>
                <span style={{ height: `${Math.max(4, (v / maior) * 100)}%` }} />
                <small>{d.slice(8, 10)}/{d.slice(5, 7)}</small>
              </div>
            ))}
          </div>
        )}
      </Caixa>

      <div className="la-duas">
        <Ranking titulo="Produtos mais vendidos" itens={produtos} />
        <Ranking titulo="Categorias" itens={categorias} />
        <Ranking titulo="Formas de pagamento" itens={pagamentos} rotuloQtd="pedidos" />
        <Ranking titulo="Estados" itens={estados} rotuloQtd="pedidos" />
        <Ranking titulo="Cupons usados" itens={cupons} rotuloQtd="usos" rotuloValor="desconto" />
        <Caixa titulo="Estoque">
          <ul className="la-lista-simples">
            {dados.produtos
              .filter((p) => p.gerenciarEstoque)
              .sort((a, b) => (a.estoque ?? 0) - (b.estoque ?? 0))
              .slice(0, 10)
              .map((p) => (
                <li key={p.id}>
                  <a href={`#produto/${p.id}`}>{p.nome}</a>
                  <span className={(p.estoque ?? 0) <= dados.config.produtos.estoqueBaixo ? "la-alerta" : ""}>{p.estoque ?? 0} un.</span>
                </li>
              ))}
          </ul>
          {!dados.produtos.some((p) => p.gerenciarEstoque) && <p className="la-ajuda">Nenhum produto com controle de estoque.</p>}
        </Caixa>
      </div>
    </>
  );
}

function Ranking({ titulo, itens, rotuloQtd = "un.", rotuloValor }: { titulo: string; itens: { nome: string; qtd: number; valor: number }[]; rotuloQtd?: string; rotuloValor?: string }) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <Caixa titulo={titulo}>
      {itens.length === 0 ? (
        <p className="la-ajuda">Sem dados no período.</p>
      ) : (
        <ol className="la-ranking">
          {itens.map((i) => (
            <li key={i.nome}>
              <span className="la-ranking-nome">{i.nome}</span>
              <span className="la-ranking-num">
                {i.qtd} {rotuloQtd} · {brl(i.valor)}
                {rotuloValor ? ` de ${rotuloValor}` : ""}
              </span>
              <span className="la-ranking-barra" style={{ width: `${(i.valor / max) * 100}%` }} />
            </li>
          ))}
        </ol>
      )}
    </Caixa>
  );
}

