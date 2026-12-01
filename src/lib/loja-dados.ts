import { createHash } from "node:crypto";
import { CATEGORIAS, PRODUTOS as INICIAIS, SEO_CATEGORIAS } from "@/lib/catalogo-inicial";
import { MARCA_PADRAO, type Marca } from "@/lib/marca";
import VITRINE_PADRAO from "@/modelo/vitrine-padrao.json";
import { financeiroPadrao } from "@/lib/financeiro";
import { fiscalPadrao } from "@/lib/fiscal-mei";
import { gatewaysPadrao, gatewayPronto, idGatewayPublico } from "@/lib/gateways-pagamento";
import {
  type BannerPromo,
  type ConfigLoja,
  type DadosLoja,
  DESCONTO_COMPRA_MINIMO,
  DESCONTO_COMPRA_PCT,
  DESCONTO_PIX_PADRAO,
  type Produto,
  type Secao,
  slugify,
} from "@/lib/loja-tipos";

/**
 * Dados padrão da loja (configuração, vitrine e catálogo inicial), usados na geração estática das páginas.
 * Os dados de verdade (produtos, pedidos, clientes) ficam no servidor PHP (public/api), que parte deste
 * mesmo padrão: o build grava /loja-inicial.json (src/app/loja-inicial.json/route.ts) e o PHP o lê.
 */

/* ---------- configuração padrão ---------- */

const MODELO = (assunto: string, texto: string, ativo = true) => ({ ativo, assunto, texto });

/** Chave Pix: a do painel ou, se vazia, a variável PIX_CHAVE do servidor. */
export function pixChaveAtiva(cfg: ConfigLoja): string {
  return cfg.pagamentos.pix.chave.trim() || process.env.PIX_CHAVE?.trim() || "";
}

export function configPadrao(): ConfigLoja {
  return {
    geral: {
      nome: MARCA_PADRAO.nome,
      endereco: "Av. Jorge Amado, 475 - Jardim São João",
      cidade: "Francisco Morato",
      uf: "SP",
      cep: "07934-360",
      email: "",
      whatsapp: "(11) 94778-0740",
      moeda: "BRL",
      lojaAberta: true,
      avisoLoja: "",
      vendaPara: "estados",
      estadosVenda: ["SP"],
    },
    produtos: {
      unidadePeso: "kg",
      unidadeMedida: "cm",
      estoqueBaixo: 2,
      estoqueEsgotado: 0,
      ocultarEsgotados: false,
      mostrarEstoque: "pouco",
      paginaLojaOrdem: "destaque",
      reservarMinutos: 60,
    },
    impostos: { precosComImposto: true, mostrarAviso: "" },
    frete: {
      calcularNoCarrinho: true,
      exigirEndereco: true,
      enviarParaOutroEndereco: false,
      frenet: {
        ativo: false,
        token: "",
        cepOrigem: "07934-360",
        incluirCorreios: true,
        pesoPadraoKg: 0.3,
        alturaPadraoCm: 6,
        larguraPadraoCm: 16,
        comprimentoPadraoCm: 20,
      },
      zonas: [
        {
          id: "local",
          nome: "Francisco Morato e região",
          regioes: ["07900-07999"],
          metodos: [
            { id: "retirada-loja", tipo: "retirada", nome: "Retirar na loja (Av. Jorge Amado, 475)", valor: 0, prazo: "Pronto em até 30 minutos", ativo: true },
            { id: "entrega-local", tipo: "fixo", nome: "Entrega em Francisco Morato", valor: 700, minimo: 6000, prazo: "No mesmo dia · grátis acima de R$ 60", ativo: true },
          ],
        },
        { id: "brasil", nome: "Outras regiões", regioes: [], metodos: [] },
      ],
    },
    pagamentos: {
      pix: { ativo: true, titulo: "Pix", chave: "", recebedor: "", cidade: "", instrucoes: "Pague com o QR Code ou o Pix copia e cola. A equipe confere e confirma o pedido.", descontoPercentual: DESCONTO_PIX_PADRAO },
      whatsapp: { ativo: true, titulo: "Combinar pelo WhatsApp", instrucoes: "A equipe da loja fala com você pelo WhatsApp para combinar o pagamento (Pix ou cartão)." },
      transferencia: { ativo: false, titulo: "Transferência bancária", dados: "", instrucoes: "Faça a transferência e envie o comprovante pelo WhatsApp com o número do pedido." },
      linkCartao: { ativo: false, titulo: "Cartão de crédito (link de pagamento)", link: "", instrucoes: "Você será levado ao link seguro de pagamento com cartão." },
      naEntrega: { ativo: false, titulo: "Pagar na retirada", instrucoes: "Pague em dinheiro, Pix ou cartão ao retirar na loja.", soRetirada: true },
      gateways: gatewaysPadrao(),
    },
    contas: {
      compraSemConta: true,
      exigirCpf: false,
      exigirTelefone: true,
      textoPrivacidade: "Seus dados são usados só para processar o pedido e falar com você sobre ele.",
      linkTermos: "",
      guardarPedidosDias: 0,
    },
    emails: {
      remetenteNome: MARCA_PADRAO.nome,
      remetenteEmail: "",
      avisarNovoPedido: "",
      rodape: "",
      modelos: {
        pendente: MODELO("Recebemos seu pedido {pedido}", "Olá, {nome}! Recebemos o seu pedido {pedido} de {total} na {loja}. Assim que o pagamento for confirmado, avisamos você."),
        aguardando: MODELO("Pedido {pedido}: pagamento em conferência", "Olá, {nome}! Recebemos o aviso de pagamento do pedido {pedido}. Estamos conferindo."),
        processando: MODELO("Pedido {pedido} confirmado", "Olá, {nome}! O pagamento do pedido {pedido} foi confirmado e já estamos separando tudo com carinho."),
        enviado: MODELO("Pedido {pedido} enviado", "Olá, {nome}! Seu pedido {pedido} saiu para entrega. Código de rastreio: {rastreio}."),
        concluido: MODELO("Pedido {pedido} concluído", "Olá, {nome}! Seu pedido {pedido} foi concluído. Obrigado pela preferência!"),
        cancelado: MODELO("Pedido {pedido} cancelado", "Olá, {nome}. O pedido {pedido} foi cancelado. Qualquer dúvida, fale com a gente."),
        reembolsado: MODELO("Pedido {pedido} reembolsado", "Olá, {nome}. O valor do pedido {pedido} foi devolvido."),
        falhou: MODELO("Pedido {pedido}: pagamento não concluído", "Olá, {nome}. O pagamento do pedido {pedido} não foi concluído. Podemos ajudar?", false),
      },
    },
    aparencia: { secoes: secoesPadrao(), lateralProdutos: structuredClone(VITRINE_PADRAO.lateralProdutos) as BannerPromo[] },
    marca: structuredClone(MARCA_PADRAO),
    avancado: {
      paginaCarrinho: "/",
      paginaFinalizar: "/",
      textoFinalizar: "Obrigado pela sua compra!",
      proximoNumero: 1001,
      prefixoPedido: "",
    },
  };
}

/** Vitrine inicial da loja (src/modelo/vitrine-padrao.json): todas as seções já preenchidas, editáveis em Aparência da loja. */
export function secoesPadrao(): Secao[] {
  const daqui7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  return (structuredClone(VITRINE_PADRAO.secoes) as Secao[]).map((s) => (s.tipo === "oferta" && !s.termina ? { ...s, termina: daqui7 } : s));
}

/** Categorias e produtos de exemplo (src/lib/catalogo-inicial.ts), só enquanto a loja não tem catálogo salvo. */
function catalogoExemplo(): Pick<DadosLoja, "produtos" | "categorias"> {
  const agora = new Date().toISOString();
  const usadas = new Set(INICIAIS.map((p) => p.categoria));
  const nomes = [...CATEGORIAS.filter((c) => usadas.has(c)), ...[...usadas].filter((c) => !CATEGORIAS.includes(c))];
  const categorias = nomes.map((nome, i) => ({ id: slugify(nome), nome, slug: slugify(nome), descricao: SEO_CATEGORIAS[nome]?.texto ?? "", ordem: i }));
  // Código fixo por produto (do endereço), para o carrinho reconhecer os produtos antes da primeira gravação
  const produtos: Produto[] = INICIAIS.map((p, i) => ({
    id: createHash("sha256").update(p.slug).digest("hex").slice(0, 12),
    slug: p.slug,
    nome: p.nome,
    descricao: p.descricao,
    descricaoCurta: "",
    ...(p.marca ? { marca: p.marca } : {}),
    status: "publicado",
    tipo: "simples",
    preco: p.preco,
    precoPromo: p.precoPromo ?? null,
    gerenciarEstoque: false,
    estoque: null,
    situacao: "em-estoque",
    categorias: [slugify(p.categoria)],
    tags: [],
    imagens: [p.imagem],
    destaque: !!p.destaque,
    peso: null,
    medidas: {},
    atributos: [],
    variacoes: [],
    ordem: i,
    vendas: 0,
    criado: agora,
    alterado: agora,
  }));
  return { produtos, categorias };
}

export function dadosIniciais(): DadosLoja {
  return { ...catalogoExemplo(), tags: [], pedidos: [], cupons: [], financeiro: financeiroPadrao(), fiscal: fiscalPadrao(), config: configPadrao() };
}

/* ---------- leitura (geração estática) ---------- */

/** Na geração estática as páginas saem com os dados padrão; no navegador elas buscam os dados ao vivo em /api/loja. */
export async function lerLoja(): Promise<DadosLoja> {
  return dadosIniciais();
}

export async function lerMarca(): Promise<Marca> {
  return (await lerLoja()).config.marca;
}

/** "70 g", "41,5 g", "2 litros": número e unidade nunca separados em linhas diferentes (espaço sem quebra). */
const PESO = /(\d)\s+(kg|g|mg|ml|mL|l|L|litros?|un|unid)(?![\p{L}\d])/gu;
const NBSP = String.fromCharCode(160);
/** Também "R$ 3,50": o símbolo nunca fica numa linha e o valor na outra. */
export const pesoSemQuebra = (texto: string) =>
  texto.replace(PESO, (_t, n: string, u: string) => n + NBSP + u).replace(/R\$\s+(\d)/g, (_t, n: string) => "R$" + NBSP + n);

export const vitrinePublica = async () => JSON.parse(pesoSemQuebra(JSON.stringify(vitrine(await lerLoja())))) as ReturnType<typeof vitrine>;

/* ---------- o que a loja pública pode ver ---------- */

export function vitrine(d: DadosLoja) {
  const cfg = d.config;
  const produtos = d.produtos
    .filter((p) => p.status === "publicado")
    .filter((p) => !(cfg.produtos.ocultarEsgotados && p.situacao === "esgotado"))
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      nome: p.nome,
      descricao: p.descricao,
      descricaoCurta: p.descricaoCurta,
      tipo: p.tipo,
      preco: p.preco,
      precoPromo: p.precoPromo,
      promoDe: p.promoDe,
      promoAte: p.promoAte,
      gerenciarEstoque: p.gerenciarEstoque,
      estoque: cfg.produtos.mostrarEstoque === "nunca" ? undefined : p.estoque,
      situacao: p.situacao,
      permitirEncomenda: p.permitirEncomenda,
      limitePorPedido: p.limitePorPedido,
      vendidoIndividualmente: p.vendidoIndividualmente,
      categorias: p.categorias,
      tags: p.tags,
      imagens: p.imagens,
      destaque: p.destaque,
      atributos: p.atributos.filter((a) => a.usarEmVariacoes),
      variacoes: p.variacoes.filter((v) => v.ativa),
      linkExterno: p.linkExterno,
      textoBotao: p.textoBotao,
      ordem: p.ordem,
      vendas: p.vendas,
      criado: p.criado,
      peso: p.peso,
      marca: p.marca,
    }));
  const pg = cfg.pagamentos;
  const minimosGratis = cfg.frete.zonas
    .flatMap((z) => z.metodos)
    .filter((m) => m.ativo && (m.tipo === "gratis" || m.tipo === "fixo") && m.minimo && m.minimo > 0)
    .map((m) => m.minimo!);
  const freteGratisMinimo = minimosGratis.length ? Math.min(...minimosGratis) : null;
  return {
    produtos,
    categorias: d.categorias,
    config: {
      nome: cfg.geral.nome,
      lojaAberta: cfg.geral.lojaAberta,
      avisoLoja: cfg.geral.avisoLoja,
      whatsapp: cfg.geral.whatsapp,
      estoqueBaixo: cfg.produtos.estoqueBaixo,
      mostrarEstoque: cfg.produtos.mostrarEstoque,
      ordem: cfg.produtos.paginaLojaOrdem,
      avisoImposto: cfg.impostos.mostrarAviso,
      exigirCpf: cfg.contas.exigirCpf,
      exigirTelefone: cfg.contas.exigirTelefone,
      exigirEndereco: cfg.frete.exigirEndereco,
      freteGratisMinimo,
      descontoCompraMinimo: DESCONTO_COMPRA_MINIMO,
      descontoCompraPct: DESCONTO_COMPRA_PCT,
      pixDesconto: pg.pix.descontoPercentual > 0 ? pg.pix.descontoPercentual : DESCONTO_PIX_PADRAO,
      textoPrivacidade: cfg.contas.textoPrivacidade,
      linkTermos: cfg.contas.linkTermos,
      textoFinalizar: cfg.avancado.textoFinalizar,
      secoes: cfg.aparencia.secoes.filter((x) => x.ativo),
      lateralProdutos: cfg.aparencia.lateralProdutos ?? [],
      pagamentos: [
        pg.pix.ativo && pixChaveAtiva(cfg) && { id: "pix", titulo: pg.pix.titulo, instrucoes: pg.pix.instrucoes, desconto: pg.pix.descontoPercentual > 0 ? pg.pix.descontoPercentual : DESCONTO_PIX_PADRAO },
        pg.whatsapp.ativo && { id: "whatsapp", titulo: pg.whatsapp.titulo, instrucoes: pg.whatsapp.instrucoes },
        pg.transferencia.ativo && { id: "transferencia", titulo: pg.transferencia.titulo, instrucoes: pg.transferencia.instrucoes },
        pg.linkCartao.ativo && pg.linkCartao.link && { id: "cartao", titulo: pg.linkCartao.titulo, instrucoes: pg.linkCartao.instrucoes, credito: true, debito: true },
        ...Object.entries(pg.gateways ?? {})
          .filter(([, g]) => gatewayPronto(g))
          .map(([id, g]) => ({
            id: idGatewayPublico(id as import("@/lib/gateways-pagamento").GatewayId),
            titulo: g.titulo,
            instrucoes: g.instrucoes,
            credito: g.credito,
            debito: g.debito,
            gateway: true as const,
          })),
        pg.naEntrega.ativo && { id: "entrega", titulo: pg.naEntrega.titulo, instrucoes: pg.naEntrega.instrucoes, soRetirada: pg.naEntrega.soRetirada },
      ].filter(Boolean) as {
        id: string;
        titulo: string;
        instrucoes: string;
        desconto?: number;
        soRetirada?: boolean;
        credito?: boolean;
        debito?: boolean;
        gateway?: boolean;
      }[],
    },
  };
}
export type Vitrine = ReturnType<typeof vitrine>;
