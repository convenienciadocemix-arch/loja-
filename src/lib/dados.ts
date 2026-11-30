import "server-only";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Pasta de dados da loja (produtos, pedidos, configurações, fotos e a senha do painel).
 * Fica FORA da pasta do site, para não ser apagada quando a Hostinger publica uma nova versão.
 * No computador: pasta <nome-da-pasta-do-site>-dados ao lado do site. Pode ser trocada pela variável DADOS_DIR.
 */
function escolherPasta(): string {
  // Na Hostinger cada publicação roda numa pasta nova (…/domains/<site>/hbuilds/versions/<id>/):
  // os dados ficam na pasta do domínio, acima das versões.
  const raizDominio = process.cwd().match(/^(.*?)[\\/]hbuilds[\\/]/)?.[1];
  const candidatas = [
    process.env.DADOS_DIR,
    raizDominio && path.join(raizDominio, "loja-dados"),
    raizDominio ? undefined : path.resolve(process.cwd(), "..", `${path.basename(process.cwd())}-dados`),
    path.resolve(process.cwd(), ".dados"),
  ].filter(Boolean) as string[];
  for (const p of candidatas) {
    try {
      mkdirSync(path.join(p, "arquivos"), { recursive: true });
      return p;
    } catch {
      /* sem permissão: tenta a próxima */
    }
  }
  throw new Error("Nenhuma pasta com permissão de escrita para os dados da loja");
}

let pasta: string | null = null;
export const pastaDados = () => (pasta ??= escolherPasta());
export const pastaArquivos = () => path.join(pastaDados(), "arquivos");
export const novoId = () => randomBytes(6).toString("hex");

export type Midia = { url: string; nome: string; tipo: "imagem" | "video" | "pdf" | "arquivo"; tamanho: number };

/* ---------- senha do painel e sessão ---------- */

const arquivoSenha = () => path.join(pastaDados(), "senha.json");

/** Senha definida? (ADMIN_SENHA no servidor, ou a criada no primeiro acesso ao painel) */
export function senhaDefinida() {
  return Boolean(process.env.ADMIN_SENHA) || existsSync(arquivoSenha());
}

const resumoEmail = (email: string) => createHash("sha256").update(email.trim().toLowerCase()).digest("hex");

/** Primeiro acesso: guarda a senha e o resumo (hash) do e-mail de quem entrou, que passa a ser o responsável. */
export async function definirSenha(senha: string, email?: string) {
  const sal = randomBytes(16).toString("hex");
  const hash = scryptSync(senha, sal, 64).toString("hex");
  await writeFile(arquivoSenha(), JSON.stringify({ sal, hash, segredo: randomBytes(32).toString("hex"), ...(email ? { email: resumoEmail(email) } : {}) }));
}

async function lerSenha(): Promise<{ sal: string; hash: string; segredo: string; email?: string } | null> {
  try {
    return JSON.parse(await readFile(arquivoSenha(), "utf-8"));
  } catch {
    return null;
  }
}

export async function conferirSenha(senha: string) {
  if (process.env.ADMIN_SENHA) {
    const a = createHash("sha256").update(senha).digest();
    const b = createHash("sha256").update(process.env.ADMIN_SENHA).digest();
    return timingSafeEqual(a, b);
  }
  const s = await lerSenha();
  if (!s) return false;
  return timingSafeEqual(Buffer.from(s.hash, "hex"), scryptSync(senha, s.sal, 64));
}

/**
 * E-mail do responsável: ADMIN_EMAIL no servidor ou o usado no primeiro acesso ao painel.
 * Guardamos só o resumo (hash), nunca o endereço em texto. Sem nenhum dos dois, vale só a senha.
 */
export async function emailConfere(email: string) {
  const certo = process.env.ADMIN_EMAIL ? resumoEmail(process.env.ADMIN_EMAIL) : (await lerSenha())?.email;
  if (!certo) return true;
  return timingSafeEqual(Buffer.from(resumoEmail(email), "hex"), Buffer.from(certo, "hex"));
}

async function segredo() {
  return process.env.ADMIN_SEGREDO ?? (await lerSenha())?.segredo ?? process.env.ADMIN_SENHA ?? "";
}

export const COOKIE = "cc-loja-admin";
const VALIDADE = 1000 * 60 * 60 * 24 * 14;

export async function criarSessao() {
  const ate = Date.now() + VALIDADE;
  const assinatura = createHmac("sha256", await segredo()).update(String(ate)).digest("hex");
  return { valor: `${ate}.${assinatura}`, ate };
}

export async function sessaoValida(valor: string | undefined) {
  if (!valor) return false;
  const [ate, assinatura] = valor.split(".");
  if (!ate || !assinatura || Number(ate) < Date.now()) return false;
  const s = await segredo();
  if (!s) return false;
  const esperado = createHmac("sha256", s).update(ate).digest("hex");
  return esperado.length === assinatura.length && timingSafeEqual(Buffer.from(esperado), Buffer.from(assinatura));
}
