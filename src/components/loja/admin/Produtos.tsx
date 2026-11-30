"use client";

import { useMemo, useState } from "react";
import { brl, type Categoria, emPromocao, estoqueDe, precoAtual, type Produto, slugify, type Variacao } from "@/lib/loja-tipos";
import type { PropsSecao } from "./PainelLoja";
import { Area, Caixa, Campo, Dinheiro, Escolha, Etiquetas, Liga, Marcar, Numero, Selo, subirImagem, Texto, Vazio } from "./ui";

const novoProduto = (): Produto => {
  const agora = new Date().toISOString();
  return {
    id: "",
    slug: "",
    nome: "",
    descricao: "",
    descricaoCurta: "",
    status: "publicado",
    tipo: "simples",
    preco: null,
    precoPromo: null,
    gerenciarEstoque: false,
    estoque: null,
    situacao: "em-estoque",
    categorias: [],
    tags: [],
    imagens: [],
    destaque: false,
    peso: null,
    medidas: {},
    atributos: [],
    variacoes: [],
    criado: agora,
    alterado: agora,
  };
};

const SITUACAO = { "em-estoque": ["Em estoque", "#1d7a3a"], esgotado: ["Esgotado", "#b42318"], encomenda: ["Sob encomenda", "#9a6b00"] } as const;
const STATUS = { publicado: ["Publicado", "#1d7a3a"], rascunho: ["Rascunho", "#6b7280"], privado: ["Privado", "#7a4bc4"] } as const;

export function Produtos(p: PropsSecao) {
  const s = p.rota[0];
  if (s === "categorias") return <Categorias {...p} />;
  if (s === "tags") return <Tags {...p} />;
  if (s === "novo-produto") return <Editor key="novo" {...p} produto={novoProduto()} />;
  if (s === "produto") {
    const prod = p.dados.produtos.find((x) => x.id === p.rota[1]);
    if (!prod) return <Vazio titulo="Produto não encontrado" texto="Ele pode ter sido excluído." acao={<a href="#produtos" className="la-btn">Ver produtos</a>} />;
    return <Editor key={prod.id + prod.alterado} {...p} produto={prod} />;
  }
  return <Lista {...p} />;
}

/* ---------- lista ---------- */

function Lista({ dados, agir, ir }: PropsSecao) {
  const [busca, setBusca] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");
  const [estoque, setEstoque] = useState("");
  const [ordem, setOrdem] = useState("recentes");
  const [marcados, setMarcados] = useState<string[]>([]);
  const [massa, setMassa] = useState("");
  const nomeCat = (id: string) => dados.categorias.find((c) => c.id === id)?.nome ?? id;
  const baixo = dados.config.produtos.estoqueBaixo;

  const lista = useMemo(() => {
    const t = busca.trim().toLowerCase();
    const r = dados.produtos.filter(
      (x) =>
        (!t || `${x.nome} ${x.sku ?? ""} ${x.tags.join(" ")}`.toLowerCase().includes(t)) &&
        (!cat || x.categorias.includes(cat)) &&
        (!status || x.status === status) &&
        (!estoque || (estoque === "baixo" ? x.gerenciarEstoque && (x.estoque ?? 0) <= baixo : x.situacao === estoque)),
    );
    const por: Record<string, (a: Produto, b: Produto) => number> = {
      recentes: (a, b) => b.criado.localeCompare(a.criado),
      nome: (a, b) => a.nome.localeCompare(b.nome),
      preco: (a, b) => (precoAtual(a) ?? 0) - (precoAtual(b) ?? 0),
      vendas: (a, b) => (b.vendas ?? 0) - (a.vendas ?? 0),
    };
    return r.sort(por[ordem]);
  }, [dados.produtos, busca, cat, status, estoque, ordem, baixo]);

  const contagem = (st: string) => dados.produtos.filter((x) => x.status === st).length;
  const todos = lista.length > 0 && lista.every((x) => marcados.includes(x.id));

  const aplicar = async () => {
    if (!marcados.length || !massa) return;
    if (massa === "excluir") {
      if (!confirm(`Excluir ${marcados.length} produto(s)? Não dá para desfazer.`)) return;
      await agir({ acao: "excluir-produtos", ids: marcados }, "Produtos excluídos.");
    } else if (massa.startsWith("cat:")) await agir({ acao: "produtos-em-massa", ids: marcados, mudar: { categoria: massa.slice(4) } }, "Categoria adicionada.");
    else if (massa.startsWith("preco:")) {
      const v = Number(prompt("Ajuste de preço em % (ex.: 10 para subir 10%, -15 para baixar 15%)") ?? "");
      if (!v) return;
      await agir({ acao: "produtos-em-massa", ids: marcados, mudar: { ajustePreco: v } }, "Preços ajustados.");
    } else {
      const [k, v] = massa.split("=");
      await agir({ acao: "produtos-em-massa", ids: marcados, mudar: { [k]: v === "true" ? true : v === "false" ? false : v } }, "Produtos atualizados.");
    }
    setMarcados([]);
    setMassa("");
  };

  return (
    <>
      <div className="la-titulo">
        <h1>Produtos</h1>
        <a href="#novo-produto" className="la-btn la-btn-pri">
          Adicionar produto
        </a>
      </div>
      <p className="la-filtros-rapidos">
        <button type="button" aria-pressed={!status} onClick={() => setStatus("")}>Todos ({dados.produtos.length})</button>
        <button type="button" aria-pressed={status === "publicado"} onClick={() => setStatus("publicado")}>Publicados ({contagem("publicado")})</button>
        <button type="button" aria-pressed={status === "rascunho"} onClick={() => setStatus("rascunho")}>Rascunhos ({contagem("rascunho")})</button>
        <button type="button" aria-pressed={status === "privado"} onClick={() => setStatus("privado")}>Privados ({contagem("privado")})</button>
      </p>
      <div className="la-barra-filtros">
        <input className="la-input" type="search" placeholder="Buscar por nome, SKU ou tag" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className="la-input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoria">
          <option value="">Todas as categorias</option>
          {dados.categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        <select className="la-input" value={estoque} onChange={(e) => setEstoque(e.target.value)} aria-label="Estoque">
          <option value="">Qualquer estoque</option>
          <option value="em-estoque">Em estoque</option>
          <option value="esgotado">Esgotado</option>
          <option value="encomenda">Sob encomenda</option>
          <option value="baixo">Estoque baixo</option>
        </select>
        <select className="la-input" value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-label="Ordenar">
          <option value="recentes">Mais recentes</option>
          <option value="nome">Nome</option>
          <option value="preco">Preço</option>
          <option value="vendas">Mais vendidos</option>
        </select>
      </div>
      {marcados.length > 0 && (
        <div className="la-massa">
          <b>{marcados.length} selecionado(s)</b>
          <select className="la-input" value={massa} onChange={(e) => setMassa(e.target.value)} aria-label="Ação em massa">
            <option value="">Ações em massa…</option>
            <option value="status=publicado">Publicar</option>
            <option value="status=rascunho">Mover para rascunho</option>
            <option value="situacao=em-estoque">Marcar em estoque</option>
            <option value="situacao=esgotado">Marcar esgotado</option>
            <option value="destaque=true">Colocar em destaque</option>
            <option value="destaque=false">Tirar do destaque</option>
            <option value="preco:">Ajustar preço (%)</option>
            {dados.categorias.map((c) => (
              <option key={c.id} value={`cat:${c.id}`}>
                Adicionar à categoria {c.nome}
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
        <Vazio titulo="Nenhum produto aqui" texto="Mude os filtros ou cadastre um produto novo." acao={<a href="#novo-produto" className="la-btn la-btn-pri">Adicionar produto</a>} />
      ) : (
        <div className="la-tabela-area">
          <table className="la-tabela la-tabela-produtos">
            <thead>
              <tr>
                <th className="la-col-check">
                  <input type="checkbox" aria-label="Selecionar todos" checked={todos} onChange={(e) => setMarcados(e.target.checked ? lista.map((x) => x.id) : [])} />
                </th>
                <th className="la-col-img" aria-label="Imagem" />
                <th>Nome</th>
                <th>SKU</th>
                <th>Estoque</th>
                <th>Preço</th>
                <th>Categorias</th>
                <th aria-label="Destaque">★</th>
                <th>Vendas</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((x) => {
                const est = x.tipo === "variavel" ? null : estoqueDe(x);
                const [sitNome, sitCor] = SITUACAO[x.situacao];
                const preco = precoAtual(x);
                return (
                  <tr key={x.id}>
                    <td className="la-col-check">
                      <input type="checkbox" aria-label={`Selecionar ${x.nome}`} checked={marcados.includes(x.id)} onChange={(e) => setMarcados((m) => (e.target.checked ? [...m, x.id] : m.filter((i) => i !== x.id)))} />
                    </td>
                    <td className="la-col-img">{x.imagens[0] ? <img src={x.imagens[0]} alt="" /> : <span className="la-sem-img" />}</td>
                    <td data-rotulo="Nome">
                      <a href={`#produto/${x.id}`} className="la-link-forte">
                        {x.nome}
                      </a>
                      {x.status !== "publicado" && <> — <Selo cor={STATUS[x.status][1]}>{STATUS[x.status][0]}</Selo></>}
                      <span className="la-linha-acoes">
                        <a href={`#produto/${x.id}`}>Editar</a>
                        <button type="button" onClick={async () => { const r = await agir({ acao: "duplicar-produto", id: x.id }, "Produto duplicado como rascunho."); if (r.ok) ir(`produto/${r.r}`); }}>Duplicar</button>
                        <a href={`/loja#${x.slug}`} target="_blank" rel="noopener">Ver</a>
                        <button type="button" className="la-perigo" onClick={() => confirm(`Excluir "${x.nome}"?`) && agir({ acao: "excluir-produtos", ids: [x.id] }, "Produto excluído.")}>Excluir</button>
                      </span>
                    </td>
                    <td data-rotulo="SKU">{x.sku || "—"}</td>
                    <td data-rotulo="Estoque">
                      <Selo cor={sitCor}>{sitNome}</Selo>
                      {est !== null && <small className={est <= dados.config.produtos.estoqueBaixo ? "la-alerta" : ""}> ({est})</small>}
                      {x.tipo === "variavel" && <small> ({x.variacoes.length} variações)</small>}
                    </td>
                    <td data-rotulo="Preço">
                      {preco === null ? (
                        "Sob consulta"
                      ) : emPromocao(x) ? (
                        <>
                          <del>{brl(x.preco!)}</del> <b>{brl(preco)}</b>
                        </>
                      ) : (
                        brl(preco)
                      )}
                    </td>
                    <td data-rotulo="Categorias">{x.categorias.map(nomeCat).join(", ") || "—"}</td>
                    <td data-rotulo="Destaque">
                      <button
                        type="button"
                        className={`la-estrela${x.destaque ? " on" : ""}`}
                        aria-pressed={x.destaque}
                        aria-label={x.destaque ? "Tirar do destaque" : "Colocar em destaque"}
                        onClick={() => agir({ acao: "produtos-em-massa", ids: [x.id], mudar: { destaque: !x.destaque } })}
                      >
                        ★
                      </button>
                    </td>
                    <td data-rotulo="Vendas">{x.vendas ?? 0}</td>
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

/* ---------- editor ---------- */

function Editor({ dados, agir, ir, produto }: PropsSecao & { produto: Produto }) {
  const [p, setP] = useState<Produto>(produto);
  const [aba, setAba] = useState<"geral" | "estoque" | "entrega" | "atributos" | "variacoes" | "avancado">("geral");
  const [enviando, setEnviando] = useState(false);
  const [erroImg, setErroImg] = useState("");
  const [salvando, setSalvando] = useState(false);
  const muda = (m: Partial<Produto>) => setP((x) => ({ ...x, ...m }));
  const novo = !p.id;

  const salvar = async (status?: Produto["status"]) => {
    setSalvando(true);
    const r = await agir({ acao: "salvar-produto", produto: { ...p, status: status ?? p.status } }, novo ? "Produto criado." : "Produto salvo.");
    setSalvando(false);
    if (r.ok && novo) ir(`produto/${r.r}`);
  };

  const subir = async (files: FileList | null) => {
    if (!files?.length) return;
    setEnviando(true);
    setErroImg("");
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) urls.push(await subirImagem(f));
      setP((x) => ({ ...x, imagens: [...x.imagens, ...urls] }));
    } catch (e) {
      setErroImg(e instanceof Error ? e.message : "Falhou o envio.");
    } finally {
      setEnviando(false);
    }
  };

  const abas: [typeof aba, string][] = [
    ["geral", "Geral"],
    ["estoque", "Estoque"],
    ["entrega", "Entrega"],
    ["atributos", "Atributos"],
    ...(p.tipo === "variavel" ? ([["variacoes", "Variações"]] as [typeof aba, string][]) : []),
    ["avancado", "Avançado"],
  ];

  return (
    <>
      <div className="la-titulo">
        <h1>{novo ? "Adicionar produto" : "Editar produto"}</h1>
        <a href="#produtos" className="la-btn">
          Voltar aos produtos
        </a>
      </div>
      <div className="la-editor">
        <div className="la-editor-principal">
          <input className="la-input la-input-titulo" placeholder="Nome do produto" value={p.nome} onChange={(e) => muda({ nome: e.target.value, slug: novo ? slugify(e.target.value) : p.slug })} aria-label="Nome do produto" />
          <p className="la-link-produto">
            Endereço: <code>/loja#{p.slug || slugify(p.nome) || "nome-do-produto"}</code>
          </p>
          <Caixa titulo="Descrição">
            <Area valor={p.descricao} mudar={(v) => muda({ descricao: v })} linhas={7} placeholder="Conte o que é o produto, materiais, tamanho, para quem é…" />
          </Caixa>

          <Caixa
            titulo="Dados do produto"
            acoes={
              <Escolha
                valor={p.tipo}
                mudar={(v) => {
                  muda({ tipo: v });
                  if (v !== "variavel" && aba === "variacoes") setAba("geral");
                }}
                opcoes={[
                  ["simples", "Produto simples"],
                  ["variavel", "Produto com variações"],
                  ["externo", "Produto externo (link)"],
                ]}
              />
            }
          >
            <div className="la-dados-produto">
              <div className="la-dados-abas" role="tablist">
                {abas.map(([id, nome]) => (
                  <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)}>
                    {nome}
                  </button>
                ))}
              </div>
              <div className="la-dados-painel">
                {aba === "geral" && (
                  <div className="la-grade">
                    <Campo rotulo="Preço normal" ajuda="Deixe vazio para “sob consulta” (o cliente pede orçamento).">
                      <Dinheiro valor={p.preco} mudar={(v) => muda({ preco: v })} placeholder="Sob consulta" />
                    </Campo>
                    <Campo rotulo="Preço promocional">
                      <Dinheiro valor={p.precoPromo} mudar={(v) => muda({ precoPromo: v })} placeholder="Sem promoção" />
                    </Campo>
                    <Campo rotulo="Promoção a partir de">
                      <input className="la-input" type="date" value={p.promoDe ?? ""} onChange={(e) => muda({ promoDe: e.target.value || undefined })} />
                    </Campo>
                    <Campo rotulo="Promoção até">
                      <input className="la-input" type="date" value={p.promoAte ?? ""} onChange={(e) => muda({ promoAte: e.target.value || undefined })} />
                    </Campo>
                    {p.tipo === "externo" && (
                      <>
                        <Campo rotulo="Link do produto" ajuda="Para onde o botão leva (outra loja, Mercado Livre…).">
                          <Texto valor={p.linkExterno} mudar={(v) => muda({ linkExterno: v })} placeholder="https://" type="url" />
                        </Campo>
                        <Campo rotulo="Texto do botão">
                          <Texto valor={p.textoBotao} mudar={(v) => muda({ textoBotao: v })} placeholder="Comprar" />
                        </Campo>
                      </>
                    )}
                  </div>
                )}
                {aba === "estoque" && (
                  <div className="la-grade">
                    <Campo rotulo="SKU (código do produto)">
                      <Texto valor={p.sku} mudar={(v) => muda({ sku: v })} />
                    </Campo>
                    <div className="la-campo largo">
                      <Liga valor={p.gerenciarEstoque} mudar={(v) => muda({ gerenciarEstoque: v })} rotulo="Controlar estoque" ajuda="A quantidade baixa sozinha a cada pedido e volta se o pedido for cancelado." />
                    </div>
                    {p.gerenciarEstoque ? (
                      <>
                        <Campo rotulo="Quantidade em estoque">
                          <Numero valor={p.estoque} mudar={(v) => muda({ estoque: v })} min={0} step={1} />
                        </Campo>
                        <div className="la-campo">
                          <Liga valor={!!p.permitirEncomenda} mudar={(v) => muda({ permitirEncomenda: v })} rotulo="Aceitar encomendas quando esgotar" />
                        </div>
                      </>
                    ) : (
                      <Campo rotulo="Situação do estoque">
                        <Escolha valor={p.situacao} mudar={(v) => muda({ situacao: v })} opcoes={[["em-estoque", "Em estoque"], ["esgotado", "Esgotado"], ["encomenda", "Sob encomenda"]]} />
                      </Campo>
                    )}
                    <Campo rotulo="Máximo por pedido" ajuda="Vazio = sem limite.">
                      <Numero valor={p.limitePorPedido} mudar={(v) => muda({ limitePorPedido: v })} min={1} step={1} />
                    </Campo>
                    <div className="la-campo">
                      <Liga valor={!!p.vendidoIndividualmente} mudar={(v) => muda({ vendidoIndividualmente: v })} rotulo="Vender só 1 por pedido" />
                    </div>
                  </div>
                )}
                {aba === "entrega" && (
                  <div className="la-grade">
                    <Campo rotulo="Peso (kg)" ajuda="Usado no frete por peso.">
                      <Numero valor={p.peso} mudar={(v) => muda({ peso: v })} min={0} step={0.01} />
                    </Campo>
                    <Campo rotulo="Comprimento (cm)">
                      <Numero valor={p.medidas?.c} mudar={(v) => muda({ medidas: { ...p.medidas, c: v } })} min={0} />
                    </Campo>
                    <Campo rotulo="Largura (cm)">
                      <Numero valor={p.medidas?.l} mudar={(v) => muda({ medidas: { ...p.medidas, l: v } })} min={0} />
                    </Campo>
                    <Campo rotulo="Altura (cm)">
                      <Numero valor={p.medidas?.a} mudar={(v) => muda({ medidas: { ...p.medidas, a: v } })} min={0} />
                    </Campo>
                  </div>
                )}
                {aba === "atributos" && <Atributos p={p} muda={muda} />}
                {aba === "variacoes" && <Variacoes p={p} muda={muda} />}
                {aba === "avancado" && (
                  <div className="la-grade">
                    <Campo rotulo="Nota depois da compra" ajuda="Aparece para o cliente quando ele fecha o pedido." largo>
                      <Area valor={p.notaCompra} mudar={(v) => muda({ notaCompra: v })} linhas={3} />
                    </Campo>
                    <Campo rotulo="Ordem na loja" ajuda="Menor aparece antes.">
                      <Numero valor={p.ordem} mudar={(v) => muda({ ordem: v ?? undefined })} step={1} />
                    </Campo>
                    <Campo rotulo="Endereço (slug)">
                      <Texto valor={p.slug} mudar={(v) => muda({ slug: slugify(v) })} />
                    </Campo>
                  </div>
                )}
              </div>
            </div>
          </Caixa>

          <Caixa titulo="Descrição curta">
            <Area valor={p.descricaoCurta} mudar={(v) => muda({ descricaoCurta: v })} linhas={3} placeholder="Uma ou duas frases que aparecem no card do produto." />
          </Caixa>
        </div>

        <aside className="la-editor-lado">
          <Caixa titulo="Publicar">
            <Campo rotulo="Status">
              <Escolha valor={p.status} mudar={(v) => muda({ status: v })} opcoes={[["publicado", "Publicado"], ["rascunho", "Rascunho"], ["privado", "Privado (só no painel)"]]} />
            </Campo>
            <Liga valor={p.destaque} mudar={(v) => muda({ destaque: v })} rotulo="Produto em destaque" ajuda="Aparece primeiro e com o selo “Mais pedido”." />
            {!novo && <p className="la-ajuda">Vendidos: {p.vendas ?? 0} · Alterado em {new Date(p.alterado).toLocaleDateString("pt-BR")}</p>}
            <div className="la-publicar">
              {!novo && (
                <button type="button" className="la-perigo-link" onClick={async () => { if (confirm(`Excluir "${p.nome}"?`) && (await agir({ acao: "excluir-produtos", ids: [p.id] }, "Produto excluído.")).ok) ir("produtos"); }}>
                  Excluir
                </button>
              )}
              {novo && (
                <button type="button" className="la-btn" onClick={() => salvar("rascunho")} disabled={salvando || !p.nome.trim()}>
                  Salvar rascunho
                </button>
              )}
              <button type="button" className="la-btn la-btn-pri" onClick={() => salvar()} disabled={salvando || !p.nome.trim()}>
                {salvando ? "Salvando…" : novo ? "Publicar" : "Atualizar"}
              </button>
            </div>
          </Caixa>

          <Caixa titulo="Imagens do produto">
            {p.imagens.length > 0 && (
              <ul className="la-galeria">
                {p.imagens.map((u, i) => (
                  <li key={u + i}>
                    <img src={u} alt="" />
                    {i === 0 && <span className="la-capa">Capa</span>}
                    <span className="la-galeria-acoes">
                      {i > 0 && (
                        <button type="button" aria-label="Usar como capa" onClick={() => muda({ imagens: [u, ...p.imagens.filter((_, k) => k !== i)] })}>
                          ★
                        </button>
                      )}
                      <button type="button" aria-label="Tirar imagem" onClick={() => muda({ imagens: p.imagens.filter((_, k) => k !== i) })}>
                        ×
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <label className="la-upload">
              <input type="file" accept="image/*" multiple onChange={(e) => subir(e.target.files)} disabled={enviando} />
              {enviando ? "Enviando…" : "Adicionar imagens"}
            </label>
            {erroImg && <p className="la-erro">{erroImg}</p>}
            <small className="la-ajuda">A primeira imagem é a capa. Fotos quadradas ficam melhores.</small>
          </Caixa>

          <Caixa titulo="Categorias" acoes={<a href="#categorias" className="la-mini-link">Gerenciar</a>}>
            <Marcar valores={p.categorias} mudar={(v) => muda({ categorias: v })} opcoes={dados.categorias.map((c) => [c.id, c.pai ? `— ${c.nome}` : c.nome])} />
          </Caixa>

          <Caixa titulo="Tags">
            <Etiquetas valores={p.tags} mudar={(v) => muda({ tags: v })} sugestoes={dados.tags} placeholder="Ex.: presente, São Miguel" />
          </Caixa>
        </aside>
      </div>
    </>
  );
}

function Atributos({ p, muda }: { p: Produto; muda: (m: Partial<Produto>) => void }) {
  const mudarAt = (i: number, m: Partial<Produto["atributos"][number]>) => muda({ atributos: p.atributos.map((a, k) => (k === i ? { ...a, ...m } : a)) });
  return (
    <div className="la-pilha">
      <p className="la-ajuda">Atributos são características como Tamanho ou Cor. Marque “usar nas variações” para o cliente escolher na loja.</p>
      {p.atributos.map((a, i) => (
        <div key={i} className="la-atributo">
          <Campo rotulo="Nome">
            <Texto valor={a.nome} mudar={(v) => mudarAt(i, { nome: v })} placeholder="Ex.: Tamanho" />
          </Campo>
          <Campo rotulo="Opções" largo>
            <Etiquetas valores={a.opcoes} mudar={(v) => mudarAt(i, { opcoes: v })} placeholder="Ex.: P, M, G" />
          </Campo>
          <Liga valor={a.usarEmVariacoes} mudar={(v) => mudarAt(i, { usarEmVariacoes: v })} rotulo="Usar nas variações" />
          <button type="button" className="la-perigo-link" onClick={() => muda({ atributos: p.atributos.filter((_, k) => k !== i) })}>
            Remover atributo
          </button>
        </div>
      ))}
      <button type="button" className="la-btn" onClick={() => muda({ atributos: [...p.atributos, { nome: "", opcoes: [], usarEmVariacoes: p.tipo === "variavel" }] })}>
        Adicionar atributo
      </button>
    </div>
  );
}

function Variacoes({ p, muda }: { p: Produto; muda: (m: Partial<Produto>) => void }) {
  const usados = p.atributos.filter((a) => a.usarEmVariacoes && a.nome && a.opcoes.length);
  const mudarV = (id: string, m: Partial<Variacao>) => muda({ variacoes: p.variacoes.map((v) => (v.id === id ? { ...v, ...m } : v)) });
  const gerar = () => {
    let combos: Record<string, string>[] = [{}];
    for (const a of usados) combos = combos.flatMap((c) => a.opcoes.map((o) => ({ ...c, [a.nome]: o })));
    const chave = (x: Record<string, string>) => usados.map((a) => x[a.nome]).join("|");
    const existentes = new Set(p.variacoes.map((v) => chave(v.atributos)));
    const novas = combos.filter((c) => !existentes.has(chave(c))).map((c) => ({ id: Math.random().toString(36).slice(2, 10), atributos: c, preco: p.preco, ativa: true, estoque: null }));
    muda({ variacoes: [...p.variacoes, ...novas] });
  };
  if (!usados.length) return <p className="la-ajuda">Primeiro crie atributos (ex.: Tamanho: P, M, G) na aba Atributos e marque “usar nas variações”.</p>;
  return (
    <div className="la-pilha">
      <div className="la-linha">
        <button type="button" className="la-btn" onClick={gerar}>
          Criar todas as combinações
        </button>
        <small className="la-ajuda">{p.variacoes.length} variação(ões)</small>
      </div>
      {p.variacoes.map((v) => (
        <details key={v.id} className="la-variacao">
          <summary>
            <b>{Object.values(v.atributos).join(" · ") || "Variação"}</b>
            <span>{v.preco === null ? "Sob consulta" : brl(precoAtual({ preco: v.preco, precoPromo: v.precoPromo }) ?? 0)}</span>
            {!v.ativa && <Selo cor="#6b7280">Desativada</Selo>}
          </summary>
          <div className="la-grade">
            {usados.map((a) => (
              <Campo key={a.nome} rotulo={a.nome}>
                <Escolha valor={v.atributos[a.nome] ?? ""} mudar={(x) => mudarV(v.id, { atributos: { ...v.atributos, [a.nome]: x } })} opcoes={a.opcoes.map((o) => [o, o])} />
              </Campo>
            ))}
            <Campo rotulo="Preço">
              <Dinheiro valor={v.preco} mudar={(x) => mudarV(v.id, { preco: x })} placeholder="Sob consulta" />
            </Campo>
            <Campo rotulo="Preço promocional">
              <Dinheiro valor={v.precoPromo} mudar={(x) => mudarV(v.id, { precoPromo: x })} />
            </Campo>
            <Campo rotulo="SKU">
              <Texto valor={v.sku} mudar={(x) => mudarV(v.id, { sku: x })} />
            </Campo>
            <Campo rotulo="Estoque" ajuda="Vazio = usa o estoque do produto.">
              <Numero valor={v.estoque} mudar={(x) => mudarV(v.id, { estoque: x })} min={0} step={1} />
            </Campo>
            <Liga valor={v.ativa} mudar={(x) => mudarV(v.id, { ativa: x })} rotulo="Variação ativa" />
            <button type="button" className="la-perigo-link" onClick={() => muda({ variacoes: p.variacoes.filter((x) => x.id !== v.id) })}>
              Excluir variação
            </button>
          </div>
        </details>
      ))}
    </div>
  );
}

/* ---------- categorias e tags ---------- */

function Categorias({ dados, agir }: PropsSecao) {
  const vazio: Categoria = { id: "", nome: "", slug: "", descricao: "", pai: null };
  const [c, setC] = useState<Categoria>(vazio);
  const conta = (id: string) => dados.produtos.filter((p) => p.categorias.includes(id)).length;
  const salvar = async () => {
    if ((await agir({ acao: "salvar-categoria", categoria: c }, c.id ? "Categoria salva." : "Categoria criada.")).ok) setC(vazio);
  };
  return (
    <>
      <div className="la-titulo">
        <h1>Categorias de produtos</h1>
      </div>
      <div className="la-duas">
        <Caixa titulo={c.id ? "Editar categoria" : "Adicionar categoria"}>
          <Campo rotulo="Nome">
            <Texto valor={c.nome} mudar={(v) => setC({ ...c, nome: v })} />
          </Campo>
          <Campo rotulo="Endereço (slug)" ajuda="Deixe vazio para criar a partir do nome.">
            <Texto valor={c.slug} mudar={(v) => setC({ ...c, slug: v })} />
          </Campo>
          <Campo rotulo="Categoria mãe">
            <select className="la-input" value={c.pai ?? ""} onChange={(e) => setC({ ...c, pai: e.target.value || null })}>
              <option value="">Nenhuma</option>
              {dados.categorias.filter((x) => x.id !== c.id).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Descrição">
            <Area valor={c.descricao} mudar={(v) => setC({ ...c, descricao: v })} linhas={3} />
          </Campo>
          <div className="la-linha">
            <button type="button" className="la-btn la-btn-pri" onClick={salvar} disabled={!c.nome.trim()}>
              {c.id ? "Salvar" : "Adicionar categoria"}
            </button>
            {c.id && (
              <button type="button" className="la-btn" onClick={() => setC(vazio)}>
                Cancelar
              </button>
            )}
          </div>
        </Caixa>
        <div className="la-tabela-area">
          <table className="la-tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Descrição</th>
                <th>Produtos</th>
              </tr>
            </thead>
            <tbody>
              {dados.categorias.map((x) => (
                <tr key={x.id}>
                  <td data-rotulo="Nome">
                    <b>{x.pai ? "— " : ""}{x.nome}</b>
                    <span className="la-linha-acoes">
                      <button type="button" onClick={() => setC(x)}>Editar</button>
                      <button type="button" className="la-perigo" onClick={() => confirm(`Excluir a categoria "${x.nome}"? Os produtos continuam, só saem dela.`) && agir({ acao: "excluir-categoria", id: x.id }, "Categoria excluída.")}>Excluir</button>
                    </span>
                  </td>
                  <td data-rotulo="Descrição">{x.descricao || "—"}</td>
                  <td data-rotulo="Produtos">{conta(x.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function Tags({ dados, agir }: PropsSecao) {
  const [tags, setTags] = useState(dados.tags);
  return (
    <>
      <div className="la-titulo">
        <h1>Tags de produtos</h1>
      </div>
      <Caixa titulo="Tags">
        <p className="la-ajuda">Tags ajudam na busca da loja (ex.: presente, Nossa Senhora, crisma). Tirar uma tag daqui tira de todos os produtos.</p>
        <Etiquetas valores={tags} mudar={setTags} />
        <ul className="la-tags-uso">
          {tags.map((t) => (
            <li key={t}>
              {t}: {dados.produtos.filter((p) => p.tags.includes(t)).length} produto(s)
            </li>
          ))}
        </ul>
        <button type="button" className="la-btn la-btn-pri" onClick={() => agir({ acao: "salvar-tags", tags }, "Tags salvas.")}>
          Salvar tags
        </button>
      </Caixa>
    </>
  );
}
