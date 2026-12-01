"use client";

import { useCallback, useEffect, useState } from "react";
import type { DadosLoja } from "@/lib/loja-tipos";
import { Clientes, Inicio, Relatorios } from "./Resumo";
import { Aparencia } from "./Aparencia";
import { Configuracoes } from "./Configuracoes";
import { Cupons } from "./Cupons";
import { Financeiro } from "./Financeiro";
import { FormasPagamento } from "./FormasPagamento";
import { MarcaAdmin } from "./MarcaAdmin";
import { MeiFiscal } from "./MeiFiscal";
import { Pedidos } from "./Pedidos";
import { Produtos } from "./Produtos";
import { API, enviar, useRota } from "./ui";

type Estado = "carregando" | "entrar" | "dentro";

const MENU = [
  { id: "inicio", nome: "Início", d: "M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5" },
  { id: "pedidos", nome: "Pedidos", d: "M6 2l-2 4v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6l-2-4zM4 6h16M16 10a4 4 0 0 1-8 0" },
  { id: "produtos", nome: "Produtos", d: "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8" },
  { id: "clientes", nome: "Clientes", d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" },
  { id: "cupons", nome: "Cupons", d: "M20 12V8H4v4a2 2 0 0 1 0 4v4h16v-4a2 2 0 0 1 0-4zM10 8v12" },
  { id: "financeiro", nome: "Financeiro", d: "M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" },
  { id: "pagamentos", nome: "Formas de pagamento", d: "M21 4H3a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM1 10h22" },
  { id: "mei", nome: "Meu CNPJ", d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8M8 9h2" },
  { id: "aparencia", nome: "Aparência da loja", d: "M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-.9-.7-1.4-.7-2.2 0-.9.7-1.4 1.6-1.4H17a4 4 0 0 0 4-4c0-4.4-4-8.8-9-8.8zM7.5 12a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM10.5 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM15 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" },
  { id: "marca", nome: "Marca e rodapé", d: "M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01" },
  { id: "relatorios", nome: "Relatórios", d: "M3 3v18h18M7 15l4-4 3 3 5-6" },
  { id: "config", nome: "Configurações", d: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" },
];

/** Painel da loja: pedidos, produtos, clientes, cupons, aparência, marca, relatórios e todas as configurações. */
export function PainelLoja() {
  const [estado, setEstado] = useState<Estado>("carregando");
  const [dados, setDados] = useState<DadosLoja | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; erro?: boolean } | null>(null);
  const [menu, setMenu] = useState(false);
  const [rota, ir] = useRota();

  const carregar = useCallback(async () => {
    const r = await fetch(`${API}/dados`, { cache: "no-store" });
    if (r.status === 401) return setEstado("entrar");
    setDados(await r.json());
    setEstado("dentro");
  }, []);

  useEffect(() => {
    void fetch(`${API}/login`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { logado: boolean }) => (j.logado ? carregar() : setEstado("entrar")))
      .catch(() => setEstado("entrar"));
  }, [carregar]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), aviso.erro ? 6000 : 3000);
    return () => clearTimeout(t);
  }, [aviso]);

  /** Envia uma ação ao servidor e atualiza a tela. Devolve o resultado (ex.: id do produto novo). */
  const agir = useCallback(async (corpo: Record<string, unknown>, ok?: string) => {
    const j = await enviar(corpo);
    if (j.erro) {
      setAviso({ texto: j.erro, erro: true });
      if (j.erro.startsWith("Entre")) setEstado("entrar");
      return { ok: false as const };
    }
    if (j.dados) setDados(j.dados);
    if (ok) setAviso({ texto: ok });
    return { ok: true as const, r: j.r };
  }, []);

  const sair = async () => {
    await fetch(`${API}/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sair: true }) });
    setDados(null);
    setEstado("entrar");
  };

  if (estado === "carregando") return <div className="la-carregando" aria-busy="true">Abrindo o painel da loja…</div>;
  if (estado === "entrar" || !dados) return <Entrar aoEntrar={carregar} />;

  const secao = rota[0];
  const ativo = ["produto", "novo-produto", "categorias", "tags"].includes(secao)
    ? "produtos"
    : secao === "pedido"
      ? "pedidos"
      : secao === "cupom"
        ? "cupons"
        : ["despesa", "funcionario"].includes(secao)
          ? "financeiro"
          : secao === "nota"
            ? "mei"
            : secao;
  const pendentes = dados.pedidos.filter((p) => p.status === "pendente" || p.status === "aguardando" || p.status === "processando").length;
  const props = { dados, agir, ir, rota };

  return (
    <div className="la">
      <header className="la-topo">
        <button type="button" className="la-menu-btn" aria-expanded={menu} aria-controls="la-lado" onClick={() => setMenu((m) => !m)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <span className="sr-only">Menu</span>
        </button>
        <b className="la-marca">{dados.config.geral.nome}</b>
        <span className={`la-loja-estado${dados.config.geral.lojaAberta ? " aberta" : ""}`}>{dados.config.geral.lojaAberta ? "Loja aberta" : "Loja fechada"}</span>
        <a href="/" target="_blank" rel="noopener" className="la-topo-link">
          Ver a loja
        </a>
        <button type="button" className="la-topo-link" onClick={sair}>
          Sair
        </button>
      </header>

      <div className="la-corpo">
        <nav id="la-lado" className={`la-lado${menu ? " aberto" : ""}`} aria-label="Menu da loja">
          {MENU.map((m) => (
            <a
              key={m.id}
              href={`#${m.id}`}
              aria-current={ativo === m.id ? "page" : undefined}
              onClick={() => setMenu(false)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={m.d} />
              </svg>
              {m.nome}
              {m.id === "pedidos" && pendentes > 0 && <span className="la-contador">{pendentes}</span>}
            </a>
          ))}
          {ativo === "produtos" && (
            <div className="la-sub">
              <a href="#produtos" aria-current={secao === "produtos" ? "page" : undefined}>Todos os produtos</a>
              <a href="#novo-produto" aria-current={secao === "novo-produto" ? "page" : undefined}>Adicionar novo</a>
              <a href="#categorias" aria-current={secao === "categorias" ? "page" : undefined}>Categorias</a>
              <a href="#tags" aria-current={secao === "tags" ? "page" : undefined}>Tags</a>
            </div>
          )}
          {ativo === "financeiro" && (
            <div className="la-sub">
              <a href="#financeiro" aria-current={secao === "financeiro" && !rota[1] ? "page" : undefined}>Painel de custos</a>
              <a href="#financeiro/despesas" aria-current={rota[1] === "despesas" || secao === "despesa" ? "page" : undefined}>Despesas</a>
              <a href="#financeiro/virtual" aria-current={rota[1] === "virtual" ? "page" : undefined}>Loja virtual</a>
              <a href="#financeiro/equipe" aria-current={rota[1] === "equipe" || secao === "funcionario" ? "page" : undefined}>Equipe e RH</a>
              <a href="#financeiro/crescimento" aria-current={rota[1] === "crescimento" ? "page" : undefined}>Planejamento</a>
            </div>
          )}
          {ativo === "mei" && (
            <div className="la-sub">
              <a href="#mei" aria-current={secao === "mei" && !rota[1] ? "page" : undefined}>Meu CNPJ / MEI</a>
              <a href="#mei/das" aria-current={rota[1] === "das" ? "page" : undefined}>DAS e obrigações</a>
              <a href="#mei/notas" aria-current={rota[1] === "notas" || rota[1] === "nota" ? "page" : undefined}>Notas fiscais</a>
            </div>
          )}
        </nav>
        {menu && <button type="button" className="la-veu" aria-label="Fechar menu" onClick={() => setMenu(false)} />}

        <main className="la-main">
          {secao === "inicio" && <Inicio {...props} />}
          {(secao === "pedidos" || secao === "pedido") && <Pedidos {...props} />}
          {["produtos", "produto", "novo-produto", "categorias", "tags"].includes(secao) && <Produtos {...props} />}
          {secao === "clientes" && <Clientes {...props} />}
          {(secao === "cupons" || secao === "cupom") && <Cupons {...props} />}
          {["financeiro", "despesa", "funcionario"].includes(secao) && <Financeiro {...props} />}
          {secao === "pagamentos" && <FormasPagamento key={JSON.stringify(dados.config.pagamentos)} {...props} />}
          {secao === "mei" && <MeiFiscal {...props} />}
          {secao === "relatorios" && <Relatorios {...props} />}
          {secao === "aparencia" && <Aparencia key={dados.config.aparencia.secoes.map((x) => x.id).join()} {...props} />}
          {secao === "marca" && <MarcaAdmin key={JSON.stringify(dados.config.marca)} {...props} />}
          {secao === "config" && <Configuracoes {...props} />}
        </main>
      </div>

      {aviso && (
        <div className={`la-aviso${aviso.erro ? " erro" : ""}`} role={aviso.erro ? "alert" : "status"}>
          {aviso.texto}
        </div>
      )}
    </div>
  );
}

export type PropsSecao = {
  dados: DadosLoja;
  agir: (corpo: Record<string, unknown>, ok?: string) => Promise<{ ok: boolean; r?: unknown }>;
  ir: (r: string) => void;
  rota: string[];
};

/* ---------- tela de acesso ---------- */

function Entrar({ aoEntrar }: { aoEntrar: () => void }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const r = await fetch(`${API}/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, senha }) });
      const j = await r.json();
      if (!r.ok) return setErro(j.erro ?? "Não foi possível entrar.");
      aoEntrar();
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="la-entrar">
      <form onSubmit={entrar} className="la-entrar-caixa">
        <span className="la-entrar-icone" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M6 2l-2 4v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6l-2-4zM4 6h16M16 10a4 4 0 0 1-8 0" />
          </svg>
        </span>
        <h1>Painel da loja</h1>
        <p>Acesso da equipe</p>
        <label className="la-campo">
          <span className="la-rotulo">E-mail</span>
          <input className="la-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </label>
        <label className="la-campo">
          <span className="la-rotulo">Senha</span>
          <span className="la-senha">
            <input className="la-input" type={ver ? "text" : "password"} autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required minLength={8} />
            <button type="button" onClick={() => setVer((v) => !v)} aria-pressed={ver}>
              {ver ? "Ocultar" : "Mostrar"}
            </button>
          </span>
        </label>
        {erro && (
          <p className="la-erro" role="alert">
            {erro}
          </p>
        )}
        <button type="submit" className="la-btn la-btn-pri la-btn-largo" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
        <small className="la-ajuda">No primeiro acesso, o e-mail e a senha que você digitar passam a ser o acesso do painel da loja.</small>
      </form>
      <a href="/" className="la-entrar-voltar">
        Voltar à loja
      </a>
    </div>
  );
}
