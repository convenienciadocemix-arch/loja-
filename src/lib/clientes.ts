import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { pastaDados } from "@/lib/dados";
import { cpfValido, type Endereco } from "@/lib/loja-tipos";

export type ProvedorOAuth = "google" | "microsoft";

export type ClienteConta = {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  cpf?: string;
  foto?: string;
  provedores?: ProvedorOAuth[];
  cadastroCompleto?: boolean;
  endereco?: Endereco | null;
  desejos: string[];
  sal: string;
  hash: string;
  criado: string;
  alterado: string;
};

const soDigitos = (s: string | undefined) => (s ?? "").replace(/\D/g, "");

export function cadastroEstaCompleto(c: Pick<ClienteConta, "nome" | "email" | "telefone" | "cpf" | "cadastroCompleto" | "provedores">): boolean {
  if (c.cadastroCompleto === false) return false;
  if (!c.provedores || c.provedores.length === 0) return true;
  return (
    c.nome.trim().length >= 3 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim()) &&
    cpfValido(c.cpf) &&
    soDigitos(c.telefone).length >= 10
  );
}

export type ClientePublico = Omit<ClienteConta, "sal" | "hash">;

export const COOKIE_CLIENTE = "cc-loja-cliente";
const VALIDADE = 1000 * 60 * 60 * 24 * 30;

const arquivoClientes = () => path.join(pastaDados(), "clientes.json");
const arquivoSegredo = () => path.join(pastaDados(), "clientes-segredo.txt");

let segredoCache: string | null = null;
async function segredoCliente(): Promise<string> {
  if (process.env.CLIENTE_SEGREDO) return process.env.CLIENTE_SEGREDO;
  if (segredoCache) return segredoCache;
  try {
    const salvo = (await readFile(arquivoSegredo(), "utf-8")).trim();
    if (salvo) {
      segredoCache = salvo;
      return salvo;
    }
  } catch {
    /* gera na primeira vez */
  }
  const novo = randomBytes(32).toString("hex");
  await writeFile(arquivoSegredo(), novo, "utf-8");
  segredoCache = novo;
  return novo;
}

export async function lerClientes(): Promise<ClienteConta[]> {
  try {
    const lista = JSON.parse(await readFile(arquivoClientes(), "utf-8"));
    return Array.isArray(lista) ? (lista as ClienteConta[]) : [];
  } catch {
    return [];
  }
}

let fila: Promise<unknown> = Promise.resolve();
export function salvarClientes<R>(mudar: (lista: ClienteConta[]) => R | Promise<R>): Promise<R> {
  const tarefa = fila.then(async () => {
    const lista = await lerClientes();
    const res = await mudar(lista);
    const tmp = `${arquivoClientes()}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(lista), "utf-8");
    await rename(tmp, arquivoClientes());
    return res;
  });
  fila = tarefa.catch(() => {});
  return tarefa;
}

export function publico(c: ClienteConta): ClientePublico {
  const { sal: _s, hash: _h, ...pub } = c;
  return pub;
}

export async function criarSessaoCliente(id: string) {
  const ate = Date.now() + VALIDADE;
  const payload = `${id}.${ate}`;
  const ass = createHmac("sha256", await segredoCliente()).update(payload).digest("hex");
  return { valor: `${payload}.${ass}`, ate };
}

export async function idSessaoCliente(valor: string | undefined): Promise<string | null> {
  if (!valor) return null;
  const partes = valor.split(".");
  if (partes.length !== 3) return null;
  const [id, ate, ass] = partes;
  if (!id || !ate || !ass || Number(ate) < Date.now()) return null;
  const esperado = createHmac("sha256", await segredoCliente()).update(`${id}.${ate}`).digest("hex");
  if (esperado.length !== ass.length) return null;
  return timingSafeEqual(Buffer.from(esperado), Buffer.from(ass)) ? id : null;
}

export async function clienteDaSessao(cookieValor: string | undefined): Promise<ClienteConta | null> {
  const id = await idSessaoCliente(cookieValor);
  if (!id) return null;
  const lista = await lerClientes();
  return lista.find((c) => c.id === id) ?? null;
}

export async function cadastrarCliente(dados: {
  nome: string;
  email: string;
  telefone: string;
  cpf?: string;
  senha: string;
  endereco?: Endereco | null;
}) {
  const nome = dados.nome.trim();
  const email = dados.email.trim().toLowerCase();
  const telefone = dados.telefone.trim();
  const cpf = dados.cpf?.trim() || undefined;
  const senha = dados.senha;

  if (nome.length < 2) throw new Error("Informe seu nome completo.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Informe um e-mail válido.");
  if (!cpf || !cpfValido(cpf)) throw new Error("CPF inválido. Informe um CPF verdadeiro com 11 dígitos.");
  if (senha.length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres.");
  if (dados.endereco?.cep && soDigitos(dados.endereco.cep).length !== 8) {
    throw new Error("Informe um CEP válido com 8 dígitos.");
  }

  return salvarClientes((lista) => {
    if (lista.some((c) => c.email === email)) throw new Error("Já existe uma conta cadastrada com este e-mail.");
    const sal = randomBytes(16).toString("hex");
    const hash = scryptSync(senha, sal, 64).toString("hex");
    const agora = new Date().toISOString();
    const novo: ClienteConta = {
      id: randomBytes(8).toString("hex"),
      nome,
      email,
      telefone,
      cpf,
      endereco: dados.endereco ?? null,
      cadastroCompleto: true,
      desejos: [],
      sal,
      hash,
      criado: agora,
      alterado: agora,
    };
    lista.unshift(novo);
    return novo;
  });
}

export async function autenticarCliente(emailInput: string, senha: string): Promise<ClienteConta> {
  const email = emailInput.trim().toLowerCase();
  const lista = await lerClientes();
  const conta = lista.find((c) => c.email === email);
  if (!conta) throw new Error("E-mail ou senha incorretos.");
  if (!conta.hash || !conta.sal) {
    const provs = (conta.provedores ?? []).map((p) => (p === "google" ? "Google" : "Microsoft")).join(" ou ");
    throw new Error(
      provs
        ? `Esta conta usa acesso com ${provs}. Clique no botão correspondente para entrar.`
        : "E-mail ou senha incorretos.",
    );
  }
  const confere = timingSafeEqual(Buffer.from(conta.hash, "hex"), scryptSync(senha, conta.sal, 64));
  if (!confere) throw new Error("E-mail ou senha incorretos.");
  return conta;
}

export async function autenticarOuCriarClienteOAuth(dados: {
  provedor: ProvedorOAuth;
  nome: string;
  email: string;
  foto?: string;
}): Promise<ClienteConta> {
  const email = dados.email.trim().toLowerCase();
  const nome = dados.nome.trim() || email.split("@")[0];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("E-mail retornado pelo provedor é inválido.");

  return salvarClientes((lista) => {
    const agora = new Date().toISOString();
    const existente = lista.find((c) => c.email === email);
    if (existente) {
      const provs = new Set<ProvedorOAuth>(existente.provedores ?? []);
      provs.add(dados.provedor);
      existente.provedores = Array.from(provs);
      if (dados.foto && !existente.foto) existente.foto = dados.foto;
      if (!existente.nome && nome) existente.nome = nome;
      existente.alterado = agora;
      return existente;
    }

    const novo: ClienteConta = {
      id: randomBytes(8).toString("hex"),
      nome,
      email,
      telefone: "",
      foto: dados.foto,
      provedores: [dados.provedor],
      cadastroCompleto: false,
      desejos: [],
      sal: "",
      hash: "",
      criado: agora,
      alterado: agora,
    };
    lista.unshift(novo);
    return novo;
  });
}

export async function atualizarCliente(
  id: string,
  dados: { nome?: string; email?: string; telefone?: string; cpf?: string; endereco?: Endereco | null; completarCadastro?: boolean },
) {
  return salvarClientes((lista) => {
    const c = lista.find((x) => x.id === id);
    if (!c) throw new Error("Conta não encontrada.");
    if (dados.nome !== undefined) {
      const n = dados.nome.trim();
      if (n.length < 3) throw new Error("Informe seu nome completo.");
      c.nome = n;
    }
    if (dados.email !== undefined) {
      const em = dados.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) throw new Error("Informe um e-mail válido.");
      if (em !== c.email && lista.some((x) => x.id !== id && x.email === em)) {
        throw new Error("Este e-mail já está em uso por outra conta.");
      }
      c.email = em;
    }
    if (dados.telefone !== undefined) c.telefone = dados.telefone.trim();
    if (dados.cpf !== undefined) {
      const limpo = dados.cpf.trim();
      if (limpo && !cpfValido(limpo)) throw new Error("CPF inválido. Informe um CPF verdadeiro com 11 dígitos.");
      c.cpf = limpo || undefined;
    }
    if (dados.endereco !== undefined) c.endereco = dados.endereco;

    if (dados.completarCadastro) {
      if (c.nome.trim().length < 3) throw new Error("Informe seu nome completo.");
      if (!cpfValido(c.cpf)) throw new Error("CPF inválido. Informe um CPF verdadeiro com 11 dígitos.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) throw new Error("Informe um e-mail válido.");
      if (soDigitos(c.telefone).length < 10) throw new Error("Informe seu celular / WhatsApp com DDD.");
      c.cadastroCompleto = true;
    } else if (
      c.nome.trim().length >= 3 &&
      cpfValido(c.cpf) &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email) &&
      soDigitos(c.telefone).length >= 10
    ) {
      c.cadastroCompleto = true;
    }

    c.alterado = new Date().toISOString();
    return c;
  });
}

export async function alternarDesejoCliente(id: string, produtoId: string) {
  return salvarClientes((lista) => {
    const c = lista.find((x) => x.id === id);
    if (!c) throw new Error("Conta não encontrada.");
    const tem = c.desejos.includes(produtoId);
    c.desejos = tem ? c.desejos.filter((x) => x !== produtoId) : [produtoId, ...c.desejos];
    c.alterado = new Date().toISOString();
    return c.desejos;
  });
}
