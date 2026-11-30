"use client";

import { useMemo, useState } from "react";
import { brl, type Pedido, preencherModelo, soDigitos, STATUS_PEDIDO, type StatusPedido } from "@/lib/loja-tipos";
import type { PropsSecao } from "./PainelLoja";
import { Area, Caixa, Campo, dataBr, Liga, Selo, Texto, Vazio } from "./ui";

const TODOS = Object.keys(STATUS_PEDIDO) as StatusPedido[];

export function Pedidos(p: PropsSecao) {
  if (p.rota[0] === "pedido") {
    const ped = p.dados.pedidos.find((x) => x.id === p.rota[1]);
    if (!ped) return <Vazio titulo="Pedido não encontrado" texto="Ele pode ter sido excluído." acao={<a href="#pedidos" className="la-btn">Ver pedidos</a>} />;
    return <Detalhe key={ped.id + ped.alterado} {...p} pedido={ped} />;
  }
  return <Lista {...p} />;
}

function Lista({ dados, agir }: PropsSecao) {
  const [status, setStatus] = useState<StatusPedido | "">("");
  const [busca, setBusca] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [marcados, setMarcados] = useState<string[]>([]);
  const [massa, setMassa] = useState("");

  const lista = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return dados.pedidos.filter((x) => {
      const dia = x.criado.slice(0, 10);
      return (
        (!status || x.status === status) &&
        (!de || dia >= de) &&
        (!ate || dia <= ate) &&
        (!t || `${x.numero} ${x.cliente.nome} ${x.cliente.email} ${x.cliente.telefone} ${x.itens.map((i) => i.nome).join(" ")}`.toLowerCase().includes(t))
      );
    });
  }, [dados.pedidos, status, busca, de, ate]);

  const aplicar = async () => {
    if (!massa || !marcados.length) return;
    if (massa === "excluir") {
      if (!confirm(`Excluir ${marcados.length} pedido(s) para sempre?`)) return;
      await agir({ acao: "excluir-pedidos", ids: marcados }, "Pedidos excluídos.");
    } else await agir({ acao: "status-pedido", ids: marcados, status: massa }, "Status atualizado.");
    setMarcados([]);
    setMassa("");
  };

  const exportar = () => {
    const linhas = [["Pedido", "Data", "Status", "Cliente", "E-mail", "Telefone", "Itens", "Subtotal", "Desconto", "Frete", "Total", "Pagamento", "Cidade", "UF"]];
    for (const x of lista)
      linhas.push([
        String(x.numero),
        dataBr(x.criado, true),
        STATUS_PEDIDO[x.status].nome,
        x.cliente.nome,
        x.cliente.email,
        x.cliente.telefone,
        x.itens.map((i) => `${i.qtd}x ${i.nome}${i.detalhe ? ` (${i.detalhe})` : ""}`).join("; "),
        (x.subtotal / 100).toFixed(2),
        (x.desconto / 100).toFixed(2),
        ((x.frete?.valor ?? 0) / 100).toFixed(2),
        (x.total / 100).toFixed(2),
        x.pagamento.nome,
        x.entrega?.cidade ?? "",
        x.entrega?.uf ?? "",
      ]);
    const csv = "﻿" + linhas.map((l) => l.map((c) => `"${c.replaceAll('"', '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const todos = lista.length > 0 && lista.every((x) => marcados.includes(x.id));

  return (
    <>
      <div className="la-titulo">
        <h1>Pedidos</h1>
        <button type="button" className="la-btn" onClick={exportar} disabled={!lista.length}>
          Exportar planilha (CSV)
        </button>
      </div>
      <p className="la-filtros-rapidos">
        <button type="button" aria-pressed={!status} onClick={() => setStatus("")}>
          Todos ({dados.pedidos.length})
        </button>
        {TODOS.map((s) => {
          const n = dados.pedidos.filter((x) => x.status === s).length;
          return n ? (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>
              {STATUS_PEDIDO[s].nome} ({n})
            </button>
          ) : null;
        })}
      </p>
      <div className="la-barra-filtros">
        <input className="la-input" type="search" placeholder="Buscar por número, cliente, e-mail ou produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <label className="la-filtro-data">
          De <input className="la-input" type="date" value={de} onChange={(e) => setDe(e.target.value)} />
        </label>
        <label className="la-filtro-data">
          Até <input className="la-input" type="date" value={ate} onChange={(e) => setAte(e.target.value)} />
        </label>
      </div>
      {marcados.length > 0 && (
        <div className="la-massa">
          <b>{marcados.length} selecionado(s)</b>
          <select className="la-input" value={massa} onChange={(e) => setMassa(e.target.value)} aria-label="Ação em massa">
            <option value="">Ações em massa…</option>
            {TODOS.map((s) => (
              <option key={s} value={s}>
                Mudar para: {STATUS_PEDIDO[s].nome}
              </option>
            ))}
            <option value="excluir">Excluir</option>
          </select>
          <button type="button" className="la-btn" onClick={aplicar} disabled={!massa}>
            Aplicar
          </button>
        </div>
      )}
      {lista.length === 0 ? (
        <Vazio titulo={dados.pedidos.length ? "Nenhum pedido com estes filtros" : "Nenhum pedido ainda"} texto={dados.pedidos.length ? "Mude os filtros para ver mais." : "Quando alguém comprar na loja, o pedido aparece aqui."} />
      ) : (
        <div className="la-tabela-area">
          <table className="la-tabela">
            <thead>
              <tr>
                <th className="la-col-check">
                  <input type="checkbox" aria-label="Selecionar todos" checked={todos} onChange={(e) => setMarcados(e.target.checked ? lista.map((x) => x.id) : [])} />
                </th>
                <th>Pedido</th>
                <th>Data</th>
                <th>Status</th>
                <th>Pagamento</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((x) => (
                <tr key={x.id}>
                  <td className="la-col-check">
                    <input type="checkbox" aria-label={`Selecionar pedido ${x.numero}`} checked={marcados.includes(x.id)} onChange={(e) => setMarcados((m) => (e.target.checked ? [...m, x.id] : m.filter((i) => i !== x.id)))} />
                  </td>
                  <td data-rotulo="Pedido">
                    <a href={`#pedido/${x.id}`} className="la-link-forte">
                      #{x.numero} {x.cliente.nome}
                    </a>
                    <small className="la-sub-linha">{x.itens.reduce((s, i) => s + i.qtd, 0)} item(ns) · {x.entrega ? `${x.entrega.cidade}/${x.entrega.uf}` : "sem entrega"}</small>
                  </td>
                  <td data-rotulo="Data">{dataBr(x.criado, true)}</td>
                  <td data-rotulo="Status">
                    <Selo cor={STATUS_PEDIDO[x.status].cor}>{STATUS_PEDIDO[x.status].nome}</Selo>
                  </td>
                  <td data-rotulo="Pagamento">{x.pagamento.nome}</td>
                  <td data-rotulo="Total">
                    <b>{brl(x.total)}</b>
                    {x.temSobConsulta && <small className="la-sub-linha">+ itens sob consulta</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Detalhe({ dados, agir, pedido }: PropsSecao & { pedido: Pedido }) {
  const [p, setP] = useState(pedido);
  const [nota, setNota] = useState("");
  const [paraCliente, setParaCliente] = useState(false);
  const [editando, setEditando] = useState(false);
  const cfg = dados.config;
  const modelo = cfg.emails.modelos[p.status];
  const mensagem = preencherModelo(modelo.texto, p, cfg.geral.nome);
  const fone = soDigitos(p.cliente.telefone);
  const zap = fone ? `https://wa.me/${fone.length <= 11 ? `55${fone}` : fone}?text=${encodeURIComponent(mensagem)}` : "";
  const mail = `mailto:${p.cliente.email}?subject=${encodeURIComponent(preencherModelo(modelo.assunto, p, cfg.geral.nome))}&body=${encodeURIComponent(`${mensagem}\n\n${cfg.emails.rodape}`)}`;
  const linkCliente = typeof window !== "undefined" ? `${location.origin}/?pedido=${p.numero}&chave=${p.chave}` : "";
  const e = p.entrega;

  return (
    <>
      <div className="la-titulo">
        <h1>
          Pedido #{p.numero} <Selo cor={STATUS_PEDIDO[p.status].cor}>{STATUS_PEDIDO[p.status].nome}</Selo>
        </h1>
        <div className="la-linha">
          <button type="button" className="la-btn" onClick={() => window.print()}>
            Imprimir
          </button>
          <a href="#pedidos" className="la-btn">
            Voltar aos pedidos
          </a>
        </div>
      </div>
      <p className="la-ajuda">
        Feito em {dataBr(p.criado, true)} · Pagamento: {p.pagamento.nome}
        {p.pagamento.pagoEm ? ` · pago em ${dataBr(p.pagamento.pagoEm, true)}` : ""}
      </p>

      <div className="la-editor">
        <div className="la-editor-principal">
          <Caixa titulo="Cliente e entrega" acoes={<button type="button" className="la-mini-link" onClick={() => setEditando((v) => !v)}>{editando ? "Fechar edição" : "Editar"}</button>}>
            {editando ? (
              <div className="la-grade">
                <Campo rotulo="Nome"><Texto valor={p.cliente.nome} mudar={(v) => setP({ ...p, cliente: { ...p.cliente, nome: v } })} /></Campo>
                <Campo rotulo="E-mail"><Texto valor={p.cliente.email} mudar={(v) => setP({ ...p, cliente: { ...p.cliente, email: v } })} /></Campo>
                <Campo rotulo="Telefone"><Texto valor={p.cliente.telefone} mudar={(v) => setP({ ...p, cliente: { ...p.cliente, telefone: v } })} /></Campo>
                <Campo rotulo="CPF"><Texto valor={p.cliente.cpf} mudar={(v) => setP({ ...p, cliente: { ...p.cliente, cpf: v } })} /></Campo>
                {e && (
                  <>
                    <Campo rotulo="CEP"><Texto valor={e.cep} mudar={(v) => setP({ ...p, entrega: { ...e, cep: v } })} /></Campo>
                    <Campo rotulo="Rua"><Texto valor={e.rua} mudar={(v) => setP({ ...p, entrega: { ...e, rua: v } })} /></Campo>
                    <Campo rotulo="Número"><Texto valor={e.numero} mudar={(v) => setP({ ...p, entrega: { ...e, numero: v } })} /></Campo>
                    <Campo rotulo="Complemento"><Texto valor={e.complemento} mudar={(v) => setP({ ...p, entrega: { ...e, complemento: v } })} /></Campo>
                    <Campo rotulo="Bairro"><Texto valor={e.bairro} mudar={(v) => setP({ ...p, entrega: { ...e, bairro: v } })} /></Campo>
                    <Campo rotulo="Cidade"><Texto valor={e.cidade} mudar={(v) => setP({ ...p, entrega: { ...e, cidade: v } })} /></Campo>
                    <Campo rotulo="UF"><Texto valor={e.uf} mudar={(v) => setP({ ...p, entrega: { ...e, uf: v.toUpperCase().slice(0, 2) } })} /></Campo>
                  </>
                )}
                <Campo rotulo="Observação do cliente" largo><Area valor={p.observacao} mudar={(v) => setP({ ...p, observacao: v })} linhas={2} /></Campo>
                <button type="button" className="la-btn la-btn-pri" onClick={async () => (await agir({ acao: "salvar-pedido", pedido: p }, "Pedido salvo.")).ok && setEditando(false)}>
                  Salvar
                </button>
              </div>
            ) : (
              <div className="la-cliente">
                <div>
                  <h4>Cliente</h4>
                  <p>
                    <b>{p.cliente.nome}</b>
                    <br />
                    <a href={`mailto:${p.cliente.email}`}>{p.cliente.email}</a>
                    <br />
                    {p.cliente.telefone}
                    {p.cliente.cpf && (
                      <>
                        <br />CPF {p.cliente.cpf}
                      </>
                    )}
                  </p>
                </div>
                <div>
                  <h4>Entrega</h4>
                  {e ? (
                    <p>
                      {e.rua}, {e.numero}
                      {e.complemento ? ` — ${e.complemento}` : ""}
                      <br />
                      {e.bairro} · {e.cidade}/{e.uf}
                      <br />
                      CEP {e.cep}
                    </p>
                  ) : (
                    <p>Sem endereço (retirada ou combinar).</p>
                  )}
                  {p.frete && <p className="la-ajuda">{p.frete.nome}</p>}
                </div>
                {p.observacao && (
                  <div className="largo">
                    <h4>Observação do cliente</h4>
                    <p>{p.observacao}</p>
                  </div>
                )}
              </div>
            )}
          </Caixa>

          <Caixa titulo="Itens">
            <div className="la-tabela-area">
              <table className="la-tabela la-itens">
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Preço</th>
                    <th>Qtd.</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {p.itens.map((i, k) => (
                    <tr key={k}>
                      <td data-rotulo="Produto">
                        <span className="la-item">
                          {i.imagem && <img src={i.imagem} alt="" />}
                          <span>
                            <b>{i.nome}</b>
                            {i.detalhe && <small className="la-sub-linha">{i.detalhe}</small>}
                            {i.sku && <small className="la-sub-linha">SKU {i.sku}</small>}
                          </span>
                        </span>
                      </td>
                      <td data-rotulo="Preço">{i.preco === null ? "Sob consulta" : brl(i.preco)}</td>
                      <td data-rotulo="Qtd.">× {i.qtd}</td>
                      <td data-rotulo="Total">{i.preco === null ? "—" : brl(i.preco * i.qtd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="la-totais">
              <div><dt>Subtotal</dt><dd>{brl(p.subtotal)}</dd></div>
              {p.desconto > 0 && <div><dt>Desconto{p.cupons.length ? ` (${p.cupons.join(", ")})` : ""}</dt><dd>− {brl(p.desconto)}</dd></div>}
              {p.frete && <div><dt>Frete: {p.frete.nome}</dt><dd>{p.frete.valor ? brl(p.frete.valor) : "Grátis"}</dd></div>}
              <div className="la-total"><dt>Total</dt><dd>{brl(p.total)}{p.temSobConsulta ? " + itens sob consulta" : ""}</dd></div>
            </dl>
          </Caixa>
        </div>

        <aside className="la-editor-lado">
          <Caixa titulo="Status do pedido">
            <select className="la-input" value={p.status} onChange={(ev) => agir({ acao: "status-pedido", ids: [p.id], status: ev.target.value }, "Status atualizado.")} aria-label="Status do pedido">
              {TODOS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_PEDIDO[s].nome}
                </option>
              ))}
            </select>
            <small className="la-ajuda">{STATUS_PEDIDO[p.status].texto} Cancelar ou reembolsar devolve o estoque.</small>
          </Caixa>

          <Caixa titulo="Avisar o cliente">
            <p className="la-msg">{mensagem}</p>
            <div className="la-linha">
              {zap && (
                <a className="la-btn la-btn-zap" href={zap} target="_blank" rel="noopener">
                  WhatsApp
                </a>
              )}
              <a className="la-btn" href={mail}>
                E-mail
              </a>
            </div>
            <small className="la-ajuda">Mensagem do modelo “{STATUS_PEDIDO[p.status].nome}” (Configurações › E-mails).</small>
            <button type="button" className="la-mini-link" onClick={() => navigator.clipboard?.writeText(linkCliente)}>
              Copiar link de acompanhamento do pedido
            </button>
          </Caixa>

          <Caixa titulo="Rastreio">
            <Campo rotulo="Transportadora">
              <Texto valor={p.rastreio?.transportadora} mudar={(v) => setP({ ...p, rastreio: { codigo: p.rastreio?.codigo ?? "", transportadora: v, link: p.rastreio?.link } })} placeholder="Correios / Frenet / Jadlog / Loggi" />
            </Campo>
            <Campo rotulo="Código">
              <Texto valor={p.rastreio?.codigo} mudar={(v) => setP({ ...p, rastreio: { codigo: v.toUpperCase(), transportadora: p.rastreio?.transportadora || "Correios", link: p.rastreio?.link } })} placeholder="Código de rastreio" />
            </Campo>
            <button type="button" className="la-btn" onClick={() => agir({ acao: "salvar-pedido", pedido: p }, "Rastreio salvo.")}>
              Salvar rastreio
            </button>
          </Caixa>

          <Caixa titulo="Notas do pedido">
            <Area valor={nota} mudar={setNota} linhas={3} placeholder="Escreva uma nota" />
            <Liga valor={paraCliente} mudar={setParaCliente} rotulo="Mostrar ao cliente" ajuda="Aparece no acompanhamento do pedido." />
            <button
              type="button"
              className="la-btn"
              disabled={!nota.trim()}
              onClick={async () => {
                if ((await agir({ acao: "nota-pedido", id: p.id, texto: nota, paraCliente }, "Nota adicionada.")).ok) setNota("");
              }}
            >
              Adicionar nota
            </button>
            <ul className="la-notas">
              {p.notas.map((n) => (
                <li key={n.id} className={n.paraCliente ? "cliente" : n.autor === "sistema" ? "sistema" : ""}>
                  <p>{n.texto}</p>
                  <small>
                    {dataBr(n.em, true)}
                    {n.paraCliente ? " · para o cliente" : ""}
                  </small>
                </li>
              ))}
            </ul>
          </Caixa>
        </aside>
      </div>
    </>
  );
}
