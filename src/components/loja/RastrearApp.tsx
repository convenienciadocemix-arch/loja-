"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  detectarTransportadora,
  montarRastreio,
  type PedidoResumoRastreio,
  type EventoRastreio,
  type ResultadoRastreio,
  TRANSPORTADORAS_SUPORTADAS,
} from "@/lib/rastreio";
import { linkWhatsapp } from "@/lib/marca";
import { useMarca } from "./MarcaContexto";
import { MolduraPagina } from "./MolduraPagina";

function etapaAtual(eventos: EventoRastreio[]): number {
  if (!eventos.length) return 0;
  const texto = eventos.map((e) => `${e.status} ${e.detalhe ?? ""}`).join(" ").toLowerCase();
  if (/entregue ao destinat|objeto entregue|entrega efetuada|entregue/.test(texto)) return 4;
  if (/saiu para entrega|aguardando retirada/.test(texto)) return 3;
  if (/em tr[aâ]nsito|encaminhado|transfer[eê]ncia|chegou/.test(texto)) return 2;
  return 1;
}

export function RastrearApp() {
  const marca = useMarca();
  const params = useSearchParams();
  const inicial = params.get("codigo") ?? "";
  const [codigo, setCodigo] = useState(inicial);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<ResultadoRastreio | null>(null);
  const [copiado, setCopiado] = useState(false);

  // Detecção instantânea da transportadora enquanto o cliente digita o código
  const previa = useMemo(() => {
    const limpo = codigo.trim();
    if (limpo.length < 4) return null;
    return detectarTransportadora(limpo);
  }, [codigo]);

  const consultar = useCallback(async (valor: string) => {
    const q = valor.trim();
    if (q.length < 4) {
      setErro("Digite o código de rastreio (ex.: AA123456789BR) ou o número do pedido.");
      return;
    }
    setErro("");
    setCarregando(true);
    try {
      const r = await fetch(`/api/rastrear?codigo=${encodeURIComponent(q)}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) setErro(j.erro ?? "Não foi possível consultar este código.");
      else setResultado(montarRastreio(q, (j as { pedido?: PedidoResumoRastreio }).pedido));
    } catch {
      setErro("Erro de conexão ao consultar o rastreamento. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (inicial.trim().length >= 4) consultar(inicial);
  }, [inicial, consultar]);

  function copiarCodigo(texto: string) {
    navigator.clipboard?.writeText(texto).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  }

  const etapa = resultado ? etapaAtual(resultado.eventos) : 0;

  return (
    <MolduraPagina>
      <nav className="lj-migalha" aria-label="Você está em">
        <Link href="/">Loja</Link>
        <span>/</span>
        <span>Rastrear Pedido</span>
      </nav>

      <section className="rt-caixa" aria-label="Consulta de rastreamento">
        <h1>Rastrear Pedido</h1>
        <p>
          Digite o código de rastreio (Correios ou transportadora) ou o número do seu pedido da loja. Nós identificamos a
          transportadora automaticamente pelo código e buscamos na base dos Correios.
        </p>

        <form
          className="rt-form"
          onSubmit={(e) => {
            e.preventDefault();
            consultar(codigo);
          }}
        >
          <div className="rt-input-wrap">
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Ex.: AA123456789BR, código da transportadora ou #1001"
              aria-label="Código de rastreio ou número do pedido"
            />
          </div>
          <button type="submit" disabled={carregando}>
            {carregando ? "Buscando…" : "Rastrear agora"}
          </button>
        </form>

        {previa && (
          <div className="rt-detectado-live" role="status" aria-live="polite">
            <span className="rt-dot" />
            <span>
              Identificado automaticamente: <strong>{previa.nome}</strong>
              {previa.servico ? ` · ${previa.servico}` : ""}
            </span>
          </div>
        )}
      </section>

      {erro && (
        <div className="rt-resultado">
          <p className="ct-alerta erro">{erro}</p>
        </div>
      )}

      {resultado && (
        <section className="rt-resultado" aria-label="Resultado do rastreamento">
          {/* Resumo da transportadora identificada */}
          <div className="ct-card">
            <div className="rt-header-res">
              <div>
                <span className="rt-transp-pill" style={{ background: resultado.transportadora.cor }}>
                  {resultado.transportadora.nome}
                  {resultado.transportadora.servico ? ` · ${resultado.transportadora.servico}` : ""}
                </span>
                <h2 className="rt-codigo-grande">{resultado.codigo}</h2>
                <p className="rt-desc">{resultado.transportadora.descricao}</p>
              </div>
              <div className="rt-acoes">
                {!resultado.transportadora.ehPedidoLoja && (
                  <>
                    <button
                      type="button"
                      className="ct-btn sm claro"
                      onClick={() => copiarCodigo(resultado.transportadora.codigoLimpo)}
                    >
                      {copiado ? "Código copiado!" : "Copiar código"}
                    </button>
                    <a
                      href={resultado.transportadora.urlOficial}
                      target="_blank"
                      rel="noopener"
                      className="ct-btn sm"
                    >
                      Abrir nos {resultado.transportadora.ehCorreios ? "Correios" : resultado.transportadora.nome}
                    </a>
                    {resultado.transportadora.urlAgregador !== resultado.transportadora.urlOficial && (
                      <a
                        href={resultado.transportadora.urlAgregador}
                        target="_blank"
                        rel="noopener"
                        className="ct-btn sm ouro"
                      >
                        Melhor Rastreio
                      </a>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Resumo do pedido da loja, quando encontrado */}
            {resultado.pedido && (
              <div className="ct-pedido" style={{ marginTop: 16 }}>
                <div className="ct-pedido-topo">
                  <div>
                    <span className="ct-pedido-num">Pedido da loja #{resultado.pedido.numero}</span>{" "}
                    <small style={{ color: "var(--tinta-3)" }}>
                      · {resultado.pedido.itensQtd} {resultado.pedido.itensQtd === 1 ? "item" : "itens"} ·{" "}
                      {new Date(resultado.pedido.criado).toLocaleDateString("pt-BR")}
                    </small>
                  </div>
                  <span className="ct-status" style={{ background: resultado.pedido.statusCor }}>
                    {resultado.pedido.statusNome}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--tinta-2)" }}>
                  {resultado.pedido.statusTexto}
                  {resultado.pedido.freteNome ? ` · Entrega: ${resultado.pedido.freteNome}` : ""}
                </p>
              </div>
            )}

            {/* Eventos encontrados na base dos Correios */}
            {resultado.eventos.length > 0 ? (
              <>
                <div className="rt-etapas" aria-label="Andamento da entrega">
                  {[
                    [1, "Postado"],
                    [2, "Em trânsito"],
                    [3, "Saiu para entrega"],
                    [4, "Entregue"],
                  ].map(([n, rotulo]) => {
                    const num = Number(n);
                    const cls = num === etapa ? "rt-etapa atual" : num < etapa ? "rt-etapa ativa" : "rt-etapa";
                    return (
                      <div key={num} className={cls}>
                        {rotulo}
                      </div>
                    );
                  })}
                </div>

                <ol className="rt-timeline">
                  {resultado.eventos.map((ev, i) => (
                    <li key={i} className="rt-ev">
                      <div className="rt-ev-status">{ev.status}</div>
                      <div className="rt-ev-meta">
                        {[ev.data, ev.hora, ev.local].filter(Boolean).join(" · ")}
                      </div>
                      {ev.detalhe && <div className="rt-ev-det">{ev.detalhe}</div>}
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              resultado.aviso && (
                <div className="ct-alerta info" style={{ marginTop: 16 }}>
                  {resultado.aviso}
                </div>
              )
            )}

            <div style={{ marginTop: 18, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <a
                href={linkWhatsapp(marca.contato.whatsapp, `Olá! Preciso de ajuda para rastrear o código ${resultado.codigo} na loja ${marca.nome}.`)}
                target="_blank"
                rel="noopener"
                className="ct-btn sm claro"
              >
                Precisa de ajuda? Falar no WhatsApp
              </a>
              <Link href="/conta/?aba=pedidos" className="ct-btn sm claro">
                Ver meus pedidos
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Guia de códigos reconhecidos automaticamente */}
      <section className="rt-suporte" aria-label="Transportadoras identificadas automaticamente">
        <h2>Transportadoras identificadas automaticamente pelo código</h2>
        <div className="rt-grid-transp">
          {TRANSPORTADORAS_SUPORTADAS.map((t) => (
            <div key={t.nome} className="rt-item-transp">
              <strong>{t.nome}</strong>
              <code>{t.exemplo}</code>
              <span>{t.detalhe}</span>
            </div>
          ))}
        </div>
      </section>
    </MolduraPagina>
  );
}
