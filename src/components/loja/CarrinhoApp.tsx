"use client";

import { QrPix } from "./QrPix";
import Link from "next/link";
import { urlProduto } from "@/lib/urls";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CHAVE_DADOS_CLIENTE,
  EVENTO_CARRINHO,
  lerCarrinhoLocal,
  salvarCarrinhoLocal,
} from "@/lib/carrinho-cliente";
import type { Vitrine } from "@/lib/loja-dados";
import {
  brl,
  type Calculo,
  cpfValido,
  DESCONTO_COMPRA_MINIMO,
  DESCONTO_COMPRA_PCT,
  DESCONTO_PIX_PADRAO,
  type LinhaCarrinho,
  type OpcaoFrete,
  precoAtual,
  soDigitos,
  ufDoCep,
} from "@/lib/loja-tipos";
import { MolduraPagina } from "./MolduraPagina";

function BadgeEntregaApp({ id }: { id: string }) {
  if (id === "app-99-entregas") {
    return (
      <span className="cr-app-badge app-99" aria-hidden="true">
        99
      </span>
    );
  }
  if (id === "app-uber-entregas") {
    return (
      <span className="cr-app-badge app-uber" aria-hidden="true">
        Uber
      </span>
    );
  }
  return null;
}

function ehEntregaApp(metodo?: string): boolean {
  return metodo === "app-99-entregas" || metodo === "app-uber-entregas";
}

function IconePix({ tamanho = 18 }: { tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 512 512"
      aria-hidden="true"
      className="cr-pix-ic"
    >
      <path
        fill="#32BCAD"
        d="M393.072 391.897c-20.082 0-38.969-7.81-53.176-22.02l-77.069-77.067c-5.375-5.375-14.773-5.395-20.17 0l-76.784 76.786c-14.209 14.207-33.095 22.019-53.179 22.019h-15.14l97.138 97.138c30.375 30.375 79.614 30.375 109.988 0l97.423-97.423h-9.031zM112.695 120.103c20.084 0 38.97 7.812 53.179 22.02l76.784 76.785c5.561 5.56 14.609 5.56 20.17 0l77.069-77.067c14.207-14.208 33.094-22.02 53.176-22.02h9.031l-97.423-97.423c-30.375-30.375-79.613-30.375-109.988 0l-97.138 97.138h15.14z"
      />
      <path
        fill="#32BCAD"
        d="M488.749 201.006l-58.653-58.653h-37.024c-14.122 0-27.991 5.713-37.981 15.702l-77.069 77.067c-13.978 13.979-36.737 13.979-50.715 0l-76.784-76.784c-9.99-9.991-23.859-15.704-37.981-15.704H81.618l-58.367 58.372c-30.375 30.375-30.375 79.613 0 109.988l58.367 58.368h30.924c14.122 0 27.991-5.713 37.981-15.704l76.784-76.784c13.978-13.978 36.737-13.978 50.715 0l77.069 77.067c9.99 9.989 23.859 15.702 37.981 15.702h37.024l58.653-58.649c30.375-30.375 30.375-79.613 0-109.988z"
      />
    </svg>
  );
}

type ClienteForm = {
  nome: string;
  email: string;
  telefone: string;
  cpf: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
};

const CLIENTE_VAZIO: ClienteForm = {
  nome: "",
  email: "",
  telefone: "",
  cpf: "",
  cep: "",
  rua: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
};

type ResultadoPedido = {
  pedido: {
    numero: number;
    chave: string;
    total: number;
    statusNome: string;
    statusTexto: string;
    itens: { nome: string; detalhe?: string; qtd: number; preco: number | null }[];
    temSobConsulta: boolean;
    pagamento: string;
    metodo: string;
  };
  whatsapp: string;
  pix?: { codigo: string; qr: string; chave?: string; recebedor?: string; instrucoes: string };
  transferencia?: { dados: string; instrucoes: string };
  cartao?: { link: string; instrucoes: string };
  gatewayAviso?: string;
};

type PixGerado = {
  codigo: string;
  qr: string;
  valor: number;
  desconto: number;
  chave: string;
  recebedor: string;
  instrucoes: string;
};

function formatarCep(valor: string): string {
  const d = soDigitos(valor).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

function lerClienteLocal(): ClienteForm {
  try {
    return { ...CLIENTE_VAZIO, ...JSON.parse(localStorage.getItem(CHAVE_DADOS_CLIENTE) ?? "null") };
  } catch {
    return CLIENTE_VAZIO;
  }
}

export function CarrinhoApp() {
  const [v, setV] = useState<Vitrine | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [linhas, setLinhas] = useState<LinhaCarrinho[]>([]);
  const [passo, setPasso] = useState<"carrinho" | "checkout" | "pronto">("carrinho");

  // Frete e cupom
  const [cepInput, setCepInput] = useState("");
  const [cepCalculado, setCepCalculado] = useState("");
  const [cidadeCep, setCidadeCep] = useState("");
  const [calculandoFrete, setCalculandoFrete] = useState(false);
  const [freteId, setFreteId] = useState<string | undefined>(undefined);
  const [cupomInput, setCupomInput] = useState("");
  const [cupomAplicado, setCupomAplicado] = useState("");

  // Cálculo do servidor
  const [calc, setCalc] = useState<Calculo | null>(null);

  // Checkout
  const [cl, setCl] = useState<ClienteForm>(CLIENTE_VAZIO);
  const [pagamento, setPagamento] = useState("");
  const [obs, setObs] = useState("");
  const [erroEnvio, setErroEnvio] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoPedido | null>(null);
  const [copiadoPix, setCopiadoPix] = useState(false);
  const [pixGerado, setPixGerado] = useState<PixGerado | null>(null);
  const [gerandoPix, setGerandoPix] = useState(false);
  const [erroPix, setErroPix] = useState("");
  const [copiadoPixCheckout, setCopiadoPixCheckout] = useState(false);

  const atualizarLinhas = useCallback((fn: (prev: LinhaCarrinho[]) => LinhaCarrinho[]) => {
    setLinhas((prev) => {
      const prox = fn(prev).filter((x) => x.qtd > 0);
      salvarCarrinhoLocal(prox);
      return prox;
    });
  }, []);

  // Carrega catálogo, carrinho local, dados salvos e sessão de conta (se logado)
  useEffect(() => {
    const iniciais = lerCarrinhoLocal();
    setLinhas(iniciais);
    const localCl = lerClienteLocal();
    setCl(localCl);
    if (localCl.cep) {
      const f = formatarCep(localCl.cep);
      setCepInput(f);
      if (soDigitos(f).length === 8) setCepCalculado(f);
    }

    Promise.all([
      fetch("/api/loja", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/conta", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([vit, contaRes]) => {
        if (vit) {
          setV(vit);
          setPagamento((atual) => atual || vit.config.pagamentos[0]?.id || "");
        }
        if (contaRes?.cliente) {
          const c = contaRes.cliente;
          setCl((prev) => ({
            nome: prev.nome || c.nome || "",
            email: prev.email || c.email || "",
            telefone: prev.telefone || c.telefone || "",
            cpf: prev.cpf || c.cpf || "",
            cep: prev.cep || c.endereco?.cep || "",
            rua: prev.rua || c.endereco?.rua || "",
            numero: prev.numero || c.endereco?.numero || "",
            complemento: prev.complemento || c.endereco?.complemento || "",
            bairro: prev.bairro || c.endereco?.bairro || "",
            cidade: prev.cidade || c.endereco?.cidade || "",
            uf: prev.uf || c.endereco?.uf || "",
          }));
          if (!localCl.cep && c.endereco?.cep) {
            const f = formatarCep(c.endereco.cep);
            setCepInput(f);
            if (soDigitos(f).length === 8) setCepCalculado(f);
          }
        }
      })
      .finally(() => setCarregando(false));

    const sinc = () => setLinhas(lerCarrinhoLocal());
    window.addEventListener(EVENTO_CARRINHO, sinc);
    window.addEventListener("storage", sinc);
    return () => {
      window.removeEventListener(EVENTO_CARRINHO, sinc);
      window.removeEventListener("storage", sinc);
    };
  }, []);

  // Recalcula carrinho no servidor sempre que linhas, cupom, CEP, frete ou pagamento mudam
  const recalcular = useCallback(async () => {
    if (linhas.length === 0) {
      setCalc(null);
      return;
    }
    const cepValido = soDigitos(cepCalculado).length === 8 ? cepCalculado : undefined;
    try {
      const r = await fetch("/api/loja/calcular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linhas,
          cupom: cupomAplicado || undefined,
          cep: cepValido,
          freteId,
          email: cl.email || undefined,
          pagamento: passo === "checkout" ? pagamento : undefined,
        }),
      });
      if (r.ok) {
        const j = (await r.json()) as Calculo;
        setCalc(j);
      }
    } catch {
      /* mantém último cálculo */
    } finally {
      setCalculandoFrete(false);
    }
  }, [linhas, cupomAplicado, cepCalculado, freteId, cl.email, pagamento, passo]);

  useEffect(() => {
    const t = setTimeout(recalcular, 180);
    return () => clearTimeout(t);
  }, [recalcular]);

  // Limpa o QR Code pré-gerado se o valor, itens, frete ou cupom mudarem
  useEffect(() => {
    setPixGerado(null);
    setErroPix("");
    setCopiadoPixCheckout(false);
  }, [linhas, cupomAplicado, cepCalculado, freteId, pagamento]);

  const gerarPixCheckout = async () => {
    setErroPix("");
    setCopiadoPixCheckout(false);
    setGerandoPix(true);
    try {
      const cepValido = soDigitos(cepCalculado || cl.cep).length === 8 ? cepCalculado || cl.cep : undefined;
      const r = await fetch("/api/loja/pix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linhas,
          cupom: cupomAplicado || undefined,
          cep: cepValido,
          freteId: calc?.frete?.metodo ?? freteId,
          email: cl.email || undefined,
        }),
      });
      const j = await r.json();
      if (!r.ok) {
        setErroPix(j.erro ?? "Não foi possível gerar o código Pix.");
        return;
      }
      setPixGerado(j as PixGerado);
    } catch {
      setErroPix("Erro de conexão ao gerar o Pix. Tente novamente.");
    } finally {
      setGerandoPix(false);
    }
  };

  // Busca endereço pelo CEP (ViaCEP)
  const consultarViaCep = useCallback(async (cepLimpo: string) => {
    if (cepLimpo.length !== 8) return;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const j = (await r.json()) as {
        erro?: boolean;
        logradouro?: string;
        bairro?: string;
        localidade?: string;
        uf?: string;
      };
      if (j.erro) {
        setCidadeCep("");
        return;
      }
      if (j.localidade && j.uf) setCidadeCep(`${j.localidade} - ${j.uf}`);
      setCl((prev) => ({
        ...prev,
        cep: formatarCep(cepLimpo),
        rua: prev.rua || j.logradouro || "",
        bairro: prev.bairro || j.bairro || "",
        cidade: j.localidade || prev.cidade,
        uf: j.uf || prev.uf,
      }));
    } catch {
      const uf = ufDoCep(cepLimpo);
      if (uf) {
        setCidadeCep(uf);
        setCl((prev) => ({ ...prev, cep: formatarCep(cepLimpo), uf: prev.uf || uf }));
      }
    }
  }, []);

  useEffect(() => {
    const d = soDigitos(cepCalculado);
    if (d.length === 8) void consultarViaCep(d);
  }, [cepCalculado, consultarViaCep]);

  const calcularFrete = (e: React.FormEvent) => {
    e.preventDefault();
    const d = soDigitos(cepInput);
    if (d.length !== 8) {
      setCidadeCep("");
      return;
    }
    const formatado = formatarCep(d);
    setCalculandoFrete(true);
    setCepCalculado(formatado);
    setCl((prev) => ({ ...prev, cep: formatado }));
  };

  const aplicarCupom = (e: React.FormEvent) => {
    e.preventDefault();
    const cod = cupomInput.trim().toUpperCase();
    if (!cod) return;
    setCupomAplicado(cod);
  };

  const alterarQtd = (produtoId: string, variacaoId: string | undefined, novaQtd: number) => {
    const p = v?.produtos.find((x) => x.id === produtoId);
    const va = variacaoId ? p?.variacoes.find((x) => x.id === variacaoId) : undefined;
    let q = Math.max(0, Math.min(99, Math.floor(novaQtd)));
    if (p?.vendidoIndividualmente) q = Math.min(q, 1);
    if (p?.limitePorPedido) q = Math.min(q, p.limitePorPedido);
    const est = va?.estoque ?? (p?.gerenciarEstoque ? p.estoque : null);
    if (typeof est === "number" && !p?.permitirEncomenda) q = Math.min(q, est);

    atualizarLinhas((prev) =>
      q === 0
        ? prev.filter((x) => !(x.produtoId === produtoId && x.variacaoId === variacaoId))
        : prev.map((x) => (x.produtoId === produtoId && x.variacaoId === variacaoId ? { ...x, qtd: q } : x)),
    );
  };

  const removerItem = (produtoId: string, variacaoId?: string) => {
    atualizarLinhas((prev) => prev.filter((x) => !(x.produtoId === produtoId && x.variacaoId === variacaoId)));
  };

  const adicionarSugestao = (produtoId: string) => {
    atualizarLinhas((prev) => {
      const existe = prev.find((x) => x.produtoId === produtoId && !x.variacaoId);
      if (existe) return prev.map((x) => (x === existe ? { ...x, qtd: x.qtd + 1 } : x));
      return [...prev, { produtoId, qtd: 1 }];
    });
  };

  const enviarPedido = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroEnvio("");
    if ((v?.config.exigirCpf || cl.cpf.trim()) && !cpfValido(cl.cpf)) {
      setErroEnvio("CPF inválido. Informe um CPF verdadeiro com 11 dígitos.");
      return;
    }
    if (v?.config.exigirEndereco && !calc?.frete) {
      setErroEnvio(calc?.erro ?? "Escolha retirar na loja, informe seu CEP para entrega ou escolha a entrega por aplicativo antes de finalizar.");
      return;
    }
    setEnviando(true);
    try {
      localStorage.setItem(CHAVE_DADOS_CLIENTE, JSON.stringify(cl));
    } catch {
      /* ignora */
    }
    try {
      const cepOk = soDigitos(cl.cep).length === 8;
      const r = await fetch("/api/loja/pedido", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linhas,
          cupom: cupomAplicado || undefined,
          freteId: calc?.frete?.metodo,
          pagamento,
          cliente: { nome: cl.nome, email: cl.email, telefone: cl.telefone, cpf: cl.cpf },
          entrega:
            cepOk && cl.rua
              ? {
                  cep: cl.cep,
                  rua: cl.rua,
                  numero: cl.numero,
                  complemento: cl.complemento,
                  bairro: cl.bairro,
                  cidade: cl.cidade,
                  uf: cl.uf,
                }
              : null,
          observacao: obs,
        }),
      });
      const j = await r.json();
      if (!r.ok) {
        setErroEnvio(j.erro ?? "Não foi possível finalizar o pedido.");
        return;
      }
      setResultado(j);
      setPasso("pronto");
      atualizarLinhas(() => []);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErroEnvio("Erro de conexão. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  };

  const itens = calc?.itens ?? [];
  const subtotal = calc?.subtotal ?? 0;
  const total = calc?.total ?? 0;
  const pixPerc = v?.config.pixDesconto ?? 0;
  const parcelas = total >= 3000 ? 3 : total >= 2000 ? 2 : 0;

  const descCompraMin = v?.config.descontoCompraMinimo ?? DESCONTO_COMPRA_MINIMO;
  const descCompraPct = v?.config.descontoCompraPct ?? DESCONTO_COMPRA_PCT;
  const faltaDescCompra = Math.max(0, descCompraMin - subtotal);
  const pctDescCompra = Math.min(100, Math.round((subtotal / descCompraMin) * 100));
  const pixPercEfetivo = pixPerc > 0 ? pixPerc : DESCONTO_PIX_PADRAO;
  const valorComPixEfetivo =
    subtotal > 0
      ? Math.max(0, total - Math.round(((subtotal - (calc?.desconto ?? 0)) * pixPercEfetivo) / 100))
      : null;

  const sugestoes = useMemo(() => {
    if (!v) return [];
    return v.produtos
      .filter((p) => p.tipo === "simples" && p.situacao !== "esgotado" && p.preco !== null)
      .slice(0, 4);
  }, [v]);

  const pgSelecionado = v?.config.pagamentos.find((x) => x.id === pagamento);
  // Retirada na loja: endereço opcional
  const ehRetirada = /retir/i.test(calc?.frete?.nome ?? "");
  const exigeEndereco = !!v?.config.exigirEndereco && !ehRetirada;
  const opcoesTransportadora = useMemo(
    () => (calc?.opcoesFrete ?? []).filter((o) => o.origem !== "app-entrega"),
    [calc?.opcoesFrete],
  );
  const opcoesAppEntrega = useMemo(
    () => (calc?.opcoesFrete ?? []).filter((o) => o.origem === "app-entrega"),
    [calc?.opcoesFrete],
  );

  const renderOpcaoFrete = (op: OpcaoFrete, radioName: string) => {
    const sel = calc?.frete?.metodo === op.id;
    return (
      <label key={op.id} className={`cr-frete-opt${sel ? " sel" : ""}`}>
        <span className="cr-frete-opt-esq">
          <input
            type="radio"
            name={radioName}
            checked={sel}
            onChange={() => setFreteId(op.id)}
          />
          {op.origem === "app-entrega" ? (
            <BadgeEntregaApp id={op.id} />
          ) : op.logo ? (
            <img
              src={op.logo}
              alt={op.transportadora ?? op.nome}
              className="cr-frete-logo"
              loading="lazy"
            />
          ) : op.transportadora ? (
            <span className="cr-app-badge cr-transp-badge" data-transp={op.transportadora.toLowerCase().replace(/[^a-z]+/g, "")}>
              {op.transportadora}
            </span>
          ) : null}
          <span>
            <b>{op.nome}</b>
            {op.prazo && <small>{op.prazo}</small>}
          </span>
        </span>
        <em className={op.porContaDoCliente ? "app" : op.valor === 0 ? "gratis" : ""}>
          {op.porContaDoCliente ? "Pelo app" : op.valor === 0 ? "Grátis" : brl(op.valor)}
        </em>
      </label>
    );
  };

  return (
    <MolduraPagina>
      <nav className="lj-migalha" aria-label="Você está em">
        <Link href="/">Loja</Link>
        <span>/</span>
        <span>Carrinho</span>
      </nav>

      <div className="cr-topo">
        <div className="cr-topo-esq">
          <h1>{passo === "pronto" ? "Pedido confirmado!" : passo === "checkout" ? "Finalizar compra" : "Carrinho"}</h1>
          <p>
            {passo === "pronto"
              ? "Obrigado pela sua compra!"
              : passo === "checkout"
                ? "Confira seus dados de entrega e escolha a forma de pagamento."
                : "Clique em finalizar compra para efetuar o seu pedido."}
          </p>
        </div>

        <div className="cr-topo-dir">
          {passo !== "pronto" && (
            <Link href="/produtos/" className="cr-btn-cont-topo">
              ← Continuar comprando
            </Link>
          )}
          <div className="cr-passos" aria-label="Etapas da compra">
            <span className={`cr-passo ${passo === "carrinho" ? "ativo" : "feito"}`}>
              <i>1</i> Carrinho
            </span>
            <span className={`cr-passo ${passo === "checkout" ? "ativo" : passo === "pronto" ? "feito" : ""}`}>
              <i>2</i> Finalizar compra
            </span>
            <span className={`cr-passo ${passo === "pronto" ? "ativo" : ""}`}>
              <i>3</i> Confirmação
            </span>
          </div>
        </div>
      </div>

      {carregando ? (
        <div className="ct-card">
          <p className="ct-sub" style={{ margin: 0 }}>
            Carregando seu carrinho…
          </p>
        </div>
      ) : passo === "pronto" && resultado ? (
        <section className="ct-card cr-pronto" aria-label="Confirmação do pedido">
          <span className="cr-pronto-selo">✓ Pedido recebido com sucesso</span>
          <h2>
            Pedido #{resultado.pedido.numero} · {brl(resultado.pedido.total)}
          </h2>
          <p style={{ margin: 0, color: "var(--tinta-2)", maxWidth: "52ch" }}>
            {v?.config.textoFinalizar || "Recebemos seu pedido! Acompanhe o andamento ou envie o comprovante pelo WhatsApp."}
          </p>

          {resultado.pix && (
            <div className="cr-pix-box">
              <strong className="cr-pix-titulo">
                <IconePix tamanho={22} />
                Pague com Pix
              </strong>
              <QrPix codigo={resultado.pix.codigo} tamanho={210} className="cr-pix-qr" />
              {resultado.pix.chave && (
                <p className="cr-pix-meta">
                  Chave Pix: <strong>{resultado.pix.chave}</strong>
                  {resultado.pix.recebedor ? ` · ${resultado.pix.recebedor}` : ""}
                </p>
              )}
              <label className="cr-pix-codigo-label">
                <span>Código Pix (Copia e Cola)</span>
                <textarea readOnly rows={3} value={resultado.pix.codigo} onFocus={(e) => e.currentTarget.select()} />
              </label>
              <button
                type="button"
                className="ct-btn"
                onClick={() => {
                  void navigator.clipboard?.writeText(resultado.pix!.codigo);
                  setCopiadoPix(true);
                }}
              >
                {copiadoPix ? "✓ Código Pix copiado!" : "Copiar código Pix"}
              </button>
              <small style={{ color: "var(--tinta-3)" }}>{resultado.pix.instrucoes}</small>
            </div>
          )}

          {resultado.cartao?.link && (
            <a className="ct-btn" href={resultado.cartao.link} target="_blank" rel="noopener">
              Pagar com cartão de crédito ou débito
            </a>
          )}
          {(resultado.cartao?.instrucoes || resultado.gatewayAviso) && (
            <p className="cr-pix-meta" style={{ maxWidth: 420, margin: "0 auto" }}>
              {resultado.cartao?.instrucoes || resultado.gatewayAviso}
            </p>
          )}

          {resultado.transferencia && (
            <div className="cr-pix-box">
              <strong style={{ color: "var(--noite)" }}>Dados para transferência</strong>
              <p style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: "0.9rem" }}>{resultado.transferencia.dados}</p>
              <small style={{ color: "var(--tinta-3)" }}>{resultado.transferencia.instrucoes}</small>
            </div>
          )}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <a href={resultado.whatsapp} target="_blank" rel="noopener" className="cr-btn-zap">
              {resultado.pedido.metodo === "whatsapp"
                ? "Combinar pagamento pelo WhatsApp"
                : "Enviar comprovante pelo WhatsApp"}
            </a>
            <Link href={`/rastrear/?codigo=${resultado.pedido.numero}`} className="ct-btn ouro">
              Rastrear pedido #{resultado.pedido.numero}
            </Link>
            <Link href="/conta/?aba=pedidos" className="ct-btn claro">
              Meus pedidos
            </Link>
          </div>
        </section>
      ) : linhas.length === 0 ? (
        <>
          <section className="cr-vazio" aria-label="Carrinho vazio">
            <span className="cr-vazio-ic" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2M9.5 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17.5 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" />
              </svg>
            </span>
            <h2>Não existem produtos no carrinho</h2>
            <p>Escolha seus produtos para começar o pedido.</p>
            <Link href="/produtos/" className="ct-btn ouro">
              ← Continuar comprando
            </Link>
          </section>

          {sugestoes.length > 0 && (
            <section className="cr-sugestoes" aria-label="Produtos recomendados">
              <h3>Sugestões da loja para você</h3>
              <div className="cr-sug-grid">
                {sugestoes.map((p) => {
                  const pr = precoAtual(p);
                  return (
                    <article key={p.id} className="cr-sug-card">
                      {p.imagens[0] && <img src={p.imagens[0]} alt={p.nome} />}
                      <strong>{p.nome}</strong>
                      <span style={{ color: "var(--manto)", fontWeight: 900 }}>{pr !== null ? brl(pr) : "Sob consulta"}</span>
                      <button type="button" className="ct-btn sm" onClick={() => adicionarSugestao(p.id)}>
                        Adicionar ao carrinho
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      ) : passo === "carrinho" ? (
        <>
          {/* Barra de progresso (desconto de 10% acima de R$ 200 + desconto no Pix) */}
          {subtotal > 0 && (
            <div className="cr-progresso" role="status">
              <p className="cr-progresso-tit">
                {faltaDescCompra === 0
                  ? `Parabéns! Você ganhou ${descCompraPct}% de desconto neste pedido!`
                  : `Faltam ${brl(faltaDescCompra)} para ganhar ${descCompraPct}% de desconto!`}
              </p>
              <div
                className="cr-progresso-trilha"
                role="progressbar"
                aria-label={`Progresso para ${descCompraPct}% de desconto`}
                aria-valuenow={pctDescCompra}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="cr-progresso-barra" style={{ width: `${pctDescCompra}%` }} />
              </div>
              <div className="cr-beneficios-faixa">
                <div className={`cr-beneficio-pill${faltaDescCompra === 0 ? " ativo" : ""}`}>
                  <span className="cr-beneficio-tag">{descCompraPct}% OFF</span>
                  <span>
                    {faltaDescCompra === 0 ? (
                      <>
                        <strong>{descCompraPct}% de desconto aplicado!</strong> (compras acima de {brl(descCompraMin)})
                      </>
                    ) : (
                      <>
                        Compras acima de <strong>{brl(descCompraMin)}</strong> têm{" "}
                        <strong>{descCompraPct}% de desconto</strong>
                      </>
                    )}
                  </span>
                </div>

                <div className="cr-beneficio-pill pix">
                  <IconePix tamanho={20} />
                  <span>
                    Pagando com <strong>Pix</strong> você ganha{" "}
                    <strong>{pixPercEfetivo}% de desconto</strong>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Tabela principal do carrinho */}
          <div className="cr-caixa">
            <div className="cr-head" aria-hidden="true">
              <span>Produto</span>
              <span>Quantidade</span>
              <span>Preço</span>
              <span>Excluir</span>
            </div>

            <ul className="cr-lista">
              {itens.map((item) => {
                const prod = v?.produtos.find((p) => p.id === item.produtoId);
                const va = item.variacaoId ? prod?.variacoes.find((x) => x.id === item.variacaoId) : undefined;
                const precoBase = va ? (va.preco ?? prod?.preco ?? null) : (prod?.preco ?? null);
                const emPromo = precoBase !== null && item.preco !== null && item.preco < precoBase;

                return (
                  <li key={item.produtoId + (item.variacaoId ?? "")} className="cr-item">
                    <div className="cr-prod">
                      <Link href={prod ? urlProduto(prod.slug) : "/produtos/"} className="cr-thumb">
                        {item.imagem ? <img src={item.imagem} alt={item.nome} /> : null}
                      </Link>
                      <div className="cr-prod-info">
                        <Link href={prod ? urlProduto(prod.slug) : "/produtos/"} className="cr-prod-nome">
                          {item.nome}
                        </Link>
                        <div className="cr-prod-meta">
                          {item.detalhe && (
                            <span>
                              Opção: <strong>{item.detalhe}</strong>
                            </span>
                          )}
                          {item.sku && (
                            <span>
                              Cód: <strong>{item.sku}</strong>
                            </span>
                          )}
                          <span>
                            Estoque: <span className="cr-est-ok">{item.erro ? "Verificar" : "Disponível"}</span>
                          </span>
                        </div>
                        {item.erro && <p className="cr-est-erro">{item.erro}</p>}
                      </div>
                    </div>

                    <div className="cr-qtd" role="group" aria-label={`Quantidade de ${item.nome}`}>
                      <button
                        type="button"
                        aria-label="Diminuir quantidade"
                        onClick={() => alterarQtd(item.produtoId, item.variacaoId, item.qtd - 1)}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={item.qtd}
                        aria-label={`Quantidade de ${item.nome}`}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!Number.isNaN(val) && val > 0) alterarQtd(item.produtoId, item.variacaoId, val);
                        }}
                      />
                      <button
                        type="button"
                        aria-label="Aumentar quantidade"
                        onClick={() => alterarQtd(item.produtoId, item.variacaoId, item.qtd + 1)}
                      >
                        +
                      </button>
                    </div>

                    <div className="cr-preco">
                      {emPromo && precoBase !== null && <del>{brl(precoBase * item.qtd)}</del>}
                      <strong>{item.preco !== null ? brl(item.preco * item.qtd) : "Sob consulta"}</strong>
                      {item.qtd > 1 && item.preco !== null && <small>{brl(item.preco)} cada</small>}
                    </div>

                    <button
                      type="button"
                      className="cr-excluir"
                      title="Excluir produto"
                      aria-label={`Excluir ${item.nome} do carrinho`}
                      onClick={() => removerItem(item.produtoId, item.variacaoId)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Subtotal */}
            <div className="cr-faixa cr-subtotal">
              <span>Subtotal:</span>
              <strong>{brl(subtotal)}</strong>
            </div>

            {/* Incentivo: quanto falta para a entrega grátis (regra configurada no painel) */}
            {(() => {
              const minimo = v?.config.freteGratisMinimo;
              if (!minimo || subtotal <= 0) return null;
              const falta = minimo - subtotal;
              return (
                <div className={`cr-gratis${falta <= 0 ? " ok" : ""}`}>
                  <p>
                    {falta > 0 ? (
                      <>
                        Faltam <b>{brl(falta)}</b> para a <b>entrega grátis</b> em Francisco Morato.
                      </>
                    ) : (
                      <>
                        <b>Você ganhou entrega grátis</b> em Francisco Morato.
                      </>
                    )}{" "}
                    Retirada na loja é sempre grátis.
                  </p>
                  <span className="cr-gratis-barra" aria-hidden="true">
                    <i style={{ width: `${Math.min(100, Math.round((subtotal / minimo) * 100))}%` }} />
                  </span>
                </div>
              );
            })()}

            {/* Calcule o frete */}
            <div className="cr-faixa">
              <div className="cr-linha-campo">
                <form className="cr-campo-grupo" onSubmit={calcularFrete}>
                  <label htmlFor="cr-cep">Calcule o frete:</label>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 0" }}>
                    <div className="cr-input-inline">
                      <input
                        id="cr-cep"
                        type="text"
                        inputMode="numeric"
                        maxLength={9}
                        value={cepInput}
                        onChange={(e) => {
                          const fmt = formatarCep(e.target.value);
                          setCepInput(fmt);
                          const dig = soDigitos(fmt);
                          if (dig.length === 8) {
                            setCalculandoFrete(true);
                            setFreteId(undefined);
                            setCepCalculado(fmt);
                            setCl((prev) => ({ ...prev, cep: fmt }));
                          } else {
                            setCepCalculado("");
                            setCidadeCep("");
                            setFreteId(undefined);
                          }
                        }}
                        placeholder="00000-000"
                      />
                      <button type="submit" disabled={calculandoFrete || soDigitos(cepInput).length < 8}>
                        {calculandoFrete ? "Calculando…" : "Calcular"}
                      </button>
                    </div>
                    <a
                      href="https://buscacepinter.correios.com.br/app/endereco/index.php"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cr-cep-ajuda"
                    >
                      Não sei meu CEP
                    </a>
                  </div>
                </form>

                <div className="cr-frete-res">
                  {cidadeCep && <p className="cr-frete-cidade">Entrega para: {cidadeCep}</p>}
                  {calculandoFrete ? (
                    <p className="cr-frete-carregando">Calculando as opções de entrega…</p>
                  ) : (
                    <>
                      {opcoesTransportadora.length > 0 ? (
                        <>
                          <div className="cr-frete-opcoes" role="radiogroup" aria-label="Formas de envio">
                            {opcoesTransportadora.map((op) => renderOpcaoFrete(op, "frete-carrinho"))}
                          </div>
                          {opcoesTransportadora.some((o) => o.origem === "frenet") && (
                            <p className="cr-frete-origem">Cotação via Correios (PAC e SEDEX) e Frenet</p>
                          )}
                        </>
                      ) : calc?.erro ? (
                        <p className="ct-alerta erro" style={{ margin: 0 }}>
                          {calc.erro}
                        </p>
                      ) : (
                        <p className="cr-frete-dica">
                          Retire grátis na loja ou digite seu CEP para ver a entrega em Francisco Morato e região.
                        </p>
                      )}

                      {opcoesAppEntrega.length > 0 && (
                        <div className="cr-frete-app-bloco">
                          <p className="cr-frete-app-tit">Ou prefere chamar a entrega pelo aplicativo?</p>
                          <div className="cr-frete-opcoes" role="radiogroup" aria-label="Entrega por aplicativo">
                            {opcoesAppEntrega.map((op) => renderOpcaoFrete(op, "frete-carrinho"))}
                          </div>
                          {ehEntregaApp(calc?.frete?.metodo) && (
                            <p className="cr-frete-app-aviso">
                              Você escolheu{" "}
                              <strong>
                                {calc?.frete?.metodo === "app-99-entregas" ? "99 Entregas" : "Uber Entregas"}
                              </strong>
                              . O frete não é cobrado na loja: após confirmar seu pedido, enviaremos pelo WhatsApp o
                              endereço e o aviso quando estiver pronto para você chamar o entregador pelo app.
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Cupom de desconto */}
            <div className="cr-faixa">
              <div className="cr-linha-campo">
                <form className="cr-campo-grupo" onSubmit={aplicarCupom}>
                  <label htmlFor="cr-cupom">Cupom de desconto:</label>
                  {cupomAplicado && !calc?.erroCupom ? (
                    <div className="cr-cupom-tag">
                      <span>
                        Cupom <strong>{cupomAplicado}</strong> aplicado
                        {calc?.desconto ? ` (− ${brl(calc.desconto)})` : calc?.freteGratis ? " (Frete Grátis)" : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCupomAplicado("");
                          setCupomInput("");
                        }}
                      >
                        Remover
                      </button>
                    </div>
                  ) : (
                    <div className="cr-input-inline">
                      <input
                        id="cr-cupom"
                        type="text"
                        value={cupomInput}
                        onChange={(e) => setCupomInput(e.target.value.toUpperCase())}
                        placeholder="Digite seu cupom"
                      />
                      <button type="submit" disabled={!cupomInput.trim()}>
                        Usar cupom
                      </button>
                    </div>
                  )}
                </form>
                {cupomAplicado && calc?.erroCupom && (
                  <p className="ct-alerta erro" style={{ margin: 0, alignSelf: "center" }}>
                    {calc.erroCupom}
                  </p>
                )}
              </div>
            </div>

            {/* Total + desconto automático + desconto Pix + parcelas */}
            <div className="cr-faixa cr-total-band">
              {calc && calc.descontoAutomatico > 0 && (
                <div className="cr-resumo-lin desc">
                  <span>Desconto compras acima de {brl(descCompraMin)} ({descCompraPct}%):</span>
                  <span>− {brl(calc.descontoAutomatico)}</span>
                </div>
              )}
              {calc && calc.desconto - calc.descontoAutomatico > 0 && (
                <div className="cr-resumo-lin desc">
                  <span>Desconto do cupom:</span>
                  <span>− {brl(calc.desconto - calc.descontoAutomatico)}</span>
                </div>
              )}
              {calc?.frete && (
                <div className="cr-resumo-lin">
                  <span>Frete ({calc.frete.nome}):</span>
                  <span>
                    {ehEntregaApp(calc.frete.metodo)
                      ? "Pelo app (R$ 0,00 na loja)"
                      : calc.frete.valor === 0
                        ? "Grátis"
                        : brl(calc.frete.valor)}
                  </span>
                </div>
              )}
              <div className="cr-total-valor">
                <span>Total:</span>
                <strong>
                  {brl(total)}
                  {calc?.temSobConsulta && <small style={{ fontSize: "0.75rem", fontWeight: 600 }}> + itens sob consulta</small>}
                </strong>
              </div>
              {valorComPixEfetivo !== null && (
                <p className="cr-pix-info">
                  <IconePix tamanho={18} />
                  <span>
                    via <strong>Pix</strong> por <strong>{brl(valorComPixEfetivo)}</strong> ({pixPercEfetivo}% de desconto)
                  </span>
                </p>
              )}
              {parcelas > 1 && (
                <p className="cr-parcelas">
                  ou em até <strong>{parcelas}x de {brl(Math.round(total / parcelas))}</strong> sem juros
                </p>
              )}
            </div>
          </div>

          {/* Ações inferiores: Limpar carrinho / Finalizar compra */}
          <div className="cr-acoes-fim">
            <div className="cr-acoes-esq">
              <button
                type="button"
                className="cr-btn-limpar"
                onClick={() => atualizarLinhas(() => [])}
              >
                Limpar carrinho
              </button>
            </div>
            <button
              type="button"
              className="cr-btn-finalizar"
              disabled={!v?.config.lojaAberta || itens.length === 0}
              onClick={() => {
                setPasso("checkout");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              {v?.config.lojaAberta === false ? "Loja fechada no momento" : "Finalizar compra →"}
            </button>
          </div>
        </>
      ) : (
        /* Etapa 2: Finalizar compra */
        <div className="cr-checkout">
          <form id="cr-form-checkout" className="ct-card" onSubmit={enviarPedido}>
            <div className="cr-sec">
              <h2>1. Seus dados</h2>
              <div className="ct-form">
                <label className="ct-campo">
                  <span>Nome completo</span>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={cl.nome}
                    onChange={(e) => setCl({ ...cl, nome: e.target.value })}
                  />
                </label>
                <div className="ct-row">
                  <label className="ct-campo">
                    <span>E-mail</span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={cl.email}
                      onChange={(e) => setCl({ ...cl, email: e.target.value })}
                    />
                  </label>
                  <label className="ct-campo">
                    <span>WhatsApp{v?.config.exigirTelefone ? "" : " (opcional)"}</span>
                    <input
                      type="tel"
                      autoComplete="tel"
                      required={v?.config.exigirTelefone}
                      value={cl.telefone}
                      onChange={(e) => setCl({ ...cl, telefone: e.target.value })}
                      placeholder="(11) 99999-9999"
                    />
                  </label>
                </div>
                {v?.config.exigirCpf && (
                  <label className="ct-campo">
                    <span>CPF</span>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      value={cl.cpf}
                      onChange={(e) => setCl({ ...cl, cpf: e.target.value })}
                      placeholder="000.000.000-00"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="cr-sec">
              <h2>2. Endereço e entrega</h2>
              <div className="ct-form">
                <div className="ct-row">
                  <label className="ct-campo">
                    <span>CEP</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={9}
                      required={exigeEndereco}
                      value={cl.cep}
                      onChange={(e) => {
                        const f = formatarCep(e.target.value);
                        setCl({ ...cl, cep: f });
                        setCepInput(f);
                        if (soDigitos(f).length === 8) {
                          setCalculandoFrete(true);
                          setFreteId(undefined);
                          setCepCalculado(f);
                        } else {
                          setCepCalculado("");
                          setFreteId(undefined);
                        }
                      }}
                      placeholder="00000-000"
                    />
                  </label>
                  <label className="ct-campo">
                    <span>Número</span>
                    <input
                      type="text"
                      required={exigeEndereco}
                      value={cl.numero}
                      onChange={(e) => setCl({ ...cl, numero: e.target.value })}
                    />
                  </label>
                </div>
                <label className="ct-campo">
                  <span>Rua / Avenida</span>
                  <input
                    type="text"
                    required={exigeEndereco}
                    value={cl.rua}
                    onChange={(e) => setCl({ ...cl, rua: e.target.value })}
                  />
                </label>
                <div className="ct-row-3">
                  <label className="ct-campo">
                    <span>Complemento</span>
                    <input
                      type="text"
                      value={cl.complemento}
                      onChange={(e) => setCl({ ...cl, complemento: e.target.value })}
                      placeholder="Apto, bloco…"
                    />
                  </label>
                  <label className="ct-campo">
                    <span>Bairro</span>
                    <input
                      type="text"
                      required={exigeEndereco}
                      value={cl.bairro}
                      onChange={(e) => setCl({ ...cl, bairro: e.target.value })}
                    />
                  </label>
                  <label className="ct-campo">
                    <span>UF</span>
                    <input
                      type="text"
                      maxLength={2}
                      required={exigeEndereco}
                      value={cl.uf}
                      onChange={(e) => setCl({ ...cl, uf: e.target.value.toUpperCase() })}
                      placeholder="SP"
                    />
                  </label>
                </div>
                <label className="ct-campo">
                  <span>Cidade</span>
                  <input
                    type="text"
                    required={exigeEndereco}
                    value={cl.cidade}
                    onChange={(e) => setCl({ ...cl, cidade: e.target.value })}
                  />
                </label>

                {calculandoFrete ? (
                  <p className="cr-frete-carregando">Calculando as opções de entrega…</p>
                ) : (
                  <>
                    {opcoesTransportadora.length > 0 ? (
                      <div className="cr-frete-opcoes" style={{ maxWidth: "100%" }} role="radiogroup" aria-label="Forma de entrega">
                        {opcoesTransportadora.map((op) => renderOpcaoFrete(op, "frete-checkout"))}
                        {opcoesTransportadora.some((o) => o.origem === "frenet") && (
                          <p className="cr-frete-origem">Cotação via Correios (PAC e SEDEX) e Frenet</p>
                        )}
                      </div>
                    ) : calc?.erro ? (
                      <p className="ct-alerta erro">{calc.erro}</p>
                    ) : null}

                    {opcoesAppEntrega.length > 0 && (
                      <div className="cr-frete-app-bloco" style={{ maxWidth: "100%" }}>
                        <p className="cr-frete-app-tit">Ou prefere chamar a entrega pelo aplicativo?</p>
                        <div className="cr-frete-opcoes" style={{ maxWidth: "100%" }} role="radiogroup" aria-label="Entrega por aplicativo">
                          {opcoesAppEntrega.map((op) => renderOpcaoFrete(op, "frete-checkout"))}
                        </div>
                        {ehEntregaApp(calc?.frete?.metodo) && (
                          <p className="cr-frete-app-aviso">
                            Você escolheu{" "}
                            <strong>
                              {calc?.frete?.metodo === "app-99-entregas" ? "99 Entregas" : "Uber Entregas"}
                            </strong>
                            . O frete não é cobrado na loja: após confirmar seu pedido, enviaremos pelo WhatsApp o
                            endereço e o aviso quando estiver pronto para você chamar o entregador pelo app.
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}

                <label className="ct-campo cr-campo-area">
                  <span>Observações do pedido (opcional)</span>
                  <textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: embalagem para presente, recado…" />
                </label>
              </div>
            </div>
          </form>

          {/* Resumo lateral do pedido + Pagamento */}
          <aside className="ct-card cr-resumo-box" aria-label="Resumo do pedido">
            <h2>Resumo do pedido</h2>
            <ul className="cr-resumo-itens">
              {itens.map((it) => (
                <li key={it.produtoId + (it.variacaoId ?? "")}>
                  <span>
                    {it.qtd}× {it.nome}
                    {it.detalhe ? ` (${it.detalhe})` : ""}
                  </span>
                  <strong>{it.preco !== null ? brl(it.preco * it.qtd) : "Sob consulta"}</strong>
                </li>
              ))}
            </ul>
            <div className="cr-resumo-totais">
              <div>
                <span>Subtotal</span>
                <span>{brl(subtotal)}</span>
              </div>
              {calc && calc.desconto > 0 && (
                <div style={{ color: "#15803d", fontWeight: 700 }}>
                  <span>Descontos</span>
                  <span>− {brl(calc.desconto)}</span>
                </div>
              )}
              {calc?.frete && (
                <div>
                  <span>Entrega ({calc.frete.nome})</span>
                  <span>
                    {ehEntregaApp(calc.frete.metodo)
                      ? "Pelo app"
                      : calc.frete.valor === 0
                        ? "Grátis"
                        : brl(calc.frete.valor)}
                  </span>
                </div>
              )}
              <div className="fim">
                <span>Total</span>
                <span>{brl(total)}</span>
              </div>
            </div>

            <div className="cr-resumo-pag">
              <h3>3. Pagamento</h3>
              {v?.config.pagamentos.length ? (
                <div className="cr-frete-opcoes" style={{ maxWidth: "100%" }} role="radiogroup" aria-label="Forma de pagamento">
                  {v.config.pagamentos.map((pg) => {
                    const sel = pagamento === pg.id;
                    return (
                      <label key={pg.id} className={`cr-frete-opt${sel ? " sel" : ""}`}>
                        <span className="cr-frete-opt-esq">
                          <input
                            type="radio"
                            name="pagamento-checkout"
                            checked={sel}
                            onChange={() => setPagamento(pg.id)}
                          />
                          {pg.id === "pix" && <IconePix tamanho={20} />}
                          <span>
                            <b>{pg.titulo}</b>
                            {(pg.credito || pg.debito) && (
                              <small>
                                {[pg.credito && "Crédito", pg.debito && "Débito"].filter(Boolean).join(" · ")}
                              </small>
                            )}
                            {sel && pg.instrucoes && <small>{pg.instrucoes}</small>}
                          </span>
                        </span>
                        {pg.desconto ? <em className="gratis">{pg.desconto}% OFF</em> : pg.gateway ? <em className="gratis">Cartão</em> : null}
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="ct-alerta erro">Nenhuma forma de pagamento ativa no momento.</p>
              )}

              {pagamento === "pix" && (
                <div className="cr-pix-checkout" aria-live="polite">
                  <div className="cr-pix-checkout-topo">
                    <span className="cr-pix-titulo">
                      <IconePix tamanho={20} />
                      Pagamento via Pix ({pixPercEfetivo}% de desconto)
                    </span>
                    <strong>{brl(total)}</strong>
                  </div>

                  {!pixGerado ? (
                    <div className="cr-pix-checkout-cta">
                      <p>
                        Clique no botão abaixo para gerar agora o <strong>QR Code</strong> e o{" "}
                        <strong>código Pix Copia e Cola</strong> com o valor exato do seu pedido.
                      </p>
                      <button
                        type="button"
                        className="cr-btn-gerar-pix"
                        onClick={gerarPixCheckout}
                        disabled={gerandoPix || total <= 0}
                      >
                        <IconePix tamanho={18} />
                        {gerandoPix ? "Gerando código Pix…" : "Gerar Pix e código para pagamento"}
                      </button>
                    </div>
                  ) : (
                    <div className="cr-pix-checkout-res">
                      <div className="cr-pix-checkout-grid">
                        <QrPix codigo={pixGerado.codigo} tamanho={180} className="cr-pix-qr" />
                        <div className="cr-pix-checkout-dados">
                          <p className="cr-pix-meta">
                            Valor com {pixPercEfetivo}% de desconto: <strong>{brl(pixGerado.valor)}</strong>
                          </p>
                          <p className="cr-pix-meta">
                            Favorecido: <strong>{pixGerado.recebedor}</strong>
                          </p>
                          <p className="cr-pix-meta">
                            Chave Pix: <strong>{pixGerado.chave}</strong>
                          </p>
                          <label className="cr-pix-codigo-label">
                            <span>Código Pix (Copia e Cola)</span>
                            <textarea
                              readOnly
                              rows={3}
                              value={pixGerado.codigo}
                              onFocus={(e) => e.currentTarget.select()}
                            />
                          </label>
                          <div className="cr-pix-acoes">
                            <button
                              type="button"
                              className="ct-btn sm"
                              onClick={() => {
                                void navigator.clipboard?.writeText(pixGerado.codigo);
                                setCopiadoPixCheckout(true);
                              }}
                            >
                              {copiadoPixCheckout ? "✓ Código Pix copiado!" : "Copiar código Pix"}
                            </button>
                            <button
                              type="button"
                              className="ct-btn sm claro"
                              onClick={gerarPixCheckout}
                              disabled={gerandoPix}
                            >
                              Atualizar Pix
                            </button>
                          </div>
                        </div>
                      </div>
                      <small className="cr-pix-dica">
                        Pague pelo app do seu banco usando o QR Code ou o código acima e clique em{" "}
                        <strong>Confirmar pedido</strong> para concluir sua compra.
                      </small>
                    </div>
                  )}

                  {erroPix && (
                    <p className="ct-alerta erro" style={{ margin: 0 }}>
                      {erroPix}
                    </p>
                  )}
                </div>
              )}
            </div>

            {erroEnvio && (
              <p className="ct-alerta erro" role="alert" style={{ marginTop: 14, marginBottom: 0 }}>
                {erroEnvio}
              </p>
            )}

            <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
              <button
                type="submit"
                form="cr-form-checkout"
                className="cr-btn-finalizar"
                style={{ width: "100%" }}
                disabled={enviando || !pgSelecionado}
              >
                {enviando ? "Finalizando pedido…" : `Confirmar pedido · ${brl(total)}`}
              </button>
              <button type="button" className="ct-btn claro" onClick={() => setPasso("carrinho")}>
                ← Voltar ao carrinho
              </button>
            </div>
          </aside>
        </div>
      )}
    </MolduraPagina>
  );
}
