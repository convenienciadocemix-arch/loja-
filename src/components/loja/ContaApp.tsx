"use client";

import Link from "next/link";
import { urlProduto } from "@/lib/urls";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EVENTO_CARRINHO, lerCarrinhoLocal } from "@/lib/carrinho-cliente";
import type { Vitrine } from "@/lib/loja-dados";
import { brl, cpfValido, type LinhaCarrinho, precoAtual, soDigitos } from "@/lib/loja-tipos";
import { MolduraPagina } from "./MolduraPagina";

type ClienteResumo = {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  cpf?: string;
  foto?: string;
  provedores?: ("google" | "microsoft")[];
  endereco?: {
    cep: string;
    rua: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cidade: string;
    uf: string;
  } | null;
  desejos: string[];
};

function IconeGoogle() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="ct-social-ic">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.84l-3.88-3.02c-1.07.72-2.44 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.12A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.33a7.2 7.2 0 0 1 0-4.66V6.55H1.27a12 12 0 0 0 0 10.9l4-3.12z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.55l4 3.12c.95-2.85 3.6-4.92 6.73-4.92z" />
    </svg>
  );
}

function IconeMicrosoft() {
  return (
    <svg viewBox="0 0 23 23" aria-hidden="true" className="ct-social-ic">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="12" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="12" width="10" height="10" fill="#00A4EF" />
      <rect x="12" y="12" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

type PedidoCliente = {
  id: string;
  numero: number;
  chave: string;
  criado: string;
  status: string;
  statusNome: string;
  statusCor: string;
  statusTexto: string;
  total: number;
  temSobConsulta: boolean;
  itens: { nome: string; detalhe?: string; qtd: number; preco: number | null }[];
  frete: { nome: string; valor: number } | null;
  pagamento: string;
  rastreio?: { codigo: string; transportadora: string; link?: string };
};

type ProdutoDesejo = {
  id: string;
  slug: string;
  nome: string;
  preco: number | null;
  precoPromo?: number | null;
  imagens: string[];
};

type Aba = "carrinho" | "dados" | "pedidos" | "desejos";

function formatarCpf(v: string): string {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function formatarTelefone(v: string): string {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function formatarCep(v: string): string {
  const d = soDigitos(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function ContaApp() {
  const params = useSearchParams();
  const abaParam = params.get("aba");
  const erroOAuth = params.get("erro");
  const provedorOAuth = params.get("provedor");
  const entrouCom = params.get("entrou");
  const completarParam = params.get("completar") === "1";
  const [aba, setAba] = useState<Aba>(
    abaParam === "pedidos" || abaParam === "desejos" || abaParam === "dados" || abaParam === "carrinho"
      ? abaParam
      : "dados",
  );
  const [carregando, setCarregando] = useState(true);
  const [cliente, setCliente] = useState<ClienteResumo | null>(null);
  const [precisaCompletar, setPrecisaCompletar] = useState(false);
  const [pedidos, setPedidos] = useState<PedidoCliente[]>([]);
  const [desejos, setDesejos] = useState<ProdutoDesejo[]>([]);
  const [vitrine, setVitrine] = useState<Vitrine | null>(null);
  const [linhasCarrinho, setLinhasCarrinho] = useState<LinhaCarrinho[]>([]);
  const [avisoConta, setAvisoConta] = useState<string>("");

  const avisoOAuth = (() => {
    const nomeProv = provedorOAuth === "microsoft" ? "Microsoft" : "Google";
    if (entrouCom === "google" || entrouCom === "microsoft") {
      const provLabel = entrouCom === "microsoft" ? "Microsoft" : "Google";
      if (completarParam || precisaCompletar) {
        return {
          tipo: "info" as const,
          texto: `Login com ${provLabel} realizado! Agora complete seu cadastro informando Nome completo, CPF, E-mail e Celular/WhatsApp.`,
        };
      }
      return {
        tipo: "ok" as const,
        texto: `Você entrou com sua conta ${provLabel}.`,
      };
    }
    if (erroOAuth === "oauth_nao_configurado") {
      return {
        tipo: "info" as const,
        texto: `O cadastro com ${nomeProv} está pronto, mas ainda falta configurar as chaves ${provedorOAuth === "microsoft" ? "MICROSOFT_CLIENT_ID / MICROSOFT_CLIENT_SECRET" : "GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET"} nas variáveis de ambiente do servidor.`,
      };
    }
    if (erroOAuth === "oauth_cancelado") {
      return { tipo: "info" as const, texto: `Acesso com ${nomeProv} cancelado.` };
    }
    if (erroOAuth === "oauth_estado" || erroOAuth === "oauth_falha" || erroOAuth === "provedor_invalido") {
      return {
        tipo: "erro" as const,
        texto: `Não foi possível concluir o acesso com ${nomeProv}. Tente novamente.`,
      };
    }
    return null;
  })();

  // Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginSenha, setLoginSenha] = useState("");
  const [erroLogin, setErroLogin] = useState("");
  const [enviandoLogin, setEnviandoLogin] = useState(false);

  // Cadastro
  const [cadNome, setCadNome] = useState("");
  const [cadCpf, setCadCpf] = useState("");
  const [cadEmail, setCadEmail] = useState("");
  const [cadTelefone, setCadTelefone] = useState("");
  const [cadCep, setCadCep] = useState("");
  const [cadNumero, setCadNumero] = useState("");
  const [cadRua, setCadRua] = useState("");
  const [cadComplemento, setCadComplemento] = useState("");
  const [cadBairro, setCadBairro] = useState("");
  const [cadCidade, setCadCidade] = useState("");
  const [cadUf, setCadUf] = useState("");
  const [cadBuscandoCep, setCadBuscandoCep] = useState(false);
  const [cadErroCep, setCadErroCep] = useState("");
  const [cadSenha, setCadSenha] = useState("");
  const [erroCad, setErroCad] = useState("");
  const [enviandoCad, setEnviandoCad] = useState(false);

  // Edição / Completar cadastro
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cpf, setCpf] = useState("");
  const [cep, setCep] = useState("");
  const [rua, setRua] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");
  const [uf, setUf] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [avisoDados, setAvisoDados] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    if (abaParam === "pedidos" || abaParam === "desejos" || abaParam === "dados" || abaParam === "carrinho") {
      setAba(abaParam);
    }
  }, [abaParam]);

  useEffect(() => {
    const sinc = () => setLinhasCarrinho(lerCarrinhoLocal());
    sinc();
    fetch("/api/loja", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((v) => {
        if (v) setVitrine(v);
      })
      .catch(() => {});
    window.addEventListener(EVENTO_CARRINHO, sinc);
    window.addEventListener("storage", sinc);
    return () => {
      window.removeEventListener(EVENTO_CARRINHO, sinc);
      window.removeEventListener("storage", sinc);
    };
  }, []);

  const itensCarrinho = useMemo(() => {
    if (!vitrine) return [];
    return linhasCarrinho
      .map((l) => {
        const prod = vitrine.produtos.find((p) => p.id === l.produtoId);
        if (!prod || l.qtd < 1) return null;
        const va = l.variacaoId ? prod.variacoes.find((x) => x.id === l.variacaoId) : undefined;
        const base = va ? { preco: va.preco ?? prod.preco, precoPromo: va.precoPromo ?? null } : prod;
        const preco = precoAtual(base);
        const detalhe = va
          ? Object.entries(va.atributos)
              .map(([k, x]) => `${k}: ${x}`)
              .join(", ")
          : undefined;
        return {
          chave: l.produtoId + (l.variacaoId ?? ""),
          slug: prod.slug,
          nome: prod.nome,
          detalhe,
          qtd: l.qtd,
          preco,
          imagem: prod.imagens[0],
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [vitrine, linhasCarrinho]);

  const totalItensCarrinho = useMemo(
    () => linhasCarrinho.reduce((s, l) => s + Math.max(0, l.qtd), 0),
    [linhasCarrinho],
  );
  const subtotalCarrinho = useMemo(
    () => itensCarrinho.reduce((s, it) => s + (it.preco ?? 0) * it.qtd, 0),
    [itensCarrinho],
  );

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const r = await fetch("/api/conta", { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        setCliente(j.cliente ?? null);
        setPrecisaCompletar(Boolean(j.precisaCompletar));
        setPedidos(j.pedidos ?? []);
        setDesejos(j.desejos ?? []);
        if (j.cliente) {
          const c: ClienteResumo = j.cliente;
          setNome(c.nome ?? "");
          setEmail(c.email ?? "");
          setTelefone(c.telefone ? formatarTelefone(c.telefone) : "");
          setCpf(c.cpf ? formatarCpf(c.cpf) : "");
          setCep(c.endereco?.cep ?? "");
          setRua(c.endereco?.rua ?? "");
          setNumero(c.endereco?.numero ?? "");
          setComplemento(c.endereco?.complemento ?? "");
          setBairro(c.endereco?.bairro ?? "");
          setCidade(c.endereco?.cidade ?? "");
          setUf(c.endereco?.uf ?? "");
        }
      }
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function buscarCep(valor: string) {
    setCep(valor);
    const d = soDigitos(valor);
    if (d.length !== 8) return;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const j = await r.json();
      if (!j.erro) {
        if (j.logradouro) setRua(j.logradouro);
        if (j.bairro) setBairro(j.bairro);
        if (j.localidade) setCidade(j.localidade);
        if (j.uf) setUf(j.uf);
      }
    } catch {
      /* segue manual */
    }
  }

  async function fazerLogin(e: React.FormEvent) {
    e.preventDefault();
    setErroLogin("");
    setEnviandoLogin(true);
    try {
      const r = await fetch("/api/conta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "entrar", email: loginEmail, senha: loginSenha }),
      });
      const j = await r.json();
      if (!r.ok) setErroLogin(j.erro ?? "Não foi possível entrar.");
      else {
        await carregar();
        if (lerCarrinhoLocal().length > 0) {
          setAba("carrinho");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
    } catch {
      setErroLogin("Erro de conexão. Tente novamente.");
    } finally {
      setEnviandoLogin(false);
    }
  }

  async function buscarCepCadastro(valor: string) {
    const fmt = formatarCep(valor);
    setCadCep(fmt);
    setCadErroCep("");
    const d = soDigitos(fmt);
    if (d.length !== 8) {
      setCadRua("");
      setCadBairro("");
      setCadCidade("");
      setCadUf("");
      return;
    }
    setCadBuscandoCep(true);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const j = (await r.json()) as {
        erro?: boolean;
        logradouro?: string;
        bairro?: string;
        localidade?: string;
        uf?: string;
      };
      if (j.erro) {
        setCadErroCep("CEP não encontrado. Confira os números digitados.");
        setCadRua("");
        setCadBairro("");
        setCadCidade("");
        setCadUf("");
      } else {
        setCadRua(j.logradouro ?? "");
        setCadBairro(j.bairro ?? "");
        setCadCidade(j.localidade ?? "");
        setCadUf((j.uf ?? "").toUpperCase());
      }
    } catch {
      setCadErroCep("Não foi possível consultar o CEP agora. Você pode preencher o endereço abaixo.");
    } finally {
      setCadBuscandoCep(false);
    }
  }

  async function fazerCadastro(e: React.FormEvent) {
    e.preventDefault();
    setErroCad("");
    if (!cpfValido(cadCpf)) {
      setErroCad("CPF inválido. Informe um CPF verdadeiro com 11 dígitos.");
      return;
    }
    setEnviandoCad(true);
    try {
      const endereco =
        soDigitos(cadCep).length === 8 || cadRua.trim()
          ? {
              cep: cadCep.trim(),
              rua: cadRua.trim(),
              numero: cadNumero.trim(),
              complemento: cadComplemento.trim() || undefined,
              bairro: cadBairro.trim(),
              cidade: cadCidade.trim(),
              uf: cadUf.trim().toUpperCase().slice(0, 2),
            }
          : null;
      const r = await fetch("/api/conta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          acao: "cadastrar",
          nome: cadNome,
          cpf: cadCpf,
          email: cadEmail,
          telefone: cadTelefone,
          endereco,
          senha: cadSenha,
        }),
      });
      const j = await r.json();
      if (!r.ok) setErroCad(j.erro ?? "Não foi possível criar a conta.");
      else {
        try {
          localStorage.setItem(
            "cc-loja-cliente",
            JSON.stringify({
              nome: cadNome,
              email: cadEmail,
              telefone: cadTelefone,
              cpf: cadCpf,
              cep: cadCep,
              rua: cadRua,
              numero: cadNumero,
              complemento: cadComplemento,
              bairro: cadBairro,
              cidade: cadCidade,
              uf: cadUf,
            }),
          );
        } catch {
          /* nada */
        }
        setAvisoConta("Cadastro salvo com sucesso! Confira abaixo os produtos do seu carrinho.");
        setAba("carrinho");
        await carregar();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setErroCad("Erro de conexão. Tente novamente.");
    } finally {
      setEnviandoCad(false);
    }
  }

  async function concluirCadastroSocial(e: React.FormEvent) {
    e.preventDefault();
    setAvisoDados(null);
    if (!cpfValido(cpf)) {
      setAvisoDados({ tipo: "erro", texto: "CPF inválido. Informe um CPF verdadeiro com 11 dígitos." });
      return;
    }
    setSalvando(true);
    try {
      const r = await fetch("/api/conta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "completar", nome, cpf, email, telefone }),
      });
      const j = await r.json();
      if (!r.ok) {
        setAvisoDados({ tipo: "erro", texto: j.erro ?? "Verifique os campos obrigatórios." });
      } else {
        setCliente(j.cliente);
        setPrecisaCompletar(Boolean(j.precisaCompletar));
        try {
          localStorage.setItem(
            "cc-loja-cliente",
            JSON.stringify({ nome, email: j.cliente.email, telefone, cpf, cep, rua, numero, complemento, bairro, cidade, uf }),
          );
        } catch {
          /* nada */
        }
        setAvisoConta("Cadastro salvo com sucesso! Confira abaixo os produtos do seu carrinho.");
        setAba("carrinho");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setAvisoDados({ tipo: "erro", texto: "Erro de conexão ao salvar." });
    } finally {
      setSalvando(false);
    }
  }

  async function salvarDados(e: React.FormEvent) {
    e.preventDefault();
    setAvisoDados(null);
    if (cpf.trim() && !cpfValido(cpf)) {
      setAvisoDados({ tipo: "erro", texto: "CPF inválido. Informe um CPF verdadeiro com 11 dígitos." });
      return;
    }
    setSalvando(true);
    try {
      const endereco = cep || rua ? { cep, rua, numero, complemento, bairro, cidade, uf } : null;
      const r = await fetch("/api/conta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "atualizar", nome, email, telefone, cpf, endereco }),
      });
      const j = await r.json();
      if (!r.ok) setAvisoDados({ tipo: "erro", texto: j.erro ?? "Erro ao salvar." });
      else {
        setCliente(j.cliente);
        setPrecisaCompletar(Boolean(j.precisaCompletar));
        try {
          localStorage.setItem(
            "cc-loja-cliente",
            JSON.stringify({ nome, email: j.cliente.email, telefone, cpf, cep, rua, numero, complemento, bairro, cidade, uf }),
          );
        } catch {
          /* nada */
        }
        setAvisoConta("Cadastro atualizado com sucesso! Confira abaixo os produtos do seu carrinho.");
        setAba("carrinho");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setAvisoDados({ tipo: "erro", texto: "Erro de conexão ao salvar." });
    } finally {
      setSalvando(false);
    }
  }

  async function removerDesejo(produtoId: string) {
    const r = await fetch("/api/conta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao: "desejo", produtoId }),
    });
    if (r.ok) setDesejos((d) => d.filter((x) => x.id !== produtoId));
  }

  async function sair() {
    await fetch("/api/conta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao: "sair" }),
    });
    setCliente(null);
    setPedidos([]);
    setDesejos([]);
  }

  return (
    <MolduraPagina>
      <nav className="lj-migalha" aria-label="Você está em">
        <Link href="/">Loja</Link>
        <span>/</span>
        <span>Minha Conta</span>
      </nav>

      <div className="lj-sub-head">
        <div>
          <h1>{cliente ? `Olá, ${cliente.nome.split(" ")[0]}` : "Minha Conta"}</h1>
          <p>
            {cliente
              ? "Gerencie seus dados de entrega, acompanhe seus pedidos e consulte sua lista de desejos."
              : "Entre na sua conta ou faça seu cadastro para acompanhar pedidos e agilizar suas próximas compras."}
          </p>
        </div>
        <Link href="/rastrear/" className="ct-btn ouro">
          Rastrear pedido
        </Link>
      </div>

      {avisoOAuth && (
        <p className={`ct-alerta ${avisoOAuth.tipo}`} style={{ marginBottom: 18 }}>
          {avisoOAuth.texto}
        </p>
      )}

      {carregando ? (
        <div className="ct-card">
          <p className="ct-sub" style={{ margin: 0 }}>
            Carregando sua conta…
          </p>
        </div>
      ) : !cliente ? (
        <div className="ct-auth-grid">
          <section className="ct-card" aria-labelledby="tit-entrar">
            <h2 id="tit-entrar">Já tenho conta</h2>
            <p className="ct-sub">Acesse com seu e-mail e senha cadastrados.</p>
            <form className="ct-form" onSubmit={fazerLogin}>
              <label className="ct-campo">
                <span>E-mail</span>
                <input type="email" required autoComplete="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="voce@email.com" />
              </label>
              <label className="ct-campo">
                <span>Senha</span>
                <input type="password" required autoComplete="current-password" value={loginSenha} onChange={(e) => setLoginSenha(e.target.value)} placeholder="Sua senha" />
              </label>
              {erroLogin && <p className="ct-alerta erro">{erroLogin}</p>}
              <button type="submit" className="ct-btn" disabled={enviandoLogin}>
                {enviandoLogin ? "Entrando…" : "Entrar"}
              </button>
            </form>
          </section>

          <section className="ct-card" aria-labelledby="tit-cadastrar">
            <h2 id="tit-cadastrar">Quero me cadastrar</h2>
            <p className="ct-sub">
              Preencha seus dados abaixo para criar sua conta e acompanhar seus pedidos.
            </p>
            <form className="ct-form" onSubmit={fazerCadastro}>
              <div className="ct-row">
                <label className="ct-campo">
                  <span>Nome completo</span>
                  <input type="text" required autoComplete="name" value={cadNome} onChange={(e) => setCadNome(e.target.value)} placeholder="Seu nome completo" />
                </label>
                <label className="ct-campo">
                  <span>CPF</span>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    maxLength={14}
                    className={soDigitos(cadCpf).length === 11 && !cpfValido(cadCpf) ? "invalido" : undefined}
                    value={cadCpf}
                    onChange={(e) => {
                      setCadCpf(formatarCpf(e.target.value));
                      setErroCad("");
                    }}
                    placeholder="000.000.000-00"
                  />
                  {soDigitos(cadCpf).length === 11 && (
                    <small className={cpfValido(cadCpf) ? "ct-campo-ok" : "ct-campo-erro"}>
                      {cpfValido(cadCpf) ? "✓ CPF válido" : "CPF inválido. Informe um CPF verdadeiro."}
                    </small>
                  )}
                </label>
              </div>
              <div className="ct-row">
                <label className="ct-campo">
                  <span>E-mail</span>
                  <input type="email" required autoComplete="email" value={cadEmail} onChange={(e) => setCadEmail(e.target.value)} placeholder="voce@email.com" />
                </label>
                <label className="ct-campo">
                  <span>Celular / WhatsApp</span>
                  <input type="tel" autoComplete="tel" value={cadTelefone} onChange={(e) => setCadTelefone(formatarTelefone(e.target.value))} placeholder="(11) 99999-9999" />
                </label>
              </div>
              <div className="ct-row">
                <label className="ct-campo">
                  <span>CEP</span>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    maxLength={9}
                    autoComplete="postal-code"
                    value={cadCep}
                    onChange={(e) => buscarCepCadastro(e.target.value)}
                    placeholder="00000-000"
                  />
                </label>
                <label className="ct-campo">
                  <span>Número</span>
                  <input
                    type="text"
                    required
                    value={cadNumero}
                    onChange={(e) => setCadNumero(e.target.value)}
                    placeholder="Ex.: 123"
                  />
                </label>
              </div>
              {cadBuscandoCep && (
                <p className="ct-alerta info" style={{ margin: 0 }}>
                  Buscando endereço pelo CEP…
                </p>
              )}
              {cadErroCep && (
                <p className="ct-alerta erro" style={{ margin: 0 }}>
                  {cadErroCep}
                </p>
              )}
              {(cadRua || cadCidade || cadErroCep) && (
                <>
                  {cadRua && (
                    <div className="ct-alerta ok" style={{ margin: 0 }}>
                      <strong>Endereço encontrado:</strong> {cadRua}
                      {cadNumero ? `, nº ${cadNumero}` : ""}
                      {cadComplemento ? ` (${cadComplemento})` : ""}
                      {cadBairro ? ` — ${cadBairro}` : ""}
                      {cadCidade ? `, ${cadCidade}` : ""}
                      {cadUf ? ` - ${cadUf}` : ""}
                    </div>
                  )}
                  <div className="ct-row">
                    <label className="ct-campo">
                      <span>Rua / Avenida</span>
                      <input type="text" required value={cadRua} onChange={(e) => setCadRua(e.target.value)} placeholder="Preenchido pelo CEP" />
                    </label>
                    <label className="ct-campo">
                      <span>Complemento (opcional)</span>
                      <input type="text" value={cadComplemento} onChange={(e) => setCadComplemento(e.target.value)} placeholder="Apto, bloco, casa…" />
                    </label>
                  </div>
                  <div className="ct-row-3">
                    <label className="ct-campo">
                      <span>Bairro</span>
                      <input type="text" required value={cadBairro} onChange={(e) => setCadBairro(e.target.value)} />
                    </label>
                    <label className="ct-campo">
                      <span>Cidade</span>
                      <input type="text" required value={cadCidade} onChange={(e) => setCadCidade(e.target.value)} />
                    </label>
                    <label className="ct-campo">
                      <span>UF</span>
                      <input type="text" required maxLength={2} value={cadUf} onChange={(e) => setCadUf(e.target.value.toUpperCase())} placeholder="SP" />
                    </label>
                  </div>
                </>
              )}
              <label className="ct-campo">
                <span>Senha (mínimo 6 caracteres)</span>
                <input type="password" required minLength={6} autoComplete="new-password" value={cadSenha} onChange={(e) => setCadSenha(e.target.value)} placeholder="Crie uma senha" />
              </label>
              {erroCad && <p className="ct-alerta erro">{erroCad}</p>}
              <button type="submit" className="ct-btn ouro" disabled={enviandoCad}>
                {enviandoCad ? "Salvando cadastro…" : "Salvar cadastro"}
              </button>
            </form>
          </section>
        </div>
      ) : precisaCompletar ? (
        <section className="ct-card" style={{ maxWidth: 640 }} aria-labelledby="tit-completar">
          <h2 id="tit-completar">Complete seu cadastro</h2>
          <p className="ct-sub">
            Sua conta {cliente.provedores?.includes("microsoft") ? "Microsoft" : "Google"} já está conectada! Falta apenas preencher e confirmar os 4 dados abaixo para concluir seu cadastro:
          </p>
          {cliente.provedores && cliente.provedores.length > 0 && (
            <div className="ct-provs">
              {cliente.provedores.includes("google") && (
                <span className="ct-prov-tag">
                  <IconeGoogle />
                  Conta Google conectada
                </span>
              )}
              {cliente.provedores.includes("microsoft") && (
                <span className="ct-prov-tag">
                  <IconeMicrosoft />
                  Conta Microsoft conectada
                </span>
              )}
            </div>
          )}
          <form className="ct-form" onSubmit={concluirCadastroSocial}>
            <label className="ct-campo">
              <span>Nome completo *</span>
              <input
                type="text"
                required
                autoComplete="name"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Digite seu nome completo"
              />
            </label>
            <div className="ct-row">
              <label className="ct-campo">
                <span>CPF *</span>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={cpf}
                  onChange={(e) => setCpf(formatarCpf(e.target.value))}
                  placeholder="000.000.000-00"
                />
              </label>
              <label className="ct-campo">
                <span>Celular / WhatsApp *</span>
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(formatarTelefone(e.target.value))}
                  placeholder="(11) 99999-9999"
                />
              </label>
            </div>
            <label className="ct-campo">
              <span>E-mail *</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@email.com"
              />
            </label>
            {avisoDados && <p className={`ct-alerta ${avisoDados.tipo}`}>{avisoDados.texto}</p>}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <button type="submit" className="ct-btn ouro" disabled={salvando}>
                {salvando ? "Salvando cadastro…" : "Concluir cadastro"}
              </button>
              <button type="button" className="ct-btn claro" onClick={sair}>
                Sair desta conta
              </button>
            </div>
          </form>
        </section>
      ) : (
        <div className="ct-layout">
          <aside className="ct-nav" aria-label="Menu da conta">
            <div className="ct-nav-perfil">
              <span className="ct-nav-bola">
                {cliente.foto ? (
                  <img src={cliente.foto} alt="" referrerPolicy="no-referrer" />
                ) : (
                  cliente.nome.slice(0, 1).toUpperCase()
                )}
              </span>
              <div>
                <strong>{cliente.nome}</strong>
                <small>{cliente.email}</small>
              </div>
            </div>
            <button type="button" aria-current={aba === "carrinho" ? "page" : undefined} onClick={() => setAba("carrinho")}>
              <span>Meu Carrinho</span>
              <small>{totalItensCarrinho}</small>
            </button>
            <button type="button" aria-current={aba === "dados" ? "page" : undefined} onClick={() => setAba("dados")}>
              Meus Dados
            </button>
            <button type="button" aria-current={aba === "pedidos" ? "page" : undefined} onClick={() => setAba("pedidos")}>
              <span>Meus Pedidos</span>
              <small>{pedidos.length}</small>
            </button>
            <button type="button" aria-current={aba === "desejos" ? "page" : undefined} onClick={() => setAba("desejos")}>
              <span>Desejos</span>
              <small>{desejos.length}</small>
            </button>
            <Link href="/rastrear/">Rastrear Pedido</Link>
            <button type="button" className="ct-sair" onClick={sair}>
              Sair da conta
            </button>
          </aside>

          <section className="ct-card">
            {aba === "carrinho" && (
              <>
                {avisoConta && (
                  <p className="ct-alerta ok" style={{ marginBottom: 16 }}>
                    {avisoConta}
                  </p>
                )}
                <h2>Produtos no seu carrinho</h2>
                <p className="ct-sub">
                  Seus dados já estão prontos para agilizar a entrega. Revise os itens abaixo ou finalize sua compra.
                </p>
                {itensCarrinho.length === 0 ? (
                  <div className="ct-vazio">
                    <p>Seu carrinho está vazio no momento. Explore os produtos da loja.</p>
                    <Link href="/produtos/" className="ct-btn ouro">
                      Continuar comprando
                    </Link>
                  </div>
                ) : (
                  <div className="ct-carrinho">
                    <ul className="ct-carrinho-lista">
                      {itensCarrinho.map((it) => (
                        <li key={it.chave} className="ct-carrinho-item">
                          <Link href={urlProduto(it.slug)} className="ct-carrinho-thumb">
                            {it.imagem ? <img src={it.imagem} alt={it.nome} /> : null}
                          </Link>
                          <div className="ct-carrinho-info">
                            <Link href={urlProduto(it.slug)} className="ct-carrinho-nome">
                              {it.nome}
                            </Link>
                            <small>
                              Quantidade: <strong>{it.qtd}</strong>
                              {it.detalhe ? ` · ${it.detalhe}` : ""}
                            </small>
                          </div>
                          <div className="ct-carrinho-preco">
                            <strong>{it.preco !== null ? brl(it.preco * it.qtd) : "Sob consulta"}</strong>
                            {it.qtd > 1 && it.preco !== null && <small>{brl(it.preco)} cada</small>}
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="ct-carrinho-rodape">
                      <div className="ct-carrinho-sub">
                        <span>Subtotal ({totalItensCarrinho} {totalItensCarrinho === 1 ? "item" : "itens"})</span>
                        <strong>{brl(subtotalCarrinho)}</strong>
                      </div>
                      <div className="ct-carrinho-acoes">
                        <Link href="/produtos/" className="ct-btn claro">
                          ← Continuar comprando
                        </Link>
                        <Link href="/carrinho/" className="ct-btn ouro">
                          Ir para o carrinho / Finalizar compra →
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {aba === "dados" && (
              <>
                <h2>Meus dados e endereço</h2>
                <p className="ct-sub">Estes dados ficam salvos para agilizar suas próximas compras na loja.</p>
                {cliente.provedores && cliente.provedores.length > 0 && (
                  <div className="ct-provs">
                    {cliente.provedores.includes("google") && (
                      <span className="ct-prov-tag">
                        <IconeGoogle />
                        Conectado com Google
                      </span>
                    )}
                    {cliente.provedores.includes("microsoft") && (
                      <span className="ct-prov-tag">
                        <IconeMicrosoft />
                        Conectado com Microsoft
                      </span>
                    )}
                  </div>
                )}
                <form className="ct-form" onSubmit={salvarDados}>
                  <div className="ct-row">
                    <label className="ct-campo">
                      <span>Nome completo</span>
                      <input type="text" required value={nome} onChange={(e) => setNome(e.target.value)} />
                    </label>
                    <label className="ct-campo">
                      <span>E-mail</span>
                      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                    </label>
                  </div>
                  <div className="ct-row">
                    <label className="ct-campo">
                      <span>CPF</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={14}
                        className={soDigitos(cpf).length === 11 && !cpfValido(cpf) ? "invalido" : undefined}
                        value={cpf}
                        onChange={(e) => setCpf(formatarCpf(e.target.value))}
                        placeholder="000.000.000-00"
                      />
                      {soDigitos(cpf).length === 11 && (
                        <small className={cpfValido(cpf) ? "ct-campo-ok" : "ct-campo-erro"}>
                          {cpfValido(cpf) ? "✓ CPF válido" : "CPF inválido. Informe um CPF verdadeiro."}
                        </small>
                      )}
                    </label>
                    <label className="ct-campo">
                      <span>Celular / WhatsApp</span>
                      <input type="tel" value={telefone} onChange={(e) => setTelefone(formatarTelefone(e.target.value))} placeholder="(11) 99999-9999" />
                    </label>
                  </div>
                  <label className="ct-campo">
                    <span>CEP</span>
                    <input type="text" value={cep} onChange={(e) => buscarCep(e.target.value)} placeholder="00000-000" />
                  </label>
                  <div className="ct-row">
                    <label className="ct-campo">
                      <span>Rua / Avenida</span>
                      <input type="text" value={rua} onChange={(e) => setRua(e.target.value)} />
                    </label>
                    <label className="ct-campo">
                      <span>Número</span>
                      <input type="text" value={numero} onChange={(e) => setNumero(e.target.value)} />
                    </label>
                  </div>
                  <div className="ct-row-3">
                    <label className="ct-campo">
                      <span>Complemento</span>
                      <input type="text" value={complemento} onChange={(e) => setComplemento(e.target.value)} placeholder="Apto, bloco…" />
                    </label>
                    <label className="ct-campo">
                      <span>Bairro</span>
                      <input type="text" value={bairro} onChange={(e) => setBairro(e.target.value)} />
                    </label>
                    <label className="ct-campo">
                      <span>UF</span>
                      <input type="text" maxLength={2} value={uf} onChange={(e) => setUf(e.target.value.toUpperCase())} placeholder="SP" />
                    </label>
                  </div>
                  <label className="ct-campo">
                    <span>Cidade</span>
                    <input type="text" value={cidade} onChange={(e) => setCidade(e.target.value)} />
                  </label>
                  {avisoDados && <p className={`ct-alerta ${avisoDados.tipo}`}>{avisoDados.texto}</p>}
                  <div>
                    <button type="submit" className="ct-btn" disabled={salvando}>
                      {salvando ? "Salvando…" : "Salvar alterações"}
                    </button>
                  </div>
                </form>
              </>
            )}

            {aba === "pedidos" && (
              <>
                <h2>Meus Pedidos</h2>
                <p className="ct-sub">Pedidos associados ao e-mail {cliente.email}.</p>
                {pedidos.length === 0 ? (
                  <div className="ct-vazio">
                    <p>Você ainda não fez pedidos com este e-mail. Se já tem um código de rastreio, pode consultá-lo diretamente.</p>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <Link href="/produtos/" className="ct-btn">
                        Ver produtos da loja
                      </Link>
                      <Link href="/rastrear/" className="ct-btn claro">
                        Rastrear por código
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="ct-pedidos">
                    {pedidos.map((p) => (
                      <article key={p.id} className="ct-pedido">
                        <div className="ct-pedido-topo">
                          <div>
                            <span className="ct-pedido-num">Pedido #{p.numero}</span>{" "}
                            <small style={{ color: "var(--tinta-3)" }}>
                              · {new Date(p.criado).toLocaleDateString("pt-BR")}
                            </small>
                          </div>
                          <span className="ct-status" style={{ background: p.statusCor }}>
                            {p.statusNome}
                          </span>
                        </div>
                        <ul className="ct-pedido-itens">
                          {p.itens.map((it, idx) => (
                            <li key={idx}>
                              <span>
                                {it.qtd}× {it.nome}
                                {it.detalhe ? ` (${it.detalhe})` : ""}
                              </span>
                              <strong>{it.preco !== null ? brl(it.preco * it.qtd) : "Sob consulta"}</strong>
                            </li>
                          ))}
                        </ul>
                        <div className="ct-pedido-rodape">
                          <div>
                            <span className="ct-pedido-total">
                              {p.temSobConsulta && p.total === 0 ? "Sob consulta" : brl(p.total)}
                            </span>
                            {p.rastreio?.codigo && (
                              <small style={{ display: "block", color: "var(--tinta-3)" }}>
                                Rastreio: <strong>{p.rastreio.codigo}</strong> ({p.rastreio.transportadora})
                              </small>
                            )}
                          </div>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <Link
                              href={`/rastrear/?codigo=${encodeURIComponent(p.rastreio?.codigo || String(p.numero))}`}
                              className="ct-btn sm ouro"
                            >
                              Rastrear entrega
                            </Link>
                            <Link href={`/?pedido=${p.numero}&chave=${encodeURIComponent(p.chave)}`} className="ct-btn sm claro">
                              Detalhes
                            </Link>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}

            {aba === "desejos" && (
              <>
                <h2>Lista de Desejos</h2>
                <p className="ct-sub">Seus produtos favoritos salvos para comprar quando quiser.</p>
                {desejos.length === 0 ? (
                  <div className="ct-vazio">
                    <p>Sua lista de desejos ainda está vazia. Toque no coração dos produtos para guardar os favoritos aqui.</p>
                    <Link href="/produtos/" className="ct-btn">
                      Explorar a loja
                    </Link>
                  </div>
                ) : (
                  <div className="ct-desejos">
                    {desejos.map((p) => {
                      const pr = precoAtual(p);
                      return (
                        <article key={p.id} className="ct-desejo">
                          {p.imagens[0] && <img src={p.imagens[0]} alt={p.nome} />}
                          <h3>{p.nome}</h3>
                          <strong style={{ color: "var(--noite)" }}>{pr !== null ? brl(pr) : "Sob consulta"}</strong>
                          <div className="ct-desejo-acoes">
                            <Link href={urlProduto(p.slug)} className="ct-btn sm">
                              Ver produto
                            </Link>
                            <button type="button" className="ct-btn sm claro" onClick={() => removerDesejo(p.id)}>
                              Remover
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </MolduraPagina>
  );
}
