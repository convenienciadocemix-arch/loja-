"use client";

import { useMemo, useState } from "react";
import {
  calendarioDas,
  cnpjValido,
  formatarCnpj,
  fiscalPadrao,
  LINKS_MEI,
  LIMITE_FATURAMENTO_MEI,
  soDigitosCnpj,
  type ConfigFiscal,
  type FiscalLoja,
  type NotaFiscal,
  type StatusNota,
} from "@/lib/fiscal-mei";
import { brl, type Pedido } from "@/lib/loja-tipos";
import type { PropsSecao } from "./PainelLoja";
import { Area, Caixa, Campo, Dinheiro, Escolha, Numero, Selo, Texto, Vazio } from "./ui";

type Aba = "cnpj" | "das" | "notas";

function fiscalDe(dados: PropsSecao["dados"]): FiscalLoja {
  return dados.fiscal ?? fiscalPadrao();
}

export function MeiFiscal({ dados, agir, rota, ir }: PropsSecao) {
  const aba: Aba = rota[1] === "das" ? "das" : rota[1] === "notas" || rota[1] === "nota" ? "notas" : "cnpj";
  const fiscal = fiscalDe(dados);

  return (
    <>
      <div className="la-titulo">
        <h1>Meu CNPJ</h1>
      </div>
      <nav className="la-abas-config" aria-label="Áreas do CNPJ e notas">
        {(
          [
            ["cnpj", "Meu CNPJ / MEI"],
            ["das", "DAS e obrigações"],
            ["notas", "Notas fiscais"],
          ] as const
        ).map(([id, nome]) => (
          <button key={id} type="button" aria-current={aba === id ? "page" : undefined} onClick={() => ir(id === "cnpj" ? "mei" : `mei/${id}`)}>
            {nome}
          </button>
        ))}
      </nav>
      {aba === "cnpj" && <AbaCnpj fiscal={fiscal} agir={agir} />}
      {aba === "das" && <AbaDas fiscal={fiscal} agir={agir} />}
      {aba === "notas" && <AbaNotas fiscal={fiscal} pedidos={dados.pedidos} agir={agir} rota={rota} ir={ir} />}
    </>
  );
}

function AbaCnpj({ fiscal, agir }: { fiscal: FiscalLoja; agir: PropsSecao["agir"] }) {
  const [cnpj, setCnpj] = useState(fiscal.config.cnpj || fiscal.config.empresa?.cnpj || "");
  const [cfg, setCfg] = useState<ConfigFiscal>(fiscal.config);
  const [buscando, setBuscando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const mudou = JSON.stringify(cfg) !== JSON.stringify(fiscal.config);

  const consultar = async () => {
    const dig = soDigitosCnpj(cnpj);
    if (!cnpjValido(dig)) {
      alert("CNPJ inválido. Confira os 14 dígitos.");
      return;
    }
    setBuscando(true);
    const r = await agir({ acao: "consultar-cnpj", cnpj: dig }, "Dados do CNPJ carregados.");
    setBuscando(false);
    if (r.ok && r.r && typeof r.r === "object") {
      const emp = r.r as ConfigFiscal["empresa"];
      setCfg((x) => ({
        ...x,
        cnpj: formatarCnpj(dig),
        empresa: emp,
        regime: emp?.mei ? "mei" : x.regime,
      }));
      setCnpj(formatarCnpj(dig));
    }
  };

  const salvar = async () => {
    setSalvando(true);
    await agir({ acao: "salvar-fiscal-config", config: { ...cfg, cnpj: formatarCnpj(soDigitosCnpj(cnpj) || cfg.cnpj) } }, "Dados do CNPJ salvos.");
    setSalvando(false);
  };

  const e = cfg.empresa;

  return (
    <>
      <p className="la-ajuda">Cole o CNPJ do MEI (ou da empresa). A consulta busca os dados na Receita Federal (via BrasilAPI) e preenche razão social, CNAE, endereço e se é MEI.</p>
      <Caixa titulo="Consultar CNPJ">
        <div className="la-linha" style={{ flexWrap: "wrap", gap: 10 }}>
          <Campo rotulo="CNPJ">
            <Texto
              valor={cnpj}
              mudar={setCnpj}
              placeholder="00.000.000/0001-00"
              inputMode="numeric"
              onPaste={(ev) => {
                const t = ev.clipboardData.getData("text");
                if (t) {
                  ev.preventDefault();
                  setCnpj(formatarCnpj(soDigitosCnpj(t)));
                }
              }}
            />
          </Campo>
          <div className="la-campo" style={{ justifyContent: "flex-end" }}>
            <span className="la-rotulo">&nbsp;</span>
            <button type="button" className="la-btn la-btn-pri" onClick={consultar} disabled={buscando || soDigitosCnpj(cnpj).length !== 14}>
              {buscando ? "Consultando…" : "Colar / buscar dados do MEI"}
            </button>
          </div>
        </div>
        {soDigitosCnpj(cnpj).length === 14 && !cnpjValido(cnpj) && <p className="la-erro">Este CNPJ não passa na validação dos dígitos.</p>}
      </Caixa>

      {e && (
        <>
          <div className="la-cartoes">
            <div className="la-cartao-num">
              <small>Situação</small>
              <b style={{ fontSize: "1.05rem" }}>{e.situacao || "—"}</b>
              <span>{e.mei ? "Optante pelo MEI" : "Não identificado como MEI"}</span>
            </div>
            <div className="la-cartao-num">
              <small>Abertura</small>
              <b style={{ fontSize: "1.05rem" }}>{e.dataAbertura || "—"}</b>
              <span>{e.porte || e.naturezaJuridica}</span>
            </div>
            <div className="la-cartao-num">
              <small>CNPJ</small>
              <b style={{ fontSize: "1.05rem" }}>{e.cnpj}</b>
              <span>{e.nomeFantasia || e.razaoSocial}</span>
            </div>
            <div className="la-cartao-num">
              <small>Limite MEI / ano</small>
              <b style={{ fontSize: "1.05rem" }}>{brl(LIMITE_FATURAMENTO_MEI)}</b>
              <span>Faturamento bruto permitido</span>
            </div>
          </div>

          <Caixa titulo="Dados da empresa">
            <div className="la-grade">
              <Campo rotulo="Razão social" largo>
                <Texto valor={e.razaoSocial} mudar={() => {}} disabled />
              </Campo>
              <Campo rotulo="Nome fantasia">
                <Texto valor={e.nomeFantasia} mudar={() => {}} disabled />
              </Campo>
              <Campo rotulo="Natureza jurídica">
                <Texto valor={e.naturezaJuridica} mudar={() => {}} disabled />
              </Campo>
              <Campo rotulo="CNAE principal" largo>
                <Texto valor={e.cnae ? `${e.cnae} — ${e.cnaeDescricao}` : ""} mudar={() => {}} disabled />
              </Campo>
              <Campo rotulo="Endereço" largo>
                <Texto
                  valor={[e.endereco.logradouro, e.endereco.numero, e.endereco.complemento, e.endereco.bairro, e.endereco.cep, e.endereco.municipio, e.endereco.uf].filter(Boolean).join(", ")}
                  mudar={() => {}}
                  disabled
                />
              </Campo>
              <Campo rotulo="Telefone">
                <Texto valor={e.telefone} mudar={() => {}} disabled />
              </Campo>
              <Campo rotulo="E-mail">
                <Texto valor={e.email} mudar={() => {}} disabled />
              </Campo>
              {e.dataOpcaoMei && (
                <Campo rotulo="Opção pelo MEI em">
                  <Texto valor={e.dataOpcaoMei} mudar={() => {}} disabled />
                </Campo>
              )}
            </div>
            {e.cnaesSecundarios.length > 0 && (
              <div>
                <p className="la-sub-titulo">CNAEs secundários</p>
                <ul className="la-lista-simples">
                  {e.cnaesSecundarios.map((c) => (
                    <li key={c.codigo}>
                      <span>
                        {c.codigo} — {c.descricao}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="la-ajuda">Consulta em {new Date(e.consultadoEm).toLocaleString("pt-BR")} · Fonte: BrasilAPI / Receita Federal</p>
          </Caixa>
        </>
      )}

      <Caixa titulo="Complementos fiscais (editar e salvar)">
        <div className="la-grade">
          <Campo rotulo="Regime">
            <Escolha
              valor={cfg.regime}
              mudar={(v) => setCfg((x) => ({ ...x, regime: v as ConfigFiscal["regime"] }))}
              opcoes={[
                ["mei", "MEI"],
                ["simples", "Simples Nacional"],
                ["outro", "Outro"],
              ]}
            />
          </Campo>
          <Campo rotulo="Inscrição municipal (ISS)">
            <Texto valor={cfg.inscricaoMunicipal} mudar={(v) => setCfg((x) => ({ ...x, inscricaoMunicipal: v }))} />
          </Campo>
          <Campo rotulo="Inscrição estadual">
            <Texto valor={cfg.inscricaoEstadual} mudar={(v) => setCfg((x) => ({ ...x, inscricaoEstadual: v }))} placeholder="ISENTO" />
          </Campo>
          <Campo rotulo="Observações internas" largo>
            <Area valor={cfg.observacoes} mudar={(v) => setCfg((x) => ({ ...x, observacoes: v }))} linhas={2} />
          </Campo>
        </div>
      </Caixa>

      <Caixa titulo="Atalhos oficiais do MEI">
        <div className="lf-cats">
          <a className="lf-cat" href={LINKS_MEI.pgmei} target="_blank" rel="noopener">
            <b>Pagar DAS (PGMEI)</b>
            <span>Guia mensal</span>
          </a>
          <a className="lf-cat" href={LINKS_MEI.dasn} target="_blank" rel="noopener">
            <b>DASN-SIMEI</b>
            <span>Declaração anual</span>
          </a>
          <a className="lf-cat" href={LINKS_MEI.nfseNacional} target="_blank" rel="noopener">
            <b>NFS-e Nacional</b>
            <span>Emitir nota MEI</span>
          </a>
          <a className="lf-cat" href={LINKS_MEI.portal} target="_blank" rel="noopener">
            <b>Portal do Empreendedor</b>
            <span>gov.br</span>
          </a>
        </div>
      </Caixa>

      <div className={`la-salvar-fixo${mudou ? " mudou" : ""}`}>
        <span>{mudou ? "Há alterações não salvas." : "Tudo salvo."}</span>
        {mudou && (
          <button type="button" className="la-btn" onClick={() => setCfg(fiscal.config)}>
            Desfazer
          </button>
        )}
        <button type="button" className="la-btn la-btn-pri" onClick={salvar} disabled={!mudou || salvando}>
          {salvando ? "Salvando…" : "Salvar CNPJ / MEI"}
        </button>
      </div>
    </>
  );
}

function AbaDas({ fiscal, agir }: { fiscal: FiscalLoja; agir: PropsSecao["agir"] }) {
  const ano = new Date().getFullYear();
  const [anoCal, setAnoCal] = useState(ano);
  const [dasMensal, setDasMensal] = useState(fiscal.config.dasMensal);
  const [dia, setDia] = useState(fiscal.config.dasDiaVencimento);
  const [pagos, setPagos] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("la-das-pagos") || "[]") as string[];
    } catch {
      return [];
    }
  });

  const meses = useMemo(() => calendarioDas(anoCal, dia, new Set(pagos)), [anoCal, dia, pagos]);

  const marcarPago = (comp: string) => {
    const next = pagos.includes(comp) ? pagos.filter((x) => x !== comp) : [...pagos, comp];
    setPagos(next);
    localStorage.setItem("la-das-pagos", JSON.stringify(next));
  };

  const salvarValores = async () => {
    await agir(
      {
        acao: "salvar-fiscal-config",
        config: { ...fiscal.config, dasMensal, dasDiaVencimento: dia },
      },
      "Valores do DAS salvos.",
    );
  };

  return (
    <>
      <p className="la-ajuda">
        O MEI paga o <b>DAS</b> todo mês (em geral até o dia 20). A declaração anual <b>DASN-SIMEI</b> vai até 31 de maio. Marque aqui o que já pagou — o controle local ajuda no dia a dia; o pagamento oficial é no PGMEI.
      </p>
      <div className="la-cartoes">
        <div className="la-cartao-num">
          <small>DAS mensal (aprox.)</small>
          <b>{brl(dasMensal)}</b>
          <span>Ajuste conforme sua atividade</span>
        </div>
        <div className="la-cartao-num">
          <small>Vencimento</small>
          <b>Dia {dia}</b>
          <span>Próximo dia útil se cair em fim de semana</span>
        </div>
        <div className="la-cartao-num">
          <small>Em atraso</small>
          <b>{meses.filter((m) => m.status === "atrasado").length}</b>
          <span>competências</span>
        </div>
        <div className="la-cartao-num">
          <small>DASN-SIMEI</small>
          <b>31/05/{ano}</b>
          <span>Declaração do ano anterior</span>
        </div>
      </div>

      <Caixa titulo="Ajustar DAS">
        <div className="la-grade">
          <Campo rotulo="Valor mensal do DAS">
            <Dinheiro valor={dasMensal} mudar={(v) => setDasMensal(v ?? 0)} />
          </Campo>
          <Campo rotulo="Dia de vencimento">
            <Numero valor={dia} mudar={(v) => setDia(Math.min(28, Math.max(1, v ?? 20)))} min={1} max={28} />
          </Campo>
        </div>
        <button type="button" className="la-btn la-btn-pri" onClick={salvarValores}>
          Salvar valor do DAS
        </button>
      </Caixa>

      <Caixa
        titulo="Calendário DAS"
        acoes={
          <select className="la-input la-input-curto" value={anoCal} onChange={(e) => setAnoCal(Number(e.target.value))} aria-label="Ano">
            {[ano - 1, ano, ano + 1].map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        }
      >
        <div className="la-tabela-area">
          <table className="la-tabela">
            <thead>
              <tr>
                <th>Competência</th>
                <th>Vencimento</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {meses.map((m) => (
                <tr key={m.competencia}>
                  <td data-rotulo="Competência">{m.competenciaLabel}</td>
                  <td data-rotulo="Vencimento">{m.vencimentoLabel}</td>
                  <td data-rotulo="Status">
                    <Selo cor={m.status === "pago" ? "#1d7a3a" : m.status === "atrasado" ? "#b42318" : m.status === "aberto" ? "#b45309" : "#64748b"}>
                      {m.status === "pago" ? "Pago" : m.status === "atrasado" ? "Em atraso" : m.status === "aberto" ? "Em aberto" : "A vencer"}
                    </Selo>
                  </td>
                  <td data-rotulo="">
                    <button type="button" className="la-btn" onClick={() => marcarPago(m.competencia)}>
                      {pagos.includes(m.competencia) ? "Desmarcar" : "Marcar pago"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="la-ajuda">
          Gere a guia oficial em{" "}
          <a href={LINKS_MEI.pgmei} target="_blank" rel="noopener">
            PGMEI
          </a>
          . Declaração anual:{" "}
          <a href={LINKS_MEI.dasn} target="_blank" rel="noopener">
            DASN-SIMEI
          </a>
          .
        </p>
      </Caixa>
    </>
  );
}

function AbaNotas({
  fiscal,
  pedidos,
  agir,
  rota,
  ir,
}: {
  fiscal: FiscalLoja;
  pedidos: Pedido[];
  agir: PropsSecao["agir"];
  rota: string[];
  ir: (r: string) => void;
}) {
  const editId = rota[1] === "notas" && rota[2] && rota[2] !== "nova" ? rota[2] : rota[1] === "nota" ? rota[2] : "";
  const nova = rota[1] === "notas" && rota[2] === "nova";

  if (nova || editId) {
    const existente = fiscal.notas.find((n) => n.id === editId);
    return <EditorNota nota={existente} fiscal={fiscal} pedidos={pedidos} agir={agir} ir={ir} />;
  }

  const [cfg, setCfg] = useState(fiscal.config);

  const salvarEmissor = async () => {
    await agir({ acao: "salvar-fiscal-config", config: cfg }, "Configuração do emissor salva.");
  };

  return (
    <>
      <div className="la-titulo" style={{ marginTop: 0 }}>
        <h2>Notas fiscais</h2>
        <a href="#mei/notas/nova" className="la-btn la-btn-pri">
          Nova nota
        </a>
      </div>
      <p className="la-ajuda">
        Monte a nota a partir de um pedido ou avulsa. MEI emite pela{" "}
        <a href={LINKS_MEI.nfseNacional} target="_blank" rel="noopener">
          NFS-e Nacional
        </a>
        . Se tiver token Focus NFe (ou compatível), a loja tenta emitir pela API; senão, você gera no portal e cola número/PDF aqui.
      </p>

      <Caixa titulo="Emissor (opcional)">
        <div className="la-grade">
          <Campo rotulo="Token da API (Focus NFe / similar)" ajuda="Deixe vazio para só controlar rascunhos e links manuais.">
            <Texto valor={cfg.emissorToken} mudar={(v) => setCfg((x) => ({ ...x, emissorToken: v }))} type="password" autoComplete="new-password" />
          </Campo>
          <Campo rotulo="Ambiente">
            <Escolha
              valor={cfg.emissorAmbiente}
              mudar={(v) => setCfg((x) => ({ ...x, emissorAmbiente: v as ConfigFiscal["emissorAmbiente"] }))}
              opcoes={[
                ["homologacao", "Homologação (teste)"],
                ["producao", "Produção"],
              ]}
            />
          </Campo>
          <Campo rotulo="Próximo nº NFS-e">
            <Numero valor={cfg.proximoNumeroNfse} mudar={(v) => setCfg((x) => ({ ...x, proximoNumeroNfse: v ?? 1 }))} min={1} />
          </Campo>
        </div>
        <p className="la-ajuda">{cfg.emissorToken ? "Token preenchido — a emissão tentará a API." : "Sem token — emissão manual no portal NFS-e Nacional."}</p>
        <button type="button" className="la-btn" onClick={salvarEmissor}>
          Salvar emissor
        </button>
      </Caixa>

      {fiscal.notas.length === 0 ? (
        <Vazio titulo="Nenhuma nota ainda" texto="Crie a partir de um pedido pago ou avulsa para controlar NFS-e do MEI." acao={<a href="#mei/notas/nova" className="la-btn la-btn-pri">Criar nota</a>} />
      ) : (
        <div className="la-tabela-area">
          <table className="la-tabela">
            <thead>
              <tr>
                <th>Número</th>
                <th>Cliente</th>
                <th>Valor</th>
                <th>Status</th>
                <th>Pedido</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {fiscal.notas.map((n) => (
                <tr key={n.id}>
                  <td data-rotulo="Número">
                    <a href={`#mei/notas/${n.id}`} className="la-link-forte">
                      {n.numero || "Rascunho"}
                    </a>
                    <small className="la-sub-linha">{n.tipo.toUpperCase()} · {n.competencia}</small>
                  </td>
                  <td data-rotulo="Cliente">{n.clienteNome}</td>
                  <td data-rotulo="Valor">{brl(n.valor)}</td>
                  <td data-rotulo="Status">
                    <Selo cor={corStatus(n.status)}>{n.status}</Selo>
                  </td>
                  <td data-rotulo="Pedido">{n.pedidoNumero ? `#${n.pedidoNumero}` : "—"}</td>
                  <td data-rotulo="">
                    <span className="la-linha-acoes">
                      <a href={`#mei/notas/${n.id}`}>Abrir</a>
                      {n.urlPdf && (
                        <a href={n.urlPdf} target="_blank" rel="noopener">
                          PDF
                        </a>
                      )}
                      <button type="button" className="la-perigo" onClick={() => confirm("Excluir esta nota?") && agir({ acao: "excluir-nota-fiscal", id: n.id }, "Nota excluída.")}>
                        Excluir
                      </button>
                    </span>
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

function corStatus(s: StatusNota) {
  if (s === "emitida") return "#1d7a3a";
  if (s === "cancelada" || s === "erro") return "#b42318";
  return "#b45309";
}

function EditorNota({
  nota,
  fiscal,
  pedidos,
  agir,
  ir,
}: {
  nota?: NotaFiscal;
  fiscal: FiscalLoja;
  pedidos: Pedido[];
  agir: PropsSecao["agir"];
  ir: (r: string) => void;
}) {
  const vendaveis = pedidos.filter((p) => ["processando", "enviado", "concluido", "aguardando"].includes(p.status));
  const [n, setN] = useState<NotaFiscal>(
    () =>
      nota ?? {
        id: "",
        numero: String(fiscal.config.proximoNumeroNfse),
        serie: "1",
        tipo: "nfse",
        status: "rascunho",
        clienteNome: "",
        clienteDoc: "",
        descricao: "Prestação de serviços / venda conforme pedido",
        valor: 0,
        competencia: new Date().toISOString().slice(0, 7),
        criado: "",
        alterado: "",
      },
  );
  const [salvando, setSalvando] = useState(false);

  const doPedido = (id: string) => {
    const p = pedidos.find((x) => x.id === id);
    if (!p) return;
    setN((x) => ({
      ...x,
      pedidoId: p.id,
      pedidoNumero: p.numero,
      clienteNome: p.cliente.nome,
      clienteDoc: p.cliente.cpf ?? "",
      valor: p.total,
      descricao: p.itens.map((i) => `${i.qtd}x ${i.nome}`).join("; ").slice(0, 500),
    }));
  };

  const salvar = async (emitir = false) => {
    if (!n.clienteNome.trim()) return alert("Informe o nome do cliente.");
    if (n.valor <= 0) return alert("Informe o valor da nota.");
    setSalvando(true);
    const r = await agir({ acao: "salvar-nota-fiscal", nota: n, emitir }, emitir ? "Nota enviada ao emissor." : "Nota salva.");
    setSalvando(false);
    if (r.ok) ir(typeof r.r === "string" ? `mei/notas/${r.r}` : "mei/notas");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void salvar(false);
      }}
    >
      <div className="la-titulo">
        <h2>{nota ? `Nota ${nota.numero || "rascunho"}` : "Nova nota fiscal"}</h2>
        <div className="la-linha">
          <a href="#mei/notas" className="la-btn">
            Voltar
          </a>
          <button type="submit" className="la-btn la-btn-pri" disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar"}
          </button>
          <button type="button" className="la-btn la-btn-pri" disabled={salvando} onClick={() => void salvar(true)}>
            {fiscal.config.emissorToken ? "Emitir pela API" : "Marcar como emitida"}
          </button>
        </div>
      </div>

      {!fiscal.config.empresa?.cnpj && !fiscal.config.cnpj && <p className="la-faixa">Cadastre o CNPJ na aba Meu CNPJ antes de emitir.</p>}

      <Caixa titulo="Dados da nota">
        <div className="la-grade">
          <Campo rotulo="Gerar a partir do pedido" largo>
            <select className="la-input" value={n.pedidoId ?? ""} onChange={(e) => doPedido(e.target.value)}>
              <option value="">Avulsa (sem pedido)</option>
              {vendaveis.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.numero} — {p.cliente.nome} — {brl(p.total)}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Tipo">
            <Escolha
              valor={n.tipo}
              mudar={(v) => setN((x) => ({ ...x, tipo: v as NotaFiscal["tipo"] }))}
              opcoes={[
                ["nfse", "NFS-e (serviço / MEI)"],
                ["nfce", "NFC-e (consumo)"],
                ["nfe", "NF-e (produto)"],
              ]}
            />
          </Campo>
          <Campo rotulo="Número">
            <Texto valor={n.numero} mudar={(v) => setN((x) => ({ ...x, numero: v }))} />
          </Campo>
          <Campo rotulo="Série">
            <Texto valor={n.serie} mudar={(v) => setN((x) => ({ ...x, serie: v }))} />
          </Campo>
          <Campo rotulo="Competência (AAAA-MM)">
            <Texto valor={n.competencia} mudar={(v) => setN((x) => ({ ...x, competencia: v }))} placeholder="2026-03" />
          </Campo>
          <Campo rotulo="Cliente">
            <Texto valor={n.clienteNome} mudar={(v) => setN((x) => ({ ...x, clienteNome: v }))} />
          </Campo>
          <Campo rotulo="CPF/CNPJ do cliente">
            <Texto valor={n.clienteDoc} mudar={(v) => setN((x) => ({ ...x, clienteDoc: v }))} />
          </Campo>
          <Campo rotulo="Valor">
            <Dinheiro valor={n.valor} mudar={(v) => setN((x) => ({ ...x, valor: v ?? 0 }))} />
          </Campo>
          <Campo rotulo="Descrição dos serviços/itens" largo>
            <Area valor={n.descricao} mudar={(v) => setN((x) => ({ ...x, descricao: v }))} linhas={3} />
          </Campo>
          <Campo rotulo="Link do PDF (após emitir no portal)">
            <Texto valor={n.urlPdf ?? ""} mudar={(v) => setN((x) => ({ ...x, urlPdf: v }))} type="url" placeholder="https://" />
          </Campo>
          <Campo rotulo="Protocolo / chave">
            <Texto valor={n.protocolo ?? ""} mudar={(v) => setN((x) => ({ ...x, protocolo: v }))} />
          </Campo>
          <Campo rotulo="Status">
            <Escolha
              valor={n.status}
              mudar={(v) => setN((x) => ({ ...x, status: v as StatusNota }))}
              opcoes={[
                ["rascunho", "Rascunho"],
                ["emitida", "Emitida"],
                ["cancelada", "Cancelada"],
                ["erro", "Erro"],
              ]}
            />
          </Campo>
        </div>
        {n.erro && <p className="la-erro">{n.erro}</p>}
        <p className="la-ajuda">
          Sem API: salve o rascunho, emita em{" "}
          <a href={LINKS_MEI.nfseNacional} target="_blank" rel="noopener">
            NFS-e Nacional
          </a>{" "}
          com o CNPJ do MEI e cole o PDF/número aqui.
        </p>
      </Caixa>
    </form>
  );
}
