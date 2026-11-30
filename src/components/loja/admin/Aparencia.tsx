"use client";

import { useState } from "react";
import { type BannerPromo, CORES_BLOCO, type Depoimento, type CorBloco, ICONES_LOJA, type IconeLoja, NOMES_SECAO, type Secao, type TipoSecao } from "@/lib/loja-tipos";
import type { PropsSecao } from "./PainelLoja";
import { Area, Caixa, Campo, Escolha, Liga, Marcar, Numero, subirImagem, Texto } from "./ui";
import { urlCategoria, urlProduto } from "@/lib/urls";

const novoId = () => Math.random().toString(36).slice(2, 10);
const CORES = Object.entries(CORES_BLOCO).map(([k, v]) => [k, v.nome]) as [CorBloco, string][];
const ICONES = Object.keys(ICONES_LOJA).map((k) => [k, k.charAt(0).toUpperCase() + k.slice(1)]) as [IconeLoja, string][];

/** Seção nova de cada tipo, já com um conteúdo de exemplo para editar. */
function novaSecao(tipo: TipoSecao): Secao {
  const id = novoId();
  const b: BannerPromo = { id: novoId(), selo: "Novidade", titulo: "Título do banner", botao: "Comprar", link: "/produtos", imagem: "", cor: "nevoa" };
  switch (tipo) {
    case "aviso": return { id, tipo, ativo: true, texto: "Escreva aqui o aviso", link: "", cor: "navy" };
    case "hero": return { id, tipo, ativo: true, trocarSegundos: 6, slides: [{ ...b, texto: "", cor: "navy" }] };
    case "categorias": return { id, tipo, ativo: true, titulo: "Navegue por categoria", categorias: [], imagens: {} };
    case "banners": return { id, tipo, ativo: true, banners: [b, { ...b, id: novoId() }] };
    case "abas": return { id, tipo, ativo: true, titulo: "Produtos", categorias: [], limite: 8, banner: null };
    case "oferta": return { id, tipo, ativo: true, titulo: "Ofertas", texto: "", termina: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), produtos: [] };
    case "faixa": return { id, tipo, ativo: true, selo: "", titulo: "Título da faixa", texto: "", botao: "Saiba mais", link: "/produtos", imagem: "", cor: "navy" };
    case "beneficios": return { id, tipo, ativo: true, itens: [{ id: novoId(), icone: "entrega", titulo: "Benefício", texto: "Explicação curta" }] };
    case "mais-vendidos": return { id, tipo, ativo: true, titulo: "Mais vendidos", limite: 6 };
    case "depoimentos": return { id, tipo, ativo: true, titulo: "Quem comprou recomenda", itens: [] };
    case "parceiros": return { id, tipo, ativo: true, titulo: "Parceiros", itens: [] };
    case "whatsapp": return { id, tipo, ativo: true, titulo: "Fale com a equipe", texto: "", botao: "Chamar no WhatsApp", link: "" };
    case "catalogo": return { id, tipo, ativo: true, titulo: "Destaques", texto: "" };
  }
}

/** Aparência da loja: cada seção da vitrine, na ordem em que aparece. */
export function Aparencia({ dados, agir }: PropsSecao) {
  const [secoes, setSecoes] = useState<Secao[]>(dados.config.aparencia.secoes);
  const [lateral, setLateral] = useState<BannerPromo[]>(dados.config.aparencia.lateralProdutos ?? []);
  const [aberta, setAberta] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [nova, setNova] = useState<TipoSecao | "">("");
  const mudou = JSON.stringify(secoes) !== JSON.stringify(dados.config.aparencia.secoes) || JSON.stringify(lateral) !== JSON.stringify(dados.config.aparencia.lateralProdutos ?? []);

  const mudar = (id: string, m: Partial<Secao>) => setSecoes((l) => l.map((s) => (s.id === id ? ({ ...s, ...m } as Secao) : s)));
  const mover = (i: number, d: -1 | 1) =>
    setSecoes((l) => {
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      const n = [...l];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const salvar = async () => {
    setSalvando(true);
    await agir({ acao: "salvar-config", config: { ...dados.config, aparencia: { secoes, lateralProdutos: lateral } } }, "Aparência da loja salva.");
    setSalvando(false);
  };

  return (
    <>
      <div className="la-titulo">
        <h1>Aparência da loja</h1>
        <a href="/" target="_blank" rel="noopener" className="la-btn">
          Ver a loja
        </a>
      </div>
      <p className="la-ajuda">
        Estas são as seções da página da loja, de cima para baixo. Ligue ou desligue, mude a ordem com as setas e toque em “Editar” para trocar textos, imagens, cores e produtos. Salve no fim.
      </p>

      <ol className="la-secoes">
        {secoes.map((s, i) => (
          <li key={s.id} className={`la-secao-item${s.ativo ? "" : " desligada"}`}>
            <div className="la-secao-cab">
              <span className="la-secao-ordem">{i + 1}</span>
              <span className="la-secao-nome">
                <b>{NOMES_SECAO[s.tipo].nome}</b>
                <small>{resumo(s)}</small>
              </span>
              <Liga valor={s.ativo} mudar={(v) => mudar(s.id, { ativo: v })} rotulo={s.ativo ? "Ligada" : "Desligada"} />
              <span className="la-secao-acoes">
                <button type="button" className="la-btn" aria-label="Subir" onClick={() => mover(i, -1)} disabled={i === 0}>↑</button>
                <button type="button" className="la-btn" aria-label="Descer" onClick={() => mover(i, 1)} disabled={i === secoes.length - 1}>↓</button>
                <button type="button" className="la-btn" aria-expanded={aberta === s.id} onClick={() => setAberta((a) => (a === s.id ? null : s.id))}>
                  {aberta === s.id ? "Fechar" : "Editar"}
                </button>
              </span>
            </div>
            {aberta === s.id && (
              <div className="la-secao-editor">
                <p className="la-ajuda">{NOMES_SECAO[s.tipo].texto}</p>
                <EditorSecao s={s} mudar={(m) => mudar(s.id, m)} dados={dados} />
                {s.tipo !== "catalogo" && (
                  <button type="button" className="la-perigo-link" onClick={() => confirm(`Excluir a seção "${NOMES_SECAO[s.tipo].nome}"?`) && setSecoes((l) => l.filter((x) => x.id !== s.id))}>
                    Excluir esta seção
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>

      <Caixa titulo="Mini banners da página Produtos">
        <p className="la-ajuda">Aparecem na coluna da esquerda da página Produtos e das categorias, abaixo do cartão de entrega.</p>
        <Lista
          itens={lateral}
          mudar={setLateral}
          novo={() => ({ id: novoId(), selo: "Mini banner", titulo: "Novo mini banner", botao: "Ver", link: "/produtos", imagem: "", cor: "nevoa" as CorBloco })}
          titulo={(x, i) => `Mini banner ${i + 1}: ${x.titulo}`}
          render={(x, mm) => <CamposBanner b={x} m={mm} dados={dados} />}
        />
      </Caixa>

      <Caixa titulo="Adicionar seção">
        <div className="la-linha">
          <select className="la-input la-input-curto" value={nova} onChange={(e) => setNova(e.target.value as TipoSecao)} aria-label="Tipo de seção">
            <option value="">Escolha o tipo…</option>
            {(Object.keys(NOMES_SECAO) as TipoSecao[])
              .filter((t) => t !== "catalogo" || !secoes.some((s) => s.tipo === "catalogo"))
              .map((t) => (
                <option key={t} value={t}>
                  {NOMES_SECAO[t].nome}
                </option>
              ))}
          </select>
          <button
            type="button"
            className="la-btn"
            disabled={!nova}
            onClick={() => {
              if (!nova) return;
              const s = novaSecao(nova);
              setSecoes((l) => [...l, s]);
              setAberta(s.id);
              setNova("");
            }}
          >
            Adicionar no fim
          </button>
        </div>
      </Caixa>

      <div className={`la-salvar-fixo${mudou ? " mudou" : ""}`}>
        <span>{mudou ? "Há alterações não salvas." : "Tudo salvo."}</span>
        {mudou && (
          <button
            type="button"
            className="la-btn"
            onClick={() => {
              setSecoes(dados.config.aparencia.secoes);
              setLateral(dados.config.aparencia.lateralProdutos ?? []);
            }}
          >
            Desfazer
          </button>
        )}
        <button type="button" className="la-btn la-btn-pri" onClick={salvar} disabled={!mudou || salvando}>
          {salvando ? "Salvando…" : "Salvar e publicar"}
        </button>
      </div>
    </>
  );
}

function resumo(s: Secao): string {
  switch (s.tipo) {
    case "aviso": return s.texto;
    case "hero": return `${s.slides.length} destaque(s) e ${(s.laterais ?? []).length} banner(s) ao lado`;
    case "banners": return `${s.banners.length} banner(s)`;
    case "beneficios": return `${s.itens.length} item(ns)`;
    case "depoimentos": return s.itens.length ? `${s.itens.length} depoimento(s)` : "Sem depoimentos: não aparece";
    case "parceiros": return s.itens.length ? `${s.itens.length} parceiro(s)` : "Sem parceiros: não aparece";
    case "oferta": return `Termina em ${s.termina ? new Date(`${s.termina}T12:00`).toLocaleDateString("pt-BR") : "—"}`;
    case "faixa": return s.titulo;
    default: return "titulo" in s ? s.titulo : "";
  }
}

/* ---------- campos comuns ---------- */

export function Imagem({ valor, mudar, rotulo = "Imagem", ajuda }: { valor: string; mudar: (v: string) => void; rotulo?: string; ajuda?: string }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  return (
    <div className="la-campo la-imagem">
      <span className="la-rotulo">{rotulo}</span>
      <div className="la-imagem-linha">
        <span className="la-imagem-previa">{valor ? <img src={valor} alt="" /> : <small>Sem imagem</small>}</span>
        <span className="la-imagem-acoes">
          <label className="la-btn">
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setEnviando(true);
                setErro("");
                try {
                  mudar(await subirImagem(f));
                } catch (x) {
                  setErro(x instanceof Error ? x.message : "Falhou o envio.");
                } finally {
                  setEnviando(false);
                }
              }}
            />
            {enviando ? "Enviando…" : valor ? "Trocar imagem" : "Enviar imagem"}
          </label>
          {valor && (
            <button type="button" className="la-perigo-link" onClick={() => mudar("")}>
              Tirar
            </button>
          )}
        </span>
      </div>
      <input className="la-input" value={valor} onChange={(e) => mudar(e.target.value)} placeholder="ou cole o endereço da imagem" aria-label={`${rotulo}: endereço`} />
      {ajuda && <small className="la-ajuda">{ajuda}</small>}
      {erro && <p className="la-erro">{erro}</p>}
    </div>
  );
}

function LinkCampo({ valor, mudar, dados }: { valor: string; mudar: (v: string) => void; dados: PropsSecao["dados"] }) {
  return (
    <Campo rotulo="Link do botão" ajuda="Escolha um produto ou categoria, ou cole um endereço.">
      <select className="la-input" value="" onChange={(e) => e.target.value && mudar(e.target.value)} aria-label="Escolher destino">
        <option value="">Escolher destino…</option>
        <option value="/produtos">Todos os produtos</option>
        <option value="/ofertas">Ofertas</option>
        <option value="/mais-vendidos">Mais vendidos</option>
        <optgroup label="Categorias">
          {dados.categorias.map((c) => (
            <option key={c.id} value={urlCategoria(c.slug || c.id)}>
              {c.nome}
            </option>
          ))}
        </optgroup>
        <optgroup label="Produtos">
          {dados.produtos.map((p) => (
            <option key={p.id} value={urlProduto(p.slug)}>
              {p.nome}
            </option>
          ))}
        </optgroup>
      </select>
      <input className="la-input" value={valor} onChange={(e) => mudar(e.target.value)} placeholder="/produtos, /categoria/novidades ou https://…" />
    </Campo>
  );
}

/** Lista editável (slides, banners, benefícios…): adicionar, tirar e mudar a ordem. */
function Lista<T extends { id: string }>({ itens, mudar, novo, titulo, render }: { itens: T[]; mudar: (l: T[]) => void; novo: () => T; titulo: (x: T, i: number) => string; render: (x: T, m: (n: Partial<T>) => void) => React.ReactNode }) {
  const set = (id: string, n: Partial<T>) => mudar(itens.map((x) => (x.id === id ? { ...x, ...n } : x)));
  const mover = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= itens.length) return;
    const l = [...itens];
    [l[i], l[j]] = [l[j], l[i]];
    mudar(l);
  };
  return (
    <div className="la-pilha">
      {itens.map((x, i) => (
        <details key={x.id} className="la-variacao" open={itens.length <= 2}>
          <summary>
            <b>{titulo(x, i)}</b>
          </summary>
          <div className="la-lista-item">
            {render(x, (n) => set(x.id, n))}
            <div className="la-linha">
              <button type="button" className="la-btn" onClick={() => mover(i, -1)} disabled={i === 0}>Subir</button>
              <button type="button" className="la-btn" onClick={() => mover(i, 1)} disabled={i === itens.length - 1}>Descer</button>
              <button type="button" className="la-perigo-link" onClick={() => mudar(itens.filter((y) => y.id !== x.id))}>Remover</button>
            </div>
          </div>
        </details>
      ))}
      <button type="button" className="la-btn" onClick={() => mudar([...itens, novo()])}>
        Adicionar
      </button>
    </div>
  );
}

function CamposBanner({ b, m, dados, comTexto }: { b: BannerPromo & { texto?: string }; m: (n: Partial<BannerPromo & { texto: string }>) => void; dados: PropsSecao["dados"]; comTexto?: boolean }) {
  return (
    <div className="la-grade">
      <Campo rotulo="Selo (texto pequeno)"><Texto valor={b.selo} mudar={(v) => m({ selo: v })} /></Campo>
      <Campo rotulo="Cor do fundo"><Escolha valor={b.cor} mudar={(v) => m({ cor: v })} opcoes={CORES} /></Campo>
      <Campo rotulo="Título" largo><Texto valor={b.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
      {comTexto && <Campo rotulo="Texto" largo><Area valor={b.texto} mudar={(v) => m({ texto: v })} linhas={2} /></Campo>}
      <Campo rotulo="Texto do botão"><Texto valor={b.botao} mudar={(v) => m({ botao: v })} /></Campo>
      <LinkCampo valor={b.link} mudar={(v) => m({ link: v })} dados={dados} />
      <div className="largo"><Imagem valor={b.imagem} mudar={(v) => m({ imagem: v })} /></div>
    </div>
  );
}

/* ---------- editor de cada tipo ---------- */

function EditorSecao({ s, mudar, dados }: { s: Secao; mudar: (m: Partial<Secao>) => void; dados: PropsSecao["dados"] }) {
  const cats = dados.categorias.map((c) => [c.id, c.nome]) as [string, string][];
  const prods = dados.produtos.map((p) => [p.id, p.nome]) as [string, string][];
  // Tipagem por tipo: cada ramo só mexe nos campos daquele tipo
  const m = mudar as (x: Record<string, unknown>) => void;
  switch (s.tipo) {
    case "aviso":
      return (
        <div className="la-grade">
          <Campo rotulo="Texto do aviso" largo><Texto valor={s.texto} mudar={(v) => m({ texto: v })} /></Campo>
          <Campo rotulo="Link (opcional)"><Texto valor={s.link} mudar={(v) => m({ link: v })} placeholder="/produtos" /></Campo>
          <Campo rotulo="Cor"><Escolha valor={s.cor} mudar={(v) => m({ cor: v })} opcoes={CORES} /></Campo>
        </div>
      );
    case "hero":
      return (
        <>
          <Campo rotulo="Trocar de destaque a cada (segundos)"><Numero valor={s.trocarSegundos} mudar={(v) => m({ trocarSegundos: v ?? 6 })} min={3} /></Campo>
          <Lista
            itens={s.slides}
            mudar={(l) => m({ slides: l })}
            novo={() => ({ id: novoId(), selo: "", titulo: "Novo destaque", texto: "", botao: "Ver", link: "/produtos", imagem: "", cor: "navy" as CorBloco })}
            titulo={(x, i) => `Destaque ${i + 1}: ${x.titulo}`}
            render={(x, mm) => <CamposBanner b={x} m={mm} dados={dados} comTexto />}
          />
          <p className="la-rotulo">Banners ao lado do carrossel (até 2, empilhados)</p>
          <Lista
            itens={s.laterais ?? []}
            mudar={(l) => m({ laterais: l.slice(0, 2) })}
            novo={() => ({ id: novoId(), selo: "Novidade", titulo: "Banner lateral", botao: "Comprar", link: "/produtos", imagem: "", cor: "nevoa" as CorBloco })}
            titulo={(x, i) => `Lateral ${i + 1}: ${x.titulo}`}
            render={(x, mm) => <CamposBanner b={x} m={mm} dados={dados} />}
          />
        </>
      );
    case "categorias":
      return (
        <>
          <Campo rotulo="Título"><Texto valor={s.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
          <Campo rotulo="Categorias mostradas" ajuda="Nenhuma marcada = todas as que têm produtos."><Marcar valores={s.categorias} mudar={(v) => m({ categorias: v })} opcoes={cats} /></Campo>
          <p className="la-rotulo">Foto de cada categoria (vazio = foto do primeiro produto)</p>
          <div className="la-grade">
            {dados.categorias.map((c) => (
              <Imagem key={c.id} rotulo={c.nome} valor={s.imagens[c.id] ?? ""} mudar={(v) => m({ imagens: { ...s.imagens, [c.id]: v } })} />
            ))}
          </div>
        </>
      );
    case "banners":
      return (
        <Lista
          itens={s.banners}
          mudar={(l) => m({ banners: l })}
          novo={() => ({ id: novoId(), selo: "", titulo: "Novo banner", botao: "Comprar", link: "/produtos", imagem: "", cor: "nevoa" as CorBloco })}
          titulo={(x, i) => `Banner ${i + 1}: ${x.titulo}`}
          render={(x, mm) => <CamposBanner b={x} m={mm} dados={dados} />}
        />
      );
    case "abas":
      return (
        <>
          <div className="la-grade">
            <Campo rotulo="Título"><Texto valor={s.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
            <Campo rotulo="Produtos por aba"><Numero valor={s.limite} mudar={(v) => m({ limite: v ?? 8 })} min={2} max={24} /></Campo>
          </div>
          <Campo rotulo="Abas (categorias)" ajuda="Nenhuma marcada = todas."><Marcar valores={s.categorias} mudar={(v) => m({ categorias: v })} opcoes={cats} /></Campo>
          <Liga
            valor={!!s.banner}
            mudar={(v) => m({ banner: v ? { id: novoId(), selo: "Destaque", titulo: "Banner lateral", botao: "Ver", link: "/produtos", imagem: "", cor: "creme" } : null })}
            rotulo="Banner ao lado dos produtos"
            ajuda="Aparece no computador."
          />
          {s.banner && <CamposBanner b={s.banner} m={(n) => m({ banner: { ...s.banner!, ...n } })} dados={dados} />}
        </>
      );
    case "oferta":
      return (
        <>
          <div className="la-grade">
            <Campo rotulo="Título"><Texto valor={s.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
            <Campo rotulo="Termina em" ajuda="A seção some sozinha depois desta data."><input className="la-input" type="date" value={s.termina} onChange={(e) => m({ termina: e.target.value })} /></Campo>
            <Campo rotulo="Texto" largo><Texto valor={s.texto} mudar={(v) => m({ texto: v })} /></Campo>
          </div>
          <Campo rotulo="Produtos da oferta" ajuda="Nenhum marcado = todos os que estão com preço promocional."><Marcar valores={s.produtos} mudar={(v) => m({ produtos: v })} opcoes={prods} /></Campo>
        </>
      );
    case "faixa":
      return (
        <div className="la-grade">
          <Campo rotulo="Selo"><Texto valor={s.selo} mudar={(v) => m({ selo: v })} /></Campo>
          <Campo rotulo="Cor do fundo"><Escolha valor={s.cor} mudar={(v) => m({ cor: v })} opcoes={CORES} /></Campo>
          <Campo rotulo="Título" largo ajuda="Ponha entre *asteriscos* o trecho que fica em laranja."><Texto valor={s.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
          <Campo rotulo="Texto" largo><Area valor={s.texto} mudar={(v) => m({ texto: v })} linhas={2} /></Campo>
          <Campo rotulo="Texto do botão"><Texto valor={s.botao} mudar={(v) => m({ botao: v })} /></Campo>
          <LinkCampo valor={s.link} mudar={(v) => m({ link: v })} dados={dados} />
          <Campo rotulo="Segundo botão (opcional)"><Texto valor={s.botao2} mudar={(v) => m({ botao2: v })} /></Campo>
          <Campo rotulo="Link do segundo botão"><Texto valor={s.link2} mudar={(v) => m({ link2: v })} placeholder="/fale-conosco ou https://…" /></Campo>
          <div className="largo"><Imagem rotulo="Imagem de fundo" valor={s.imagem} mudar={(v) => m({ imagem: v })} /></div>
        </div>
      );
    case "beneficios":
      return (
        <Lista
          itens={s.itens}
          mudar={(l) => m({ itens: l })}
          novo={() => ({ id: novoId(), icone: "estrela" as IconeLoja, titulo: "Benefício", texto: "" })}
          titulo={(x) => x.titulo}
          render={(x, mm) => (
            <div className="la-grade">
              <Campo rotulo="Ícone"><Escolha valor={x.icone} mudar={(v) => mm({ icone: v })} opcoes={ICONES} /></Campo>
              <Campo rotulo="Título"><Texto valor={x.titulo} mudar={(v) => mm({ titulo: v })} /></Campo>
              <Campo rotulo="Texto" largo><Texto valor={x.texto} mudar={(v) => mm({ texto: v })} /></Campo>
            </div>
          )}
        />
      );
    case "mais-vendidos":
      return (
        <div className="la-grade">
          <Campo rotulo="Título"><Texto valor={s.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
          <Campo rotulo="Quantidade"><Numero valor={s.limite} mudar={(v) => m({ limite: v ?? 6 })} min={2} max={18} /></Campo>
        </div>
      );
    case "depoimentos":
      return (
        <>
          <Campo rotulo="Título"><Texto valor={s.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
          <p className="la-ajuda">Use só depoimentos reais, com autorização de quem escreveu.</p>
          <Lista
            itens={s.itens}
            mudar={(l) => m({ itens: l })}
            novo={(): Depoimento => ({ id: novoId(), nome: "", cidade: "", texto: "", foto: "" })}
            titulo={(x) => x.nome || "Novo depoimento"}
            render={(x, mm) => (
              <div className="la-grade">
                <Campo rotulo="Nome"><Texto valor={x.nome} mudar={(v) => mm({ nome: v })} /></Campo>
                <Campo rotulo="Cidade"><Texto valor={x.cidade} mudar={(v) => mm({ cidade: v })} /></Campo>
                <Campo rotulo="Depoimento" largo><Area valor={x.texto} mudar={(v) => mm({ texto: v })} linhas={3} /></Campo>
                <div className="largo"><Imagem rotulo="Foto (opcional)" valor={x.foto ?? ""} mudar={(v) => mm({ foto: v })} /></div>
              </div>
            )}
          />
        </>
      );
    case "parceiros":
      return (
        <>
          <Campo rotulo="Título"><Texto valor={s.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
          <Lista
            itens={s.itens}
            mudar={(l) => m({ itens: l })}
            novo={() => ({ id: novoId(), nome: "", imagem: "", link: "" })}
            titulo={(x) => x.nome || "Novo parceiro"}
            render={(x, mm) => (
              <div className="la-grade">
                <Campo rotulo="Nome"><Texto valor={x.nome} mudar={(v) => mm({ nome: v })} /></Campo>
                <Campo rotulo="Link (opcional)"><Texto valor={x.link} mudar={(v) => mm({ link: v })} placeholder="https://" /></Campo>
                <div className="largo"><Imagem rotulo="Logo" valor={x.imagem ?? ""} mudar={(v) => mm({ imagem: v })} /></div>
              </div>
            )}
          />
        </>
      );
    case "whatsapp":
      return (
        <div className="la-grade">
          <Campo rotulo="Título" largo><Texto valor={s.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
          <Campo rotulo="Texto" largo><Texto valor={s.texto} mudar={(v) => m({ texto: v })} /></Campo>
          <Campo rotulo="Texto do botão"><Texto valor={s.botao} mudar={(v) => m({ botao: v })} /></Campo>
          <Campo rotulo="Link (WhatsApp, grupo ou canal)"><Texto valor={s.link} mudar={(v) => m({ link: v })} placeholder="https://wa.me/55…" /></Campo>
        </div>
      );
    case "catalogo":
      return (
        <>
          <div className="la-grade">
            <Campo rotulo="Título"><Texto valor={s.titulo} mudar={(v) => m({ titulo: v })} /></Campo>
            <Campo rotulo="Texto (opcional)"><Texto valor={s.texto} mudar={(v) => m({ texto: v })} /></Campo>
          </div>
          <Liga
            valor={!!s.banner}
            mudar={(v) => m({ banner: v ? { id: novoId(), selo: "Destaque", titulo: "Mini banner", botao: "Ver", link: "/produtos", imagem: "", cor: "vinho" } : null })}
            rotulo="Mini banner ao lado dos destaques"
          />
          {s.banner && <CamposBanner b={s.banner} m={(n) => m({ banner: { ...s.banner!, ...n } })} dados={dados} />}
        </>
      );
  }
}
