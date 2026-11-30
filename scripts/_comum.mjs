import { createHash, randomBytes } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const lerJson = (arquivo) => JSON.parse(readFileSync(arquivo, "utf-8").replace(/^\uFEFF/, ""));

export function sair(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

/** Valor de --nome no comando (ou null). */
export function opcao(args, nome) {
  const i = args.indexOf(`--${nome}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : null;
}

/** Argumentos que não são opções (--x valor). */
export function posicionais(args) {
  const r = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) i++;
    else r.push(args[i]);
  }
  return r;
}

function variavelDoEnvLocal(nome) {
  const arq = path.join(RAIZ, ".env.local");
  if (!existsSync(arq)) return "";
  const linha = readFileSync(arq, "utf-8").split(/\r?\n/).find((l) => l.trim().startsWith(`${nome}=`));
  return linha ? linha.slice(linha.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "") : "";
}

/** Mesma pasta de dados que o site usa: --dados, DADOS_DIR (ambiente ou .env.local) ou <pasta-do-site>-dados ao lado. */
export function pastaDados(args) {
  const arg = opcao(args, "dados");
  if (arg) return path.resolve(process.cwd(), arg);
  return path.resolve(RAIZ, process.env.DADOS_DIR || variavelDoEnvLocal("DADOS_DIR") || path.join("..", `${path.basename(RAIZ)}-dados`));
}

export function lerLojaJson(dados) {
  const arq = path.join(dados, "loja.json");
  return existsSync(arq) ? lerJson(arq) : {};
}

/** Grava loja.json guardando antes uma cópia em backups/. */
export function salvarLojaJson(dados, d) {
  mkdirSync(path.join(dados, "arquivos"), { recursive: true });
  const arq = path.join(dados, "loja.json");
  if (existsSync(arq)) {
    mkdirSync(path.join(dados, "backups"), { recursive: true });
    const quando = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    copyFileSync(arq, path.join(dados, "backups", `loja-${quando}.json`));
  }
  const tmp = `${arq}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(d));
  renameSync(tmp, arq);
}

/** Junta objetos campo a campo; listas e valores simples são trocados inteiros. */
export function mesclar(base, novo) {
  if (novo === undefined) return base;
  if (Array.isArray(novo) || typeof novo !== "object" || novo === null) return novo;
  const r = { ...(base && typeof base === "object" && !Array.isArray(base) ? base : {}) };
  for (const k of Object.keys(novo)) r[k] = mesclar(r[k], novo[k]);
  return r;
}

export const novoId = () => randomBytes(6).toString("hex");

/** Mesmos formatos que o painel aceita para imagens (SVG fica de fora por segurança). */
const IMAGENS = new Set(["jpg", "jpeg", "png", "webp", "gif", "ico"]);

/**
 * Imagem informada no arquivo do cliente: endereços (/..., http...) ficam como estão;
 * caminho de arquivo é copiado para a pasta de arquivos da loja e vira /api/arquivo/<nome>.
 */
export function prepararImagem(valor, baseDir, dados) {
  if (typeof valor !== "string" || !valor.trim()) return "";
  const v = valor.trim();
  if (v.startsWith("/") && !existsSync(v)) return v;
  if (/^https?:\/\//i.test(v)) return v;
  const origem = path.resolve(baseDir, v);
  if (!existsSync(origem)) sair(`Imagem não encontrada: ${origem}`);
  const ext = path.extname(origem).slice(1).toLowerCase();
  if (!IMAGENS.has(ext)) sair(`Formato não aceito (${ext || "sem extensão"}): ${origem}. Use JPG, PNG, WEBP, GIF ou ICO.`);
  const conteudo = readFileSync(origem);
  const nome = `marca-${createHash("sha256").update(conteudo).digest("hex").slice(0, 12)}.${ext}`;
  mkdirSync(path.join(dados, "arquivos"), { recursive: true });
  writeFileSync(path.join(dados, "arquivos", nome), conteudo);
  return `/api/arquivo/${nome}`;
}

/** Vitrine inicial do modelo (a mesma que o site usa quando loja.json ainda não tem seções). */
export function secoesPadrao() {
  const { secoes } = lerJson(path.join(RAIZ, "src", "modelo", "vitrine-padrao.json"));
  const daqui7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  return secoes.map((s) => (s.tipo === "oferta" && !s.termina ? { ...s, termina: daqui7 } : s));
}

export const lateralPadrao = () => lerJson(path.join(RAIZ, "src", "modelo", "vitrine-padrao.json")).lateralProdutos;
