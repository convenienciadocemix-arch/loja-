#!/usr/bin/env node
/**
 * Aplica a marca de um cliente (nome, logos, favicon, prévia, contatos, redes, rodapé e banners) na loja.
 *
 *   npm run marca -- cliente.json
 *   npm run marca -- cliente.json --dados "D:\clientes\doceria-dados"
 *
 * Campos ausentes no arquivo ficam como estão. Imagens podem ser caminhos de arquivo (são copiados
 * para a pasta de dados da loja) ou endereços (/api/arquivo/..., https://...). O site não precisa reiniciar.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { lateralPadrao, lerJson, lerLojaJson, mesclar, novoId, pastaDados, posicionais, prepararImagem, sair, salvarLojaJson, secoesPadrao } from "./_comum.mjs";

const args = process.argv.slice(2);
const entrada = posicionais(args)[0] || "cliente.json";
const arquivoCliente = path.resolve(process.cwd(), entrada);
if (!existsSync(arquivoCliente)) sair(`Arquivo não encontrado: ${arquivoCliente}\nCopie cliente.exemplo.json para cliente.json e preencha.`);

let cliente;
try {
  cliente = lerJson(arquivoCliente);
} catch (e) {
  sair(`${entrada} não é um JSON válido: ${e.message}`);
}
const baseDir = path.dirname(arquivoCliente);
const dados = pastaDados(args);
const img = (v) => prepararImagem(v, baseDir, dados);
const mudancas = [];

const loja = lerLojaJson(dados);
const config = loja.config ?? {};

/* ---------- marca ---------- */
if (cliente.marca) {
  const m = structuredClone(cliente.marca);
  // Imagem da marca vazia no arquivo = manter a atual (para tirar uma imagem, use o painel)
  if (m.logo && "imagem" in m.logo) {
    if (m.logo.imagem) m.logo.imagem = img(m.logo.imagem);
    else delete m.logo.imagem;
  }
  for (const campo of ["logoRodape", "favicon", "previa"]) {
    if (m[campo]) m[campo] = img(m[campo]);
    else delete m[campo];
  }
  config.marca = mesclar(config.marca ?? {}, m);
  if (m.nome) {
    config.geral = { ...(config.geral ?? {}), nome: m.nome };
    config.emails = { ...(config.emails ?? {}), remetenteNome: m.nome };
  }
  mudancas.push(`marca: ${Object.keys(m).join(", ")}`);
}

/* ---------- banners e seções da página inicial ---------- */
const banner = (b, i, prefixo) => ({
  id: b.id || `${prefixo}${i + 1}-${novoId().slice(0, 4)}`,
  selo: b.selo ?? "",
  titulo: b.titulo ?? "",
  ...(prefixo === "s" ? { texto: b.texto ?? "" } : {}),
  botao: b.botao ?? "",
  link: b.link ?? "",
  imagem: img(b.imagem),
  cor: b.cor || "nevoa",
});
const lista = (v, prefixo) => (Array.isArray(v) ? v.map((b, i) => banner(b, i, prefixo)) : undefined);

const v = cliente.vitrine;
if (v) {
  config.aparencia = config.aparencia ?? {};
  const secoes = config.aparencia.secoes ?? secoesPadrao();
  const secao = (tipo) => secoes.find((s) => s.tipo === tipo);
  const aplicar = (tipo, campos, nome) => {
    const s = secao(tipo);
    if (!s) return console.warn(`  ! seção "${tipo}" não existe nesta loja (adicione em Aparência da loja): ${nome} ignorado`);
    Object.assign(s, campos);
    mudancas.push(nome);
  };

  if (typeof v.aviso === "string") aplicar("aviso", { texto: v.aviso, ativo: Boolean(v.aviso) }, "faixa de aviso");
  if (v.slides) aplicar("hero", { slides: lista(v.slides, "s") }, `banner principal (${v.slides.length} slides)`);
  if (v.miniBanners) aplicar("hero", { laterais: lista(v.miniBanners, "l") }, `mini banners do topo (${v.miniBanners.length})`);
  if (v.promocoes) aplicar("banners", { banners: lista(v.promocoes, "b") }, `banners de promoção (${v.promocoes.length})`);
  if (v.bannerAbas !== undefined) aplicar("abas", { banner: v.bannerAbas ? banner(v.bannerAbas, 0, "ba") : null }, "banner de “Escolhidos para você”");
  if (v.bannerDestaques !== undefined) aplicar("catalogo", { banner: v.bannerDestaques ? banner(v.bannerDestaques, 0, "bc") : null }, "banner dos Destaques");
  if (v.faixa) aplicar("faixa", { ...v.faixa, ...("imagem" in v.faixa ? { imagem: img(v.faixa.imagem) } : {}) }, "faixa larga");
  if (Array.isArray(v.beneficios)) {
    aplicar("beneficios", { itens: v.beneficios.map((b, i) => ({ id: b.id || `e${i + 1}`, icone: b.icone || "estrela", titulo: b.titulo ?? "", texto: b.texto ?? "" })) }, "benefícios");
  }
  config.aparencia.secoes = secoes;

  if (v.lateralProdutos) {
    config.aparencia.lateralProdutos = lista(v.lateralProdutos, "lp");
    mudancas.push(`mini banners da página Produtos (${v.lateralProdutos.length})`);
  } else if (!config.aparencia.lateralProdutos) {
    config.aparencia.lateralProdutos = lateralPadrao();
  }
}

/* ---------- qualquer outra configuração (pagamentos, frete, e-mails...) ---------- */
if (cliente.config) {
  Object.assign(config, mesclar(config, cliente.config));
  mudancas.push(`configurações: ${Object.keys(cliente.config).join(", ")}`);
}

if (!mudancas.length) sair(`${entrada} não tem "marca", "vitrine" nem "config". Veja cliente.exemplo.json.`);

loja.config = config;
salvarLojaJson(dados, loja);

console.log(`\n✔ Marca aplicada em ${path.join(dados, "loja.json")}`);
for (const m of mudancas) console.log(`  • ${m}`);
console.log("\n  Abra a loja (ou recarregue a página) para ver. Tudo também pode ser ajustado no painel /admin.\n");
