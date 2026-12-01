"use client";

import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Package,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { financeiroPadrao, indicadores } from "@/lib/financeiro";
import { brl, type DadosLoja, STATUS_PEDIDO, type Pedido } from "@/lib/loja-tipos";

const VENDA = new Set(["processando", "enviado", "concluido"]);
const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: "spring" as const, stiffness: 380, damping: 28 };

type Aba = "resumo" | "vendas" | "operacao";

export type GlassLojaDashboardProps = {
  dados: DadosLoja;
  className?: string;
};

function somar(pedidos: Pedido[]) {
  const vendas = pedidos.filter((p) => VENDA.has(p.status));
  const bruto = vendas.reduce((s, p) => s + p.total, 0);
  const itens = vendas.reduce((s, p) => s + p.itens.reduce((k, i) => k + i.qtd, 0), 0);
  return { n: vendas.length, bruto, itens, ticket: vendas.length ? Math.round(bruto / vendas.length) : 0 };
}

function serie7(pedidos: Pedido[]) {
  const out: { rotulo: string; bruto: number; n: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const chave = d.toISOString().slice(0, 10);
    const rotulo = d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
    const doDia = pedidos.filter((p) => VENDA.has(p.status) && p.criado.slice(0, 10) === chave);
    out.push({ rotulo, bruto: doDia.reduce((s, p) => s + p.total, 0), n: doDia.length });
  }
  return out;
}

const STYLES = `
.gl-root{--gl-accent:#0b4fd1;--gl-accent-2:#fe8900;--gl-ink:#0f172a;--gl-muted:#64748b;--gl-card:rgba(255,255,255,.72);--gl-card2:rgba(255,255,255,.9);--gl-line:rgba(15,23,42,.08);--gl-edge:rgba(255,255,255,.75);--gl-shadow:0 1px 2px rgba(15,23,42,.06),0 24px 48px -28px rgba(1,66,194,.35);font-family:var(--font-nunito),Nunito,ui-sans-serif,system-ui,sans-serif;color:var(--gl-ink);-webkit-font-smoothing:antialiased}
.gl-root :focus-visible{outline:2px solid var(--gl-accent);outline-offset:2px}
.gl-glass{background:var(--gl-card);box-shadow:inset 0 0 0 1px var(--gl-edge),var(--gl-shadow);-webkit-backdrop-filter:blur(22px) saturate(1.35);backdrop-filter:blur(22px) saturate(1.35);border-radius:24px}
.gl-tile{background:var(--gl-card);box-shadow:inset 0 0 0 1px var(--gl-line);border-radius:20px;transition:transform .2s ease,box-shadow .2s ease}
.gl-tile:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--gl-line),0 18px 36px -22px rgba(1,66,194,.4)}
.gl-muted{color:var(--gl-muted)}
.gl-live{animation:gl-live 1.8s ease-in-out infinite}
@keyframes gl-live{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.gl-root *,.gl-root *::before,.gl-root *::after{animation:none!important;transition-duration:.01ms!important}}
`;

function Kpi({
  icon: Icon,
  label,
  value,
  foot,
  tone = "azul",
  delay = 0,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  foot: string;
  tone?: "azul" | "ouro" | "verde" | "rosa";
  delay?: number;
}) {
  const bg =
    tone === "ouro"
      ? "linear-gradient(145deg,#ffa53a,#ec7400)"
      : tone === "verde"
        ? "linear-gradient(145deg,#4ade80,#16a34a)"
        : tone === "rosa"
          ? "linear-gradient(145deg,#f472b6,#db2777)"
          : "linear-gradient(145deg,#3b82f6,#0142c2)";
  const ink = tone === "ouro" || tone === "rosa" ? "#fff" : "#fff";
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE }}
      className="flex min-h-[118px] flex-col rounded-[22px] p-4 text-white"
      style={{ background: bg, color: ink, boxShadow: "0 18px 36px -18px rgba(1,47,143,.55)" }}
    >
      <span className="flex items-center gap-2 text-[12.5px] font-extrabold opacity-95">
        <Icon className="size-4" aria-hidden />
        {label}
      </span>
      <span className="mt-2 text-[1.35rem] leading-tight font-black tracking-[-0.02em]">{value}</span>
      <span className="mt-auto pt-2 text-xs font-bold opacity-90">{foot}</span>
    </motion.div>
  );
}

function Atalho({ href, icon: Icon, titulo, texto }: { href: string; icon: LucideIcon; titulo: string; texto: string }) {
  return (
    <a href={href} className="gl-tile group flex items-center gap-3 p-3.5 no-underline" style={{ color: "inherit" }}>
      <span className="grid size-11 place-items-center rounded-2xl" style={{ background: "rgba(11,79,209,.1)", color: "var(--gl-accent)" }}>
        <Icon className="size-5" strokeWidth={2} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-[15px] font-extrabold">{titulo}</b>
        <small className="gl-muted block truncate text-xs font-semibold">{texto}</small>
      </span>
      <ArrowRight className="size-4 opacity-40 transition group-hover:translate-x-0.5 group-hover:opacity-90" aria-hidden />
    </a>
  );
}

/** Dashboard glass do painel admin — métricas reais da Doce Mix (não é casa inteligente). */
export default function GlassLojaDashboard({ dados, className = "" }: GlassLojaDashboardProps) {
  const reduce = useReducedMotion();
  const [aba, setAba] = useState<Aba>("resumo");
  const hoje = new Date().toISOString().slice(0, 10);
  const inicioMes = hoje.slice(0, 8) + "01";
  const doDia = useMemo(() => somar(dados.pedidos.filter((p) => p.criado.slice(0, 10) === hoje)), [dados.pedidos, hoje]);
  const mes = useMemo(() => somar(dados.pedidos.filter((p) => p.criado.slice(0, 10) >= inicioMes)), [dados.pedidos, inicioMes]);
  const aFazer = useMemo(() => dados.pedidos.filter((p) => ["pendente", "aguardando", "processando"].includes(p.status)), [dados.pedidos]);
  const baixo = useMemo(
    () => dados.produtos.filter((p) => p.gerenciarEstoque && (p.estoque ?? 0) <= dados.config.produtos.estoqueBaixo && p.status === "publicado"),
    [dados.produtos, dados.config.produtos.estoqueBaixo],
  );
  const serie = useMemo(() => serie7(dados.pedidos), [dados.pedidos]);
  const maxSerie = Math.max(1, ...serie.map((s) => s.bruto));
  const fin = dados.financeiro ?? financeiroPadrao();
  const custo = indicadores(fin);
  const lucroMes = mes.bruto - custo.operacao;
  const hora = new Date().getHours();
  const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  const nome = dados.config.geral.nome || dados.config.marca.nome;
  const logo = dados.config.marca.logo?.imagem || "/marca/logo.png";
  const aberta = dados.config.geral.lojaAberta;
  const publicados = dados.produtos.filter((p) => p.status === "publicado").length;
  const clientes = useMemo(() => new Set(dados.pedidos.map((p) => p.cliente.email)).size, [dados.pedidos]);

  const passos = [
    { feito: publicados > 0, texto: "Cadastrar produtos", link: "#novo-produto" },
    { feito: !!dados.config.geral.endereco, texto: "Endereço da loja", link: "#config/geral" },
    { feito: dados.config.pagamentos.pix.ativo && !!dados.config.pagamentos.pix.chave, texto: "Pix ativo", link: "#config/pagamentos" },
    {
      feito: Object.values(dados.config.pagamentos.gateways ?? {}).some((g) => g?.ativo && ((g.accessToken ?? "").trim() || (g.checkoutUrl ?? "").trim())),
      texto: "Cartão (gateway) ativo",
      link: "#config/pagamentos",
    },
    { feito: dados.config.frete.zonas.length > 0, texto: "Frete configurado", link: "#config/entrega" },
  ];

  const vars = {
    "--gl-accent": "#0b4fd1",
    "--gl-accent-2": "#fe8900",
  } as CSSProperties;

  return (
    <MotionConfig reducedMotion="user">
      <div className={`gl-root relative isolate overflow-hidden rounded-[28px] ${className}`} style={vars}>
        <style>{STYLES}</style>
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          aria-hidden
          style={{
            background:
              "radial-gradient(90% 70% at 10% 0%, rgba(254,137,0,.28), transparent 55%), radial-gradient(80% 60% at 100% 10%, rgba(11,79,209,.32), transparent 50%), linear-gradient(160deg,#e8eefc 0%,#f6f8fc 45%,#fff4e8 100%)",
          }}
        />

        <div className="relative p-3 sm:p-4 lg:p-5">
          <header className="gl-glass mb-4 flex flex-wrap items-center gap-3 p-3 pr-4 sm:p-3.5">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm sm:h-16 sm:w-16">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt="" className="size-full object-contain p-1.5" />
              <span
                className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-lg text-white"
                style={{ background: "linear-gradient(135deg,#ffa53a,#ec7400)", boxShadow: "0 0 0 3px rgba(255,255,255,.9)" }}
              >
                <Store className="size-3.5" aria-hidden />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[1.05rem] font-black tracking-[-0.02em] sm:text-[1.2rem]">
                {saudacao}
                <span className="gl-muted font-extrabold"> · </span>
                {nome}
              </p>
              <p className="gl-muted mt-0.5 flex items-center gap-1.5 text-xs font-bold">
                <i className={`size-1.5 rounded-full ${aberta ? "gl-live bg-[#22c55e]" : "bg-[#f87171]"}`} />
                {aberta ? "Loja aberta" : "Loja fechada"} · {publicados} produtos · {clientes} clientes
              </p>
            </div>
            <nav className="flex rounded-full p-1" style={{ background: "rgba(15,23,42,.06)" }} aria-label="Visões do painel">
              {(
                [
                  ["resumo", "Resumo"],
                  ["vendas", "Vendas"],
                  ["operacao", "Operação"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={aba === id}
                  onClick={() => setAba(id)}
                  className="relative h-9 rounded-full px-3.5 text-[12.5px] font-extrabold"
                  style={{ color: aba === id ? "#fff" : "var(--gl-muted)", border: 0, background: "transparent", cursor: "pointer" }}
                >
                  {aba === id && !reduce && (
                    <motion.span layoutId="gl-aba" className="absolute inset-0 rounded-full" style={{ background: "linear-gradient(135deg,#3b82f6,#0142c2)" }} transition={SPRING} />
                  )}
                  {aba === id && reduce && <span className="absolute inset-0 rounded-full" style={{ background: "linear-gradient(135deg,#3b82f6,#0142c2)" }} />}
                  <span className="relative">{label}</span>
                </button>
              ))}
            </nav>
          </header>

          <AnimatePresence mode="wait" initial={false}>
            {aba === "resumo" && (
              <motion.div key="resumo" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="grid gap-3">
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  <Kpi icon={TrendingUp} label="Vendas hoje" value={brl(doDia.bruto)} foot={`${doDia.n} pedido(s)`} tone="azul" delay={0} />
                  <Kpi icon={ShoppingBag} label="Vendas no mês" value={brl(mes.bruto)} foot={`${mes.n} pedido(s) · ${mes.itens} itens`} tone="ouro" delay={0.05} />
                  <Kpi icon={Sparkles} label="Ticket médio" value={brl(mes.ticket)} foot="por pedido pago no mês" tone="verde" delay={0.1} />
                  <Kpi icon={AlertTriangle} label="Para cuidar" value={String(aFazer.length)} foot="pendentes ou em separação" tone="rosa" delay={0.15} />
                </div>

                <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                  <section className="gl-glass p-4 sm:p-[18px]">
                    <div className="mb-3 flex items-end justify-between gap-2">
                      <div>
                        <h2 className="m-0 text-[15px] font-extrabold">Últimos 7 dias</h2>
                        <p className="gl-muted m-0 text-xs font-semibold">Faturamento de pedidos pagos</p>
                      </div>
                      <a href="#relatorios" className="text-xs font-extrabold no-underline" style={{ color: "var(--gl-accent)" }}>
                        Relatórios
                      </a>
                    </div>
                    <div className="flex h-[150px] items-end gap-1.5 sm:gap-2">
                      {serie.map((s, i) => (
                        <div key={s.rotulo + i} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                          <motion.div
                            className="w-full origin-bottom rounded-t-lg sm:rounded-t-xl"
                            initial={{ scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{ duration: 0.65, delay: i * 0.05, ease: EASE }}
                            style={{
                              height: `${Math.max(8, (s.bruto / maxSerie) * 100)}%`,
                              background: i === 6 ? "linear-gradient(180deg,#ffa53a,#ec7400)" : "linear-gradient(180deg,#60a5fa,#0142c2)",
                            }}
                            title={brl(s.bruto)}
                          />
                          <span className="gl-muted text-[10px] font-extrabold capitalize">{s.rotulo}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="gl-glass flex flex-col p-4 sm:p-[18px]">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="m-0 text-[15px] font-extrabold">Pedidos para cuidar</h2>
                      <a href="#pedidos" className="text-xs font-extrabold no-underline" style={{ color: "var(--gl-accent)" }}>
                        Ver todos
                      </a>
                    </div>
                    {aFazer.length === 0 ? (
                      <p className="gl-muted m-0 flex flex-1 items-center gap-2 text-sm font-semibold">
                        <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />
                        Nada pendente agora.
                      </p>
                    ) : (
                      <ul className="m-0 flex flex-col gap-1.5 p-0" style={{ listStyle: "none" }}>
                        {aFazer.slice(0, 5).map((p, i) => (
                          <motion.li key={p.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                            <a
                              href={`#pedido/${p.id}`}
                              className="flex items-center gap-2 rounded-2xl px-2.5 py-2 no-underline transition hover:bg-white/70"
                              style={{ color: "inherit" }}
                            >
                              <span className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold">
                                #{p.numero} · {p.cliente.nome}
                              </span>
                              <span
                                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white"
                                style={{ background: STATUS_PEDIDO[p.status].cor }}
                              >
                                {STATUS_PEDIDO[p.status].nome}
                              </span>
                              <span className="shrink-0 text-xs font-black">{brl(p.total)}</span>
                            </a>
                          </motion.li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <Atalho href="#pedidos" icon={ShoppingBag} titulo="Pedidos" texto={`${aFazer.length} aguardando ação`} />
                  <Atalho href="#produtos" icon={Package} titulo="Produtos" texto={`${publicados} publicados`} />
                  <Atalho href="#financeiro" icon={Wallet} titulo="Financeiro" texto={`Custo mês ${brl(custo.operacao)}`} />
                  <Atalho href="#cupons" icon={Tag} titulo="Cupons" texto={`${dados.cupons.filter((c) => c.ativo).length} ativos`} />
                </div>
              </motion.div>
            )}

            {aba === "vendas" && (
              <motion.div key="vendas" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="grid gap-3">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <Kpi icon={TrendingUp} label="Mês" value={brl(mes.bruto)} foot={`${mes.n} vendas`} tone="azul" />
                  <Kpi icon={Users} label="Clientes no mês" value={String(new Set(dados.pedidos.filter((p) => p.criado.slice(0, 10) >= inicioMes).map((p) => p.cliente.email)).size)} foot="e-mails únicos" tone="verde" />
                  <Kpi icon={Wallet} label="Custo operacional" value={brl(custo.operacao)} foot="despesas + equipe ativa" tone="ouro" />
                  <Kpi icon={Sparkles} label="Lucro estimado" value={brl(lucroMes)} foot="vendas do mês − custos" tone={lucroMes >= 0 ? "verde" : "rosa"} />
                </div>
                <section className="gl-glass p-4 sm:p-[18px]">
                  <h2 className="m-0 mb-3 text-[15px] font-extrabold">Comparativo semanal</h2>
                  <ul className="m-0 grid gap-2 p-0" style={{ listStyle: "none" }}>
                    {serie.map((s) => (
                      <li key={s.rotulo} className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                        <span className="font-extrabold capitalize">{s.rotulo}</span>
                        <span className="h-2.5 overflow-hidden rounded-full" style={{ background: "rgba(15,23,42,.06)" }}>
                          <motion.span
                            className="block h-full rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${(s.bruto / maxSerie) * 100}%` }}
                            transition={{ duration: 0.7, ease: EASE }}
                            style={{ background: "linear-gradient(90deg,#60a5fa,#0142c2)" }}
                          />
                        </span>
                        <b className="tabular-nums text-xs">{brl(s.bruto)}</b>
                      </li>
                    ))}
                  </ul>
                </section>
              </motion.div>
            )}

            {aba === "operacao" && (
              <motion.div key="operacao" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="grid gap-3 lg:grid-cols-2">
                <section className="gl-glass p-4 sm:p-[18px]">
                  <h2 className="m-0 mb-1 text-[15px] font-extrabold">Estoque baixo</h2>
                  <p className="gl-muted m-0 mb-3 text-xs font-semibold">Produtos no limite configurado</p>
                  {baixo.length === 0 ? (
                    <p className="gl-muted m-0 text-sm font-semibold">Nenhum alerta de estoque.</p>
                  ) : (
                    <ul className="m-0 grid gap-1.5 p-0" style={{ listStyle: "none" }}>
                      {baixo.slice(0, 8).map((p) => (
                        <li key={p.id}>
                          <a href={`#produto/${p.id}`} className="flex items-center justify-between gap-2 rounded-xl px-2 py-2 no-underline hover:bg-white/70" style={{ color: "inherit" }}>
                            <span className="truncate text-sm font-extrabold">{p.nome}</span>
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-black text-rose-700">{p.estoque ?? 0} un.</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section className="gl-glass p-4 sm:p-[18px]">
                  <h2 className="m-0 mb-1 text-[15px] font-extrabold">Deixe a loja pronta</h2>
                  <p className="gl-muted m-0 mb-3 text-xs font-semibold">Checklist operacional</p>
                  <ul className="m-0 grid gap-2 p-0" style={{ listStyle: "none" }}>
                    {passos.map((p) => (
                      <li key={p.texto}>
                        <a href={p.link} className="flex items-center gap-2.5 rounded-xl px-2 py-2 no-underline hover:bg-white/70" style={{ color: "inherit" }}>
                          <span
                            className="grid size-6 place-items-center rounded-full text-white"
                            style={{ background: p.feito ? "#16a34a" : "rgba(15,23,42,.15)" }}
                          >
                            {p.feito ? <CheckCircle2 className="size-3.5" /> : <span className="size-1.5 rounded-full bg-white" />}
                          </span>
                          <span className={`text-sm font-extrabold ${p.feito ? "gl-muted line-through" : ""}`}>{p.texto}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Atalho href="#financeiro/crescimento" icon={TrendingUp} titulo="Planejamento" texto="Simular crescimento" />
                    <Atalho href="#aparencia" icon={Sparkles} titulo="Aparência" texto="Banners e seções" />
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
