/**
 * Validação de SEO das páginas geradas (out/): rode depois do build com `npm run validar-seo`.
 * Confere canonical, títulos, descrições, noindex, JSON-LD, links internos e textos alternativos das imagens.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "out");
const DOMINIO = "https://docemixconveniencia.com.br";
const PRIVADAS = ["/carrinho/", "/conta/", "/admin/", "/404/", "/_not-found/", "/produto/_/", "/categoria/_/"];

const paginas = [];
(function andar(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory() && e.name !== "_next" && e.name !== "api" && !e.name.startsWith("__next")) andar(p);
    else if (e.name === "index.html") paginas.push(p);
  }
})(OUT);

const erros = [];
const avisos = [];
const titulos = new Map();
let produtosComOferta = 0;
let produtos = 0;
let lojaLocal = false;
let imagensSemAlt = 0;
let linksSemBarra = new Set();
const existe = (rota) => {
  try {
    return statSync(path.join(OUT, rota, "index.html")).isFile();
  } catch {
    return false;
  }
};

for (const arq of paginas) {
  const rota = "/" + path.relative(OUT, path.dirname(arq)).split(path.sep).join("/").replace(/^\.?$/, "") + (path.dirname(arq) === OUT ? "" : "/");
  const url = rota.replace(/\/+/g, "/");
  const html = readFileSync(arq, "utf8");
  const privada = PRIVADAS.includes(url);
  const titulo = html.match(/<title>(.*?)<\/title>/s)?.[1] ?? "";
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const canon = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);

  if (privada) {
    if (!noindex) erros.push(`${url}: página privada/modelo sem noindex`);
  } else {
    if (noindex) erros.push(`${url}: página pública com noindex`);
    if (!canon) erros.push(`${url}: sem canonical`);
    else if (canon !== DOMINIO + url) erros.push(`${url}: canonical "${canon}" difere de "${DOMINIO + url}"`);
    if (!desc) erros.push(`${url}: sem meta description`);
    else if (desc.length > 170) avisos.push(`${url}: description com ${desc.length} caracteres`);
    if (!titulo) erros.push(`${url}: sem <title>`);
    titulos.set(titulo, [...(titulos.get(titulo) ?? []), url]);
  }

  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    try {
      const j = JSON.parse(m[1]);
      const tipos = JSON.stringify(j).match(/"@type":"([A-Za-z]+)"/g) ?? [];
      if (tipos.includes('"@type":"ConvenienceStore"')) lojaLocal = true;
      if (j["@type"] === "Product") {
        produtos++;
        if (j.offers?.price && j.offers.priceCurrency === "BRL") produtosComOferta++;
        if (j.brand?.name === "Conveniência Doce Mix") erros.push(`${url}: marca do produto = nome da loja`);
      }
    } catch {
      erros.push(`${url}: JSON-LD inválido`);
    }
  }
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) imagensSemAlt++;
  for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    const h = m[1];
    if (h === "/" || h.endsWith("/") || /\.[a-z0-9]+$/i.test(h) || h.startsWith("/_next") || h.startsWith("/api/")) continue;
    if (existe(h)) linksSemBarra.add(h);
  }
}

for (const [t, urls] of titulos) if (urls.length > 1) erros.push(`título repetido "${t}" em ${urls.length} páginas: ${urls.slice(0, 3).join(", ")}`);
if (!lojaLocal) erros.push("nenhuma página com JSON-LD ConvenienceStore");
if (linksSemBarra.size) erros.push(`links internos sem barra final (redirecionam): ${[...linksSemBarra].slice(0, 8).join(", ")}`);
if (imagensSemAlt) erros.push(`${imagensSemAlt} imagens sem atributo alt`);

console.log(`Páginas verificadas: ${paginas.length}`);
console.log(`Produtos com JSON-LD Product: ${produtos} (com oferta em BRL: ${produtosComOferta})`);
console.log(`Títulos únicos: ${titulos.size}`);
console.log(`Avisos: ${avisos.length}${avisos.length ? "\n  " + avisos.slice(0, 10).join("\n  ") : ""}`);
console.log(`Erros: ${erros.length}${erros.length ? "\n  " + erros.slice(0, 40).join("\n  ") : ""}`);
process.exit(erros.length ? 1 : 0);
