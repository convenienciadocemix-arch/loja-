"use client";

import { useState } from "react";
import { brl, type Cupom } from "@/lib/loja-tipos";
import type { PropsSecao } from "./PainelLoja";
import { Area, Caixa, Campo, Dinheiro, Escolha, Liga, Marcar, Numero, Selo, Texto, Vazio } from "./ui";

const novo = (): Cupom => ({
  id: "",
  codigo: "",
  descricao: "",
  tipo: "percentual",
  valor: 10,
  freteGratis: false,
  usoIndividual: true,
  excluirPromocao: false,
  produtos: [],
  excluirProdutos: [],
  categorias: [],
  excluirCategorias: [],
  emails: [],
  usos: 0,
  usadoPor: [],
  ativo: true,
  criado: "",
});

const TIPO = { percentual: "Porcentagem", "fixo-carrinho": "Valor fixo no carrinho", "fixo-produto": "Valor fixo por produto" };
const valorCupom = (c: Cupom) => (c.tipo === "percentual" ? `${c.valor}%` : brl(c.valor));

export function Cupons(p: PropsSecao) {
  if (p.rota[0] === "cupom") {
    const c = p.rota[1] === "novo" ? novo() : p.dados.cupons.find((x) => x.id === p.rota[1]);
    if (!c) return <Vazio titulo="Cupom não encontrado" texto="Ele pode ter sido excluído." acao={<a href="#cupons" className="la-btn">Ver cupons</a>} />;
    return <Editor key={c.id || "novo"} {...p} cupom={c} />;
  }
  const hoje = new Date().toISOString().slice(0, 10);
  return (
    <>
      <div className="la-titulo">
        <h1>Cupons de desconto</h1>
        <a href="#cupom/novo" className="la-btn la-btn-pri">
          Criar cupom
        </a>
      </div>
      {p.dados.cupons.length === 0 ? (
        <Vazio titulo="Nenhum cupom ainda" texto="Crie cupons de porcentagem, valor fixo ou frete grátis para campanhas da loja." acao={<a href="#cupom/novo" className="la-btn la-btn-pri">Criar cupom</a>} />
      ) : (
        <div className="la-tabela-area">
          <table className="la-tabela">
            <thead>
              <tr>
                <th>Código</th>
                <th>Tipo</th>
                <th>Valor</th>
                <th>Usos</th>
                <th>Validade</th>
              </tr>
            </thead>
            <tbody>
              {p.dados.cupons.map((c) => {
                const vencido = c.validade && hoje > c.validade;
                return (
                  <tr key={c.id}>
                    <td data-rotulo="Código">
                      <a href={`#cupom/${c.id}`} className="la-link-forte la-codigo">
                        {c.codigo}
                      </a>{" "}
                      {!c.ativo ? <Selo cor="#6b7280">Desativado</Selo> : vencido ? <Selo cor="#b42318">Vencido</Selo> : null}
                      {c.descricao && <small className="la-sub-linha">{c.descricao}</small>}
                      <span className="la-linha-acoes">
                        <a href={`#cupom/${c.id}`}>Editar</a>
                        <button type="button" className="la-perigo" onClick={() => confirm(`Excluir o cupom ${c.codigo}?`) && p.agir({ acao: "excluir-cupom", id: c.id }, "Cupom excluído.")}>Excluir</button>
                      </span>
                    </td>
                    <td data-rotulo="Tipo">{TIPO[c.tipo]}{c.freteGratis ? " + frete grátis" : ""}</td>
                    <td data-rotulo="Valor">{valorCupom(c)}</td>
                    <td data-rotulo="Usos">
                      {c.usos}
                      {c.limiteUso ? ` de ${c.limiteUso}` : ""}
                    </td>
                    <td data-rotulo="Validade">{c.validade ? new Date(`${c.validade}T12:00`).toLocaleDateString("pt-BR") : "Sem validade"}</td>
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

function Editor({ dados, agir, ir, cupom }: PropsSecao & { cupom: Cupom }) {
  const [c, setC] = useState(cupom);
  const [aba, setAba] = useState<"geral" | "restricao" | "limites">("geral");
  const muda = (m: Partial<Cupom>) => setC((x) => ({ ...x, ...m }));
  const produtos: [string, string][] = dados.produtos.map((p) => [p.id, p.nome]);
  const cats: [string, string][] = dados.categorias.map((x) => [x.id, x.nome]);
  const gerar = () => muda({ codigo: Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("") });

  return (
    <>
      <div className="la-titulo">
        <h1>{c.id ? `Cupom ${c.codigo}` : "Criar cupom"}</h1>
        <a href="#cupons" className="la-btn">
          Voltar aos cupons
        </a>
      </div>
      <div className="la-editor">
        <div className="la-editor-principal">
          <div className="la-linha">
            <input className="la-input la-input-titulo la-codigo" placeholder="CÓDIGO DO CUPOM" value={c.codigo} onChange={(e) => muda({ codigo: e.target.value.toUpperCase().replace(/\s+/g, "") })} aria-label="Código do cupom" />
            <button type="button" className="la-btn" onClick={gerar}>
              Gerar código
            </button>
          </div>
          <Caixa titulo="Descrição (só para a equipe)">
            <Area valor={c.descricao} mudar={(v) => muda({ descricao: v })} linhas={2} placeholder="Ex.: campanha de aniversário da loja" />
          </Caixa>
          <Caixa titulo="Dados do cupom">
            <div className="la-dados-produto">
              <div className="la-dados-abas" role="tablist">
                {(
                  [
                    ["geral", "Geral"],
                    ["restricao", "Restrições de uso"],
                    ["limites", "Limites de uso"],
                  ] as const
                ).map(([id, n]) => (
                  <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)}>
                    {n}
                  </button>
                ))}
              </div>
              <div className="la-dados-painel">
                {aba === "geral" && (
                  <div className="la-grade">
                    <Campo rotulo="Tipo de desconto">
                      <Escolha valor={c.tipo} mudar={(v) => muda({ tipo: v, valor: v === "percentual" ? 10 : 1000 })} opcoes={Object.entries(TIPO) as [Cupom["tipo"], string][]} />
                    </Campo>
                    <Campo rotulo={c.tipo === "percentual" ? "Desconto (%)" : "Valor do desconto"}>
                      {c.tipo === "percentual" ? <Numero valor={c.valor} mudar={(v) => muda({ valor: Math.min(100, v ?? 0) })} min={0} max={100} /> : <Dinheiro valor={c.valor} mudar={(v) => muda({ valor: v ?? 0 })} />}
                    </Campo>
                    <div className="la-campo largo">
                      <Liga valor={c.freteGratis} mudar={(v) => muda({ freteGratis: v })} rotulo="Dá frete grátis" ajuda="Zera o frete de qualquer forma de entrega." />
                    </div>
                    <Campo rotulo="Validade" ajuda="Vale até o fim deste dia. Vazio = sem validade.">
                      <input className="la-input" type="date" value={c.validade ?? ""} onChange={(e) => muda({ validade: e.target.value || undefined })} />
                    </Campo>
                  </div>
                )}
                {aba === "restricao" && (
                  <div className="la-grade">
                    <Campo rotulo="Compra mínima">
                      <Dinheiro valor={c.minimo} mudar={(v) => muda({ minimo: v })} placeholder="Sem mínimo" />
                    </Campo>
                    <Campo rotulo="Compra máxima">
                      <Dinheiro valor={c.maximo} mudar={(v) => muda({ maximo: v })} placeholder="Sem máximo" />
                    </Campo>
                    <div className="la-campo largo">
                      <Liga valor={c.excluirPromocao} mudar={(v) => muda({ excluirPromocao: v })} rotulo="Não vale para produtos em promoção" />
                    </div>
                    <Campo rotulo="Só para estes produtos" largo ajuda="Nenhum marcado = todos.">
                      <Marcar valores={c.produtos} mudar={(v) => muda({ produtos: v })} opcoes={produtos} />
                    </Campo>
                    <Campo rotulo="Exceto estes produtos" largo>
                      <Marcar valores={c.excluirProdutos} mudar={(v) => muda({ excluirProdutos: v })} opcoes={produtos} />
                    </Campo>
                    <Campo rotulo="Só nestas categorias">
                      <Marcar valores={c.categorias} mudar={(v) => muda({ categorias: v })} opcoes={cats} />
                    </Campo>
                    <Campo rotulo="Exceto nestas categorias">
                      <Marcar valores={c.excluirCategorias} mudar={(v) => muda({ excluirCategorias: v })} opcoes={cats} />
                    </Campo>
                    <Campo rotulo="E-mails permitidos" largo ajuda="Separe por vírgula. Vazio = qualquer cliente.">
                      <Texto valor={c.emails.join(", ")} mudar={(v) => muda({ emails: v.split(",").map((x) => x.trim()).filter(Boolean) })} placeholder="nome@exemplo.com" />
                    </Campo>
                  </div>
                )}
                {aba === "limites" && (
                  <div className="la-grade">
                    <Campo rotulo="Limite de usos no total" ajuda="Vazio = sem limite.">
                      <Numero valor={c.limiteUso} mudar={(v) => muda({ limiteUso: v })} min={1} step={1} />
                    </Campo>
                    <Campo rotulo="Limite por cliente (e-mail)">
                      <Numero valor={c.limitePorCliente} mudar={(v) => muda({ limitePorCliente: v })} min={1} step={1} />
                    </Campo>
                    {c.tipo === "fixo-produto" && (
                      <Campo rotulo="Máximo de itens com desconto">
                        <Numero valor={c.limiteItens} mudar={(v) => muda({ limiteItens: v })} min={1} step={1} />
                      </Campo>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Caixa>
        </div>
        <aside className="la-editor-lado">
          <Caixa titulo="Publicar">
            <Liga valor={c.ativo} mudar={(v) => muda({ ativo: v })} rotulo="Cupom ativo" />
            {c.id && <p className="la-ajuda">Usado {c.usos} vez(es).</p>}
            <button
              type="button"
              className="la-btn la-btn-pri la-btn-largo"
              disabled={!c.codigo}
              onClick={async () => {
                if ((await agir({ acao: "salvar-cupom", cupom: c }, c.id ? "Cupom salvo." : "Cupom criado.")).ok) ir("cupons");
              }}
            >
              {c.id ? "Atualizar" : "Publicar cupom"}
            </button>
          </Caixa>
        </aside>
      </div>
    </>
  );
}
