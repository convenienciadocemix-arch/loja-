#!/usr/bin/env node
/**
 * Exporta a marca e os banners atuais da loja no mesmo formato do cliente.json,
 * com as imagens enviadas pelo painel copiadas para uma pasta ao lado.
 *
 *   npm run exportar                      -> marca-exportada.json + marca-exportada-imagens/
 *   npm run exportar -- doceria.json      -> doceria.json + doceria-imagens/
 *
 * O arquivo gerado pode ser aplicado em outra loja com: npm run marca -- doceria.json
 */
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { RAIZ, lateralPadrao, lerJson, lerLojaJson, mesclar, pastaDados, posicionais, secoesPadrao } from "./_comum.mjs";

const args = process.argv.slice(2);
const saida = path.resolve(process.cwd(), posicionais(args)[0] || "marca-exportada.json");
const pastaImagens = saida.replace(/\.json$/i, "") + "-imagens";
const dados = pastaDados(args);
const config = lerLojaJson(dados).config ?? {};

const marca = mesclar(lerJson(path.join(RAIZ, "src", "modelo", "marca-padrao.json")), config.marca ?? {});
const secoes = config.aparencia?.secoes ?? secoesPadrao();
const lateral = config.aparencia?.lateralProdutos ?? lateralPadrao();
const copiadas = new Set();

/** Imagem enviada pelo painel (/api/arquivo/x) vira arquivo na pasta exportada; as demais ficam como estão. */
function imagem(url) {
  const nome = typeof url === "string" && url.match(/^\/api\/arquivo\/([^/?#]+)$/)?.[1];
  if (!nome) return url ?? "";
  const origem = path.join(dados, "arquivos", path.basename(nome));
  if (!existsSync(origem)) return url;
  mkdirSync(pastaImagens, { recursive: true });
  copyFileSync(origem, path.join(pastaImagens, path.basename(nome)));
  copiadas.add(nome);
  return `./${path.basename(pastaImagens)}/${path.basename(nome)}`;
}
const banner = ({ id: _id, ...b }) => ({ ...b, imagem: imagem(b.imagem) });
const secao = (tipo) => secoes.find((s) => s.tipo === tipo);

const m = structuredClone(marca);
if (m.logo) m.logo.imagem = imagem(m.logo.imagem);
for (const campo of ["logoRodape", "favicon", "previa"]) m[campo] = imagem(m[campo]);

const vitrine = {};
if (secao("aviso")) vitrine.aviso = secao("aviso").ativo ? secao("aviso").texto : "";
if (secao("hero")) {
  vitrine.slides = secao("hero").slides.map(banner);
  vitrine.miniBanners = (secao("hero").laterais ?? []).map(banner);
}
if (secao("banners")) vitrine.promocoes = secao("banners").banners.map(banner);
if (secao("abas")) vitrine.bannerAbas = secao("abas").banner ? banner(secao("abas").banner) : null;
if (secao("catalogo")) vitrine.bannerDestaques = secao("catalogo").banner ? banner(secao("catalogo").banner) : null;
if (secao("faixa")) {
  const { id: _i, tipo: _t, ativo: _a, ...faixa } = secao("faixa");
  vitrine.faixa = { ...faixa, imagem: imagem(faixa.imagem) };
}
if (secao("beneficios")) vitrine.beneficios = secao("beneficios").itens.map(({ id: _id, ...b }) => b);
vitrine.lateralProdutos = lateral.map(banner);

writeFileSync(saida, JSON.stringify({ marca: m, vitrine }, null, 2) + "\n");
console.log(`\n✔ Marca exportada para ${saida}`);
if (copiadas.size) console.log(`  ${copiadas.size} imagem(ns) copiada(s) para ${pastaImagens}`);
console.log(`\n  Para aplicar em outra loja: npm run marca -- "${saida}"\n`);
