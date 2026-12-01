"use client";

import { useMemo, useState } from "react";
import {
  CARGO_ECOMMERCE,
  CATS_GERAIS,
  CATS_LOJA_VIRTUAL,
  type Despesa,
  ESCOPO_NOME,
  type EscopoCusto,
  FORMA_PAGAMENTO_NOME,
  type FormaPagamentoFin,
  type Funcionario,
  financeiroPadrao,
  indicadores,
  mensalizar,
  nomeCategoria,
  novaDespesa,
  novoFuncionario,
  PERIODICIDADE_NOME,
  type Periodicidade,
  pontoEquilibrio,
  REGIME_NOME,
  type RegimeContrato,
  totalDespesasMensais,
  totalEquipeMensal,
  custoMensalFuncionario,
} from "@/lib/financeiro";
import { brl, type Pedido } from "@/lib/loja-tipos";
import type { PropsSecao } from "./PainelLoja";
import { Area, Caixa, Campo, Dinheiro, Escolha, Liga, Numero, Selo, Texto, Vazio } from "./ui";

const VENDA = new Set(["processando", "enviado", "concluido"]);
const CAT_OPTS = [...CATS_LOJA_VIRTUAL, ...CATS_GERAIS].map((c) => [c.id, c.nome] as [string, string]);

type Aba = "painel" | "despesas" | "virtual" | "equipe" | "crescimento";

function finDe(dados: PropsSecao["dados"]) {
  return dados.financeiro ?? financeiroPadrao();
}

function faturamentoMes(pedidos: Pedido[]) {
  const inicio = new Date().toISOString().slice(0, 8) + "01";
  return pedidos.filter((p) => VENDA.has(p.status) && p.criado.slice(0, 10) >= inicio).reduce((s, p) => s + p.total, 0);
}

function serieMensal(pedidos: Pedido[], meses = 6) {
  const agora = new Date();
  const out: { chave: string; rotulo: string; bruto: number }[] = [];
  for (let i = meses - 1; i >= 0; i--) {
    const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
    const chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const rotulo = d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
    const bruto = pedidos.filter((p) => VENDA.has(p.status) && p.criado.slice(0, 7) === chave).reduce((s, p) => s + p.total, 0);
    out.push({ chave, rotulo, bruto });
  }
  return out;
}

/** Seção Financeiro do painel: custos, equipe e planejamento — tudo manual, sem despesas inventadas. */
export function Financeiro(p: PropsSecao) {
  const secao = p.rota[0];
  const id = p.rota[1];
  if (secao === "despesa") {
    const d = id === "nova" ? novaDespesa() : finDe(p.dados).despesas.find((x) => x.id === id);
    if (!d) return <Vazio titulo="Despesa não encontrada" texto="Ela pode ter sido excluída." acao={<a href="#financeiro/despesas" className="la-btn">Ver despesas</a>} />;
    return <EditorDespesa key={d.id || "nova"} {...p} despesa={d} />;
  }
  if (secao === "funcionario") {
    const modelo = id === "ecommerce";
    const f = id === "novo" || modelo ? novoFuncionario(modelo) : finDe(p.dados).equipe.find((x) => x.id === id);
    if (!f) return <Vazio titulo="Colaborador não encontrado" texto="Ele pode ter sido removido." acao={<a href="#financeiro/equipe" className="la-btn">Ver equipe</a>} />;
    return <EditorFuncionario key={f.id || id} {...p} funcionario={f} />;
  }

  const aba = (["despesas", "virtual", "equipe", "crescimento"].includes(p.rota[1] ?? "") ? p.rota[1] : "painel") as Aba;
  const fin = finDe(p.dados);
  const ind = indicadores(fin);
  const fatMes = faturamentoMes(p.dados.pedidos);
  const pct = fatMes > 0 ? Math.round((ind.operacao / fatMes) * 1000) / 10 : null;

  return (
    <>
      <div className="la-titulo">
        <h1>Financeiro</h1>
      </div>
      <p className="la-ajuda" style={{ marginTop: -8, marginBottom: 14 }}>
        Cadastre só o que existir de verdade. O painel começa vazio: sem aluguel, sem salários e sem despesas inventadas.
      </p>
      <nav className="lf-abas" aria-label="Áreas do financeiro">
        {(
          [
            ["painel", "Painel de custos"],
            ["despesas", "Despesas"],
            ["virtual", "Loja virtual"],
            ["equipe", "Equipe e RH"],
            ["crescimento", "Planejamento"],
          ] as const
        ).map(([idA, nome]) => (
          <a key={idA} href={`#financeiro/${idA === "painel" ? "" : idA}`.replace(/\/$/, "")} aria-current={aba === idA ? "page" : undefined}>
            {nome}
          </a>
        ))}
      </nav>

      {aba === "painel" && <PainelCustos ind={ind} fatMes={fatMes} pct={pct} pedidos={p.dados.pedidos} fin={fin} />}
      {aba === "despesas" && <ListaDespesas {...p} filtro={() => true} titulo="Todas as despesas" />}
      {aba === "virtual" && <CustosVirtual {...p} />}
      {aba === "equipe" && <ListaEquipe {...p} />}
      {aba === "crescimento" && <Simulador {...p} />}
    </>
  );
}

function PainelCustos({
  ind,
  fatMes,
  pct,
  pedidos,
  fin,
}: {
  ind: ReturnType<typeof indicadores>;
  fatMes: number;
  pct: number | null;
  pedidos: Pedido[];
  fin: ReturnType<typeof finDe>;
}) {
  const serie = serieMensal(pedidos, 6);
  const maxFat = Math.max(1, ...serie.map((s) => s.bruto));
  const custoMes = ind.operacao;
  const barras = [
    ["Loja virtual", ind.lojaVirtual],
    ["Loja física", ind.lojaFisica],
    ["Equipe", ind.equipe],
    ["Tecnologia", ind.tecnologia],
    ["Marketing", ind.marketing],
    ["Fixos", ind.fixos],
    ["Variáveis", ind.variaveis],
  ] as const;
  const maxB = Math.max(1, ...barras.map(([, v]) => v));

  return (
    <>
      <div className="la-cartoes">
        <div className="la-cartao-num"><small>Custo da loja virtual</small><b>{brl(ind.lojaVirtual)}</b><span>média mensal</span></div>
        <div className="la-cartao-num"><small>Custo da loja física</small><b>{brl(ind.lojaFisica)}</b><span>média mensal</span></div>
        <div className="la-cartao-num"><small>Custo com equipe</small><b>{brl(ind.equipe)}</b><span>{fin.equipe.filter((f) => f.status === "ativo").length} ativo(s)</span></div>
        <div className="la-cartao-num"><small>Custo total de operação</small><b>{brl(ind.operacao)}</b><span>{pct !== null ? `${pct}% do faturamento do mês` : "sem vendas no mês"}</span></div>
      </div>
      <div className="la-duas">
        <Caixa titulo="Comparativo de custos (mensal)">
          <ul className="lf-barras">
            {barras.map(([nome, v]) => (
              <li key={nome}>
                <span>{nome}</span>
                <i style={{ width: `${Math.max(4, (v / maxB) * 100)}%` }} />
                <b>{brl(v)}</b>
              </li>
            ))}
          </ul>
        </Caixa>
        <Caixa titulo="Faturamento × custo mensal">
          <ul className="lf-serie">
            {serie.map((s) => (
              <li key={s.chave}>
                <span>{s.rotulo}</span>
                <div className="lf-serie-col">
                  <i className="fat" style={{ height: `${Math.max(4, (s.bruto / maxFat) * 100)}%` }} title={`Vendas ${brl(s.bruto)}`} />
                  <i className="custo" style={{ height: `${Math.max(4, (custoMes / maxFat) * 100)}%` }} title={`Custo atual ${brl(custoMes)}`} />
                </div>
                <small>{brl(s.bruto)}</small>
              </li>
            ))}
          </ul>
          <p className="la-ajuda">Barras azuis: vendas do mês. Laranja: custo operacional atual (despesas ativas + equipe ativa).</p>
          <p className="la-ajuda">Faturamento deste mês: <b>{brl(fatMes)}</b> · Lucro estimado do mês: <b>{brl(fatMes - custoMes)}</b></p>
        </Caixa>
      </div>
      {fin.despesas.length === 0 && fin.equipe.length === 0 && (
        <Vazio
          titulo="Nenhum custo cadastrado"
          texto="Comece pela internet ou pelos custos da loja virtual. Nada é criado automaticamente."
          acao={
            <>
              <a href="#despesa/nova" className="la-btn la-btn-pri">Cadastrar despesa</a>
              <a href="#financeiro/virtual" className="la-btn">Custos da loja virtual</a>
            </>
          }
        />
      )}
    </>
  );
}

function ListaDespesas({ dados, agir, filtro, titulo }: PropsSecao & { filtro: (d: Despesa) => boolean; titulo: string }) {
  const lista = finDe(dados).despesas.filter(filtro);
  return (
    <>
      <div className="la-titulo">
        <h2 style={{ margin: 0, font: "800 1.15rem var(--font-nunito)" }}>{titulo}</h2>
        <a href="#despesa/nova" className="la-btn la-btn-pri">Nova despesa</a>
      </div>
      {lista.length === 0 ? (
        <Vazio titulo="Lista vazia" texto="Cadastre manualmente cada custo. Não há aluguel nem valores presumidos." acao={<a href="#despesa/nova" className="la-btn la-btn-pri">Cadastrar</a>} />
      ) : (
        <div className="la-tabela-area">
          <table className="la-tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Categoria</th>
                <th>Valor</th>
                <th>Mensal</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((d) => (
                <tr key={d.id}>
                  <td data-rotulo="Nome">
                    <a href={`#despesa/${d.id}`} className="la-link-forte">{d.nome}</a>
                    <small className="la-sub-linha">{ESCOPO_NOME[d.escopo]} · {PERIODICIDADE_NOME[d.periodicidade]} · {d.natureza}</small>
                    <span className="la-linha-acoes">
                      <a href={`#despesa/${d.id}`}>Editar</a>
                      <button type="button" onClick={() => agir({ acao: "salvar-despesa", despesa: { ...d, ativo: !d.ativo } }, d.ativo ? "Despesa pausada." : "Despesa ativada.")}>{d.ativo ? "Desativar" : "Ativar"}</button>
                      <button type="button" className="la-perigo" onClick={() => confirm(`Excluir “${d.nome}”?`) && agir({ acao: "excluir-despesa", id: d.id }, "Despesa excluída.")}>Excluir</button>
                    </span>
                  </td>
                  <td data-rotulo="Categoria">{nomeCategoria(d.categoria)}</td>
                  <td data-rotulo="Valor">{brl(d.valor)}</td>
                  <td data-rotulo="Mensal">{brl(mensalizar(d.valor, d.periodicidade))}</td>
                  <td data-rotulo="Status">
                    {!d.ativo ? <Selo cor="#6b7280">Desativada</Selo> : <Selo cor={d.status === "ativa" ? "#1d7a3a" : "#b45309"}>{d.status}</Selo>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="la-ajuda">Total mensal desta lista (ativas): <b>{brl(totalDespesasMensais(lista))}</b></p>
    </>
  );
}

function CustosVirtual(p: PropsSecao) {
  return (
    <>
      <Caixa titulo="CUSTOS DA LOJA VIRTUAL">
        <p className="la-ajuda">Categorias prontas para você cadastrar — nenhuma vem com valor preenchido.</p>
        <div className="lf-cats">
          {CATS_LOJA_VIRTUAL.map((c) => (
            <a key={c.id} href={`#despesa/nova?cat=${c.id}`} className="lf-cat" onClick={(e) => { e.preventDefault(); location.hash = "despesa/nova"; sessionStorage.setItem("lf-cat", c.id); }}>
              <b>{c.nome}</b>
              <span>Cadastrar</span>
            </a>
          ))}
        </div>
      </Caixa>
      <ListaDespesas {...p} filtro={(d) => d.escopo === "loja-virtual"} titulo="Despesas da loja virtual" />
    </>
  );
}

function ListaEquipe({ dados, agir }: PropsSecao) {
  const equipe = finDe(dados).equipe;
  return (
    <>
      <div className="la-titulo">
        <h2 style={{ margin: 0, font: "800 1.15rem var(--font-nunito)" }}>Equipe e Recursos Humanos</h2>
        <div className="la-linha">
          <a href="#funcionario/ecommerce" className="la-btn">Modelo: Operador E-commerce</a>
          <a href="#funcionario/novo" className="la-btn la-btn-pri">Novo colaborador</a>
        </div>
      </div>
      <p className="la-ajuda">Preparada para contratações futuras. Cadastros em status “simulado” não entram no custo operacional até você marcar como ativo.</p>
      {equipe.length === 0 ? (
        <Vazio
          titulo="Nenhum colaborador cadastrado"
          texto="Você ainda não tem funcionários no sistema. Use o modelo de Operador de E-commerce para simular uma contratação."
          acao={<a href="#funcionario/ecommerce" className="la-btn la-btn-pri">Preparar cargo de e-commerce</a>}
        />
      ) : (
        <div className="la-tabela-area">
          <table className="la-tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Cargo</th>
                <th>Custo mensal</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {equipe.map((f) => (
                <tr key={f.id}>
                  <td data-rotulo="Nome">
                    <a href={`#funcionario/${f.id}`} className="la-link-forte">{f.nome}</a>
                    <small className="la-sub-linha">{REGIME_NOME[f.regime]}</small>
                    <span className="la-linha-acoes">
                      <a href={`#funcionario/${f.id}`}>Editar</a>
                      <button type="button" className="la-perigo" onClick={() => confirm(`Remover ${f.nome}?`) && agir({ acao: "excluir-funcionario", id: f.id }, "Removido.")}>Excluir</button>
                    </span>
                  </td>
                  <td data-rotulo="Cargo">{f.cargo}</td>
                  <td data-rotulo="Custo mensal">{brl(custoMensalFuncionario(f))}</td>
                  <td data-rotulo="Status">
                    <Selo cor={f.status === "ativo" ? "#1d7a3a" : f.status === "simulado" ? "#0b4fd1" : "#6b7280"}>{f.status}</Selo>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="la-ajuda">Custo mensal da equipe ativa: <b>{brl(totalEquipeMensal(equipe, true))}</b> · Incluindo simulados: <b>{brl(totalEquipeMensal(equipe, false))}</b></p>
    </>
  );
}

function Simulador({ dados }: PropsSecao) {
  const fin = finDe(dados);
  const base = indicadores(fin);
  const fatMes = faturamentoMes(dados.pedidos);
  const [extraEquipe, setExtraEquipe] = useState(0);
  const [extraMkt, setExtraMkt] = useState(0);
  const [extraHost, setExtraHost] = useState(0);
  const [extraEstoque, setExtraEstoque] = useState(0);
  const [extraFisica, setExtraFisica] = useState(0);
  const [extraSistemas, setExtraSistemas] = useState(0);
  const [margem, setMargem] = useState(30);
  const [giroMeses, setGiroMeses] = useState(2);

  const extras = extraEquipe + extraMkt + extraHost + extraEstoque + extraFisica + extraSistemas;
  const despesas = base.operacao + extras;
  const pe = pontoEquilibrio(despesas, margem);
  const lucro = fatMes - despesas;
  const giro = despesas * Math.max(1, giroMeses);

  return (
    <>
      <Caixa titulo="PLANEJAMENTO DE CRESCIMENTO">
        <p className="la-ajuda">Simule decisões antes de gastar. Os valores abaixo não gravam despesas — só calculam impacto.</p>
        <div className="la-grade">
          <Campo rotulo="Nova contratação (custo mensal extra)">
            <Dinheiro valor={extraEquipe || null} mudar={(v) => setExtraEquipe(v ?? 0)} />
          </Campo>
          <Campo rotulo="Aumento de marketing / mês">
            <Dinheiro valor={extraMkt || null} mudar={(v) => setExtraMkt(v ?? 0)} />
          </Campo>
          <Campo rotulo="Aumento de hospedagem / mês">
            <Dinheiro valor={extraHost || null} mudar={(v) => setExtraHost(v ?? 0)} />
          </Campo>
          <Campo rotulo="Compra de estoque (média mensal)">
            <Dinheiro valor={extraEstoque || null} mudar={(v) => setExtraEstoque(v ?? 0)} />
          </Campo>
          <Campo rotulo="Expansão da loja física / mês">
            <Dinheiro valor={extraFisica || null} mudar={(v) => setExtraFisica(v ?? 0)} />
          </Campo>
          <Campo rotulo="Novos sistemas e ferramentas / mês">
            <Dinheiro valor={extraSistemas || null} mudar={(v) => setExtraSistemas(v ?? 0)} />
          </Campo>
          <Campo rotulo="Margem de contribuição estimada (%)" ajuda="Usada no ponto de equilíbrio. Informe a margem real da sua operação.">
            <Numero valor={margem} mudar={(v) => setMargem(v ?? 0)} min={1} max={90} />
          </Campo>
          <Campo rotulo="Meses de capital de giro desejados">
            <Numero valor={giroMeses} mudar={(v) => setGiroMeses(v ?? 1)} min={1} max={12} />
          </Campo>
        </div>
      </Caixa>
      <div className="la-cartoes">
        <div className="la-cartao-num"><small>Despesas mensais (simuladas)</small><b>{brl(despesas)}</b><span>hoje {brl(base.operacao)} + extras {brl(extras)}</span></div>
        <div className="la-cartao-num"><small>Faturamento necessário (PE)</small><b>{brl(pe)}</b><span>com margem {margem}%</span></div>
        <div className="la-cartao-num"><small>Capital de giro sugerido</small><b>{brl(giro)}</b><span>{giroMeses}× o custo mensal</span></div>
        <div className="la-cartao-num"><small>Lucro estimado (mês atual)</small><b>{brl(lucro)}</b><span>vendas do mês − custo simulado</span></div>
      </div>
      <p className="la-ajuda">Necessidade de caixa imediata se as extras forem ativadas este mês: <b>{brl(Math.max(0, extras))}</b> (além dos custos já cadastrados).</p>
    </>
  );
}

function EditorDespesa({ despesa, agir, ir }: PropsSecao & { despesa: Despesa }) {
  const pre = typeof sessionStorage !== "undefined" ? sessionStorage.getItem("lf-cat") : null;
  const [d, setD] = useState<Despesa>(() => {
    if (despesa.id || !pre) return despesa;
    sessionStorage.removeItem("lf-cat");
    const virtual = CATS_LOJA_VIRTUAL.some((c) => c.id === pre);
    return { ...despesa, categoria: pre, escopo: virtual ? "loja-virtual" : despesa.escopo, nome: nomeCategoria(pre) };
  });
  const [motivo, setMotivo] = useState("");
  const [salvando, setSalvando] = useState(false);
  const muda = (p: Partial<Despesa>) => setD((x) => ({ ...x, ...p }));

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    const r = await agir({ acao: "salvar-despesa", despesa: d, motivoReajuste: motivo }, d.id ? "Despesa salva." : "Despesa cadastrada.");
    setSalvando(false);
    if (r.ok) ir(typeof r.r === "string" ? `despesa/${r.r}` : "financeiro/despesas");
  };

  return (
    <form onSubmit={salvar}>
      <div className="la-titulo">
        <h1>{d.id ? "Editar despesa" : "Nova despesa"}</h1>
        <div className="la-linha">
          <a href="#financeiro/despesas" className="la-btn">Voltar</a>
          <button type="submit" className="la-btn la-btn-pri" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
        </div>
      </div>
      <Caixa titulo="Dados da despesa">
        <div className="la-grade">
          <Campo rotulo="Nome" largo>
            <Texto valor={d.nome} mudar={(v) => muda({ nome: v })} required />
          </Campo>
          <Campo rotulo="Valor">
            <Dinheiro valor={d.valor || null} mudar={(v) => muda({ valor: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Natureza">
            <Escolha valor={d.natureza} mudar={(v) => muda({ natureza: v as "fixa" | "variavel" })} opcoes={[["fixa", "Fixa"], ["variavel", "Variável"]]} />
          </Campo>
          <Campo rotulo="Periodicidade">
            <Escolha valor={d.periodicidade} mudar={(v) => muda({ periodicidade: v as Periodicidade })} opcoes={Object.entries(PERIODICIDADE_NOME) as [Periodicidade, string][]} />
          </Campo>
          {d.periodicidade === "unica" ? (
            <Campo rotulo="Data de vencimento">
              <Texto type="date" valor={d.vencimentoData ?? ""} mudar={(v) => muda({ vencimentoData: v })} />
            </Campo>
          ) : (
            <Campo rotulo="Dia do vencimento (1–28)">
              <Numero valor={d.vencimentoDia ?? 10} mudar={(v) => muda({ vencimentoDia: v ?? 10 })} min={1} max={28} />
            </Campo>
          )}
          <Campo rotulo="Forma de pagamento">
            <Escolha valor={d.formaPagamento} mudar={(v) => muda({ formaPagamento: v as FormaPagamentoFin })} opcoes={Object.entries(FORMA_PAGAMENTO_NOME) as [FormaPagamentoFin, string][]} />
          </Campo>
          <Campo rotulo="Categoria">
            <Escolha valor={d.categoria} mudar={(v) => muda({ categoria: v })} opcoes={CAT_OPTS} />
          </Campo>
          <Campo rotulo="Escopo">
            <Escolha valor={d.escopo} mudar={(v) => muda({ escopo: v as EscopoCusto })} opcoes={Object.entries(ESCOPO_NOME) as [EscopoCusto, string][]} />
          </Campo>
          <Campo rotulo="Status">
            <Escolha valor={d.status} mudar={(v) => muda({ status: v as Despesa["status"] })} opcoes={[["ativa", "Ativa"], ["pausada", "Pausada"], ["prevista", "Prevista"], ["encerrada", "Encerrada"]]} />
          </Campo>
          <div className="la-campo">
            <Liga valor={d.ativo} mudar={(v) => muda({ ativo: v })} rotulo="Ativa no fluxo de caixa" ajuda="Desative sem apagar o cadastro." />
          </div>
          <Campo rotulo="Parcelas (total)">
            <Numero valor={d.parcelasTotal ?? null} mudar={(v) => muda({ parcelasTotal: v ?? undefined })} min={1} />
          </Campo>
          <Campo rotulo="Parcelas pagas">
            <Numero valor={d.parcelasPagas ?? null} mudar={(v) => muda({ parcelasPagas: v ?? undefined })} min={0} />
          </Campo>
          {d.id && d.valor !== despesa.valor && (
            <Campo rotulo="Motivo do reajuste" largo>
              <Texto valor={motivo} mudar={setMotivo} placeholder="Ex.: reajuste do provedor" />
            </Campo>
          )}
          <Campo rotulo="Observações" largo>
            <Area valor={d.notas ?? ""} mudar={(v) => muda({ notas: v })} />
          </Campo>
        </div>
        <p className="la-ajuda">Impacto mensal estimado: <b>{brl(mensalizar(d.valor, d.periodicidade))}</b></p>
      </Caixa>
      {d.reajustes?.length > 0 && (
        <Caixa titulo="Histórico de reajustes">
          <ul className="la-lista-simples">
            {d.reajustes.map((r, i) => (
              <li key={i}>
                <span>{new Date(r.em).toLocaleDateString("pt-BR")}</span>
                <span>{brl(r.valorAnterior)} → {brl(r.valorNovo)}</span>
                {r.motivo && <small>{r.motivo}</small>}
              </li>
            ))}
          </ul>
        </Caixa>
      )}
    </form>
  );
}

function EditorFuncionario({ funcionario, agir, ir }: PropsSecao & { funcionario: Funcionario }) {
  const [f, setF] = useState(funcionario);
  const [salvando, setSalvando] = useState(false);
  const muda = (p: Partial<Funcionario>) => setF((x) => ({ ...x, ...p }));
  const custo = useMemo(() => custoMensalFuncionario(f), [f]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    const r = await agir({ acao: "salvar-funcionario", funcionario: f }, f.id ? "Colaborador salvo." : "Colaborador cadastrado.");
    setSalvando(false);
    if (r.ok) ir(typeof r.r === "string" ? `funcionario/${r.r}` : "financeiro/equipe");
  };

  return (
    <form onSubmit={salvar}>
      <div className="la-titulo">
        <h1>{f.id ? "Editar colaborador" : "Novo colaborador"}</h1>
        <div className="la-linha">
          <a href="#financeiro/equipe" className="la-btn">Voltar</a>
          <button type="submit" className="la-btn la-btn-pri" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
        </div>
      </div>
      <Caixa titulo="Dados">
        <div className="la-grade">
          <Campo rotulo="Nome" largo>
            <Texto valor={f.nome} mudar={(v) => muda({ nome: v })} required />
          </Campo>
          <Campo rotulo="Cargo" largo>
            <Texto valor={f.cargo} mudar={(v) => muda({ cargo: v })} required />
          </Campo>
          <Campo rotulo="Data de contratação">
            <Texto type="date" valor={f.dataContratacao ?? ""} mudar={(v) => muda({ dataContratacao: v || undefined })} />
          </Campo>
          <Campo rotulo="Status" ajuda="'Simulado' não entra no custo operacional.">
            <Escolha valor={f.status} mudar={(v) => muda({ status: v as Funcionario["status"] })} opcoes={[["simulado", "Simulado"], ["ativo", "Ativo"], ["desligado", "Desligado"]]} />
          </Campo>
          <Campo rotulo="Regime">
            <Escolha valor={f.regime} mudar={(v) => muda({ regime: v as RegimeContrato })} opcoes={Object.entries(REGIME_NOME) as [RegimeContrato, string][]} />
          </Campo>
          <Campo rotulo="Salário">
            <Dinheiro valor={f.salario || null} mudar={(v) => muda({ salario: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Encargos trabalhistas (%)" ajuda="Informe o % real do seu caso. O sistema não presume.">
            <Numero valor={f.encargosPercentual} mudar={(v) => muda({ encargosPercentual: v ?? 0 })} min={0} max={200} />
          </Campo>
          <Campo rotulo="Benefícios">
            <Dinheiro valor={f.beneficios || null} mudar={(v) => muda({ beneficios: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Vale-alimentação">
            <Dinheiro valor={f.valeAlimentacao || null} mudar={(v) => muda({ valeAlimentacao: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Vale-transporte">
            <Dinheiro valor={f.valeTransporte || null} mudar={(v) => muda({ valeTransporte: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Comissões (média mensal)">
            <Dinheiro valor={f.comissoes || null} mudar={(v) => muda({ comissoes: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Bonificações (média mensal)">
            <Dinheiro valor={f.bonificacoes || null} mudar={(v) => muda({ bonificacoes: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Provisão mensal de férias">
            <Dinheiro valor={f.feriasMensal || null} mudar={(v) => muda({ feriasMensal: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Provisão mensal de 13º">
            <Dinheiro valor={f.decimoTerceiroMensal || null} mudar={(v) => muda({ decimoTerceiroMensal: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Outros custos">
            <Dinheiro valor={f.outros || null} mudar={(v) => muda({ outros: v ?? 0 })} />
          </Campo>
          <Campo rotulo="Observações" largo>
            <Area valor={f.notas ?? ""} mudar={(v) => muda({ notas: v })} />
          </Campo>
        </div>
        <p className="lf-custo-total">Custo total mensal estimado: <b>{brl(custo)}</b></p>
      </Caixa>
      <Caixa titulo="Responsabilidades">
        <p className="la-ajuda">{f.cargoModelo === CARGO_ECOMMERCE.id ? "Modelo Operador de E-commerce — edite conforme a realidade." : "Liste as funções deste cargo."}</p>
        <ul className="lf-resp">
          {f.responsabilidades.map((r, i) => (
            <li key={i}>
              <Texto valor={r} mudar={(v) => muda({ responsabilidades: f.responsabilidades.map((x, k) => (k === i ? v : x)) })} />
              <button type="button" className="la-perigo" onClick={() => muda({ responsabilidades: f.responsabilidades.filter((_, k) => k !== i) })}>Remover</button>
            </li>
          ))}
        </ul>
        <button type="button" className="la-btn" onClick={() => muda({ responsabilidades: [...f.responsabilidades, ""] })}>Adicionar responsabilidade</button>
        {f.cargoModelo !== CARGO_ECOMMERCE.id && (
          <button type="button" className="la-btn" onClick={() => muda({ cargo: CARGO_ECOMMERCE.nome, cargoModelo: CARGO_ECOMMERCE.id, responsabilidades: [...CARGO_ECOMMERCE.responsabilidades] })}>
            Aplicar modelo E-commerce
          </button>
        )}
      </Caixa>
    </form>
  );
}
