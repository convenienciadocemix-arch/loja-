#!/usr/bin/env node
/**
 * Cria a loja de um novo cliente a partir deste modelo.
 *
 *   npm run novo-cliente -- "E:\Clientes\doceria" --nome "Doceria Bella" --email dona@doceria.com.br
 *
 * Copia o modelo (sem node_modules, .next, .git, .env e dados), cria a pasta de dados ao lado
 * (doceria-dados), o .env.local e um cliente.json já com o nome, pronto para "npm run marca".
 */
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { RAIZ, lerJson, opcao, posicionais, sair } from "./_comum.mjs";

const args = process.argv.slice(2);
const destinoArg = posicionais(args)[0];
if (!destinoArg) sair('Informe a pasta da nova loja. Ex.: npm run novo-cliente -- "E:\\Clientes\\doceria" --nome "Doceria Bella"');

const destino = path.resolve(process.cwd(), destinoArg);
if (destino === RAIZ || destino.startsWith(RAIZ + path.sep)) sair("A nova loja precisa ficar fora da pasta do modelo.");
if (existsSync(destino) && readdirSync(destino).length) sair(`A pasta ${destino} já existe e não está vazia.`);

const pastaSlug = path.basename(destino);
const nome = opcao(args, "nome") || pastaSlug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const email = opcao(args, "email") || "";
const slug = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "loja";

const FORA = new Set(["node_modules", ".next", ".git", "cliente.json", "next-env.d.ts"]);
cpSync(RAIZ, destino, {
  recursive: true,
  filter: (origem) => {
    const n = path.basename(origem);
    if (origem === RAIZ) return true;
    if (FORA.has(n) || n.endsWith(".tsbuildinfo")) return false;
    if (n.startsWith(".env") && n !== ".env.example") return false;
    if (/^marca-exportada/.test(n)) return false;
    return true;
  },
});

const dados = path.resolve(destino, "..", `${pastaSlug}-dados`);
mkdirSync(path.join(dados, "arquivos"), { recursive: true });

const pkgArq = path.join(destino, "package.json");
const pkg = lerJson(pkgArq);
pkg.name = `loja-${slug}`.slice(0, 214);
pkg.version = "1.0.0";
writeFileSync(pkgArq, JSON.stringify(pkg, null, 2) + "\n");

writeFileSync(
  path.join(destino, ".env.local"),
  [
    "# Endereço público da loja (troque pelo domínio do cliente ao publicar)",
    "NEXT_PUBLIC_SITE_URL=http://localhost:3001",
    "",
    "# E-mail de quem entra no painel /admin (sem ele, vale o e-mail usado no primeiro acesso)",
    `ADMIN_EMAIL=${email}`,
    "",
    "# Pasta dos dados da loja (produtos, pedidos, fotos, senha). Fica fora do site.",
    `DADOS_DIR=${dados}`,
    "",
  ].join("\n"),
);

const cliente = lerJson(path.join(RAIZ, "cliente.exemplo.json"));
cliente.marca.nome = nome;
const palavras = nome.toUpperCase().split(/\s+/);
cliente.marca.logo = { ...cliente.marca.logo, texto: palavras[0], destaque: palavras.slice(1).join(" ") };
if (email) cliente.marca.contato = { ...cliente.marca.contato, email };
writeFileSync(path.join(destino, "cliente.json"), JSON.stringify(cliente, null, 2) + "\n");

console.log(`
✔ Loja "${nome}" criada em ${destino}
  Dados da loja: ${dados}

Próximos passos:
  cd "${destino}"
  npm install
  (coloque logo, favicon e banners na pasta marca/ e preencha o cliente.json)
  npm run marca -- cliente.json
  npm run dev            -> http://localhost:3001  e  http://localhost:3001/admin
`);
