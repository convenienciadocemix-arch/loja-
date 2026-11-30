import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { pastaDados } from "@/lib/dados";
import { PRODUTOS as INICIAIS } from "@/lib/catalogo-inicial";
import { cotarFrenet } from "@/lib/frenet";
import { MARCA_PADRAO, type Marca } from "@/lib/marca";
import VITRINE_PADRAO from "@/modelo/vitrine-padrao.json";
import {
  type BannerPromo,
  calcular,
  type Calculo,
  type ConfigLoja,
  cpfValido,
  type DadosLoja,
  DESCONTO_COMPRA_MINIMO,
  DESCONTO_COMPRA_PCT,
  DESCONTO_PIX_PADRAO,
  type LinhaCarrinho,
  type Pedido,
  type Produto,
  type Secao,
  slugify,
  soDigitos,
  STATUS_PEDIDO,
  type StatusPedido,
  ufDoCep,
} from "@/lib/loja-tipos";

/**
 * Dados da loja (produtos, pedidos, cupons e configurações), guardados em disco na mesma pasta
 * (pasta loja-dados ou DADOS_DIR), fora da pasta do site: sobrevivem às novas publicações.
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
  const nomes = [...new Set(INICIAIS.map((p) => p.categoria))];
  const categorias = nomes.map((nome, i) => ({ id: slugify(nome), nome, slug: slugify(nome), descricao: "", ordem: i }));
  // Código fixo por produto (do endereço), para o carrinho reconhecer os produtos antes da primeira gravação
  const produtos: Produto[] = INICIAIS.map((p, i) => ({
    id: createHash("sha256").update(p.slug).digest("hex").slice(0, 12),
    slug: p.slug,
    nome: p.nome,
    descricao: p.descricao,
    descricaoCurta: "",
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

function dadosIniciais(): DadosLoja {
  return { ...catalogoExemplo(), tags: [], pedidos: [], cupons: [], config: configPadrao() };
}

/* ---------- leitura e gravação ---------- */

const arquivo = () => path.join(pastaDados(), "loja.json");

/** Junta a configuração guardada com a padrão (campos novos ganham o valor padrão). */
function mesclar<T>(padrao: T, salvo: unknown): T {
  if (Array.isArray(padrao) || typeof padrao !== "object" || padrao === null) return (salvo ?? padrao) as T;
  const s = (salvo ?? {}) as Record<string, unknown>;
  const r: Record<string, unknown> = { ...(padrao as Record<string, unknown>) };
  for (const k of Object.keys(s)) r[k] = k in r ? mesclar(r[k], s[k]) : s[k];
  return r as T;
}

/** Ajustes de dados que rodam uma vez só em lojas já existentes (cada um com um nome único em d.migracoes). */
function migrar(d: DadosLoja): DadosLoja {
  const feitas = new Set(d.migracoes ?? []);
  d.migracoes = [...feitas];
  return d;
}

export async function lerLoja(): Promise<DadosLoja> {
  try {
    const d = JSON.parse(await readFile(arquivo(), "utf-8")) as Partial<DadosLoja>;
    // loja.json criado só com a configuração (pelo comando npm run marca): mantém o catálogo de exemplo
    const exemplo = d.produtos === undefined ? catalogoExemplo() : null;
    return migrar({ produtos: d.produtos ?? exemplo!.produtos, categorias: d.categorias ?? exemplo?.categorias ?? [], tags: d.tags ?? [], pedidos: d.pedidos ?? [], cupons: d.cupons ?? [], config: mesclar(configPadrao(), d.config), inscritos: d.inscritos ?? [], migracoes: d.migracoes });
  } catch {
    return migrar(dadosIniciais());
  }
}

let fila: Promise<unknown> = Promise.resolve();
export function salvarLoja<R>(mudar: (d: DadosLoja) => R | Promise<R>): Promise<{ d: DadosLoja; r: R }> {
  const tarefa = fila.then(async () => {
    const d = await lerLoja();
    const r = await mudar(d);
    const tmp = `${arquivo()}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(d));
    await rename(tmp, arquivo());
    return { d, r };
  });
  fila = tarefa.catch(() => {});
  return tarefa;
}

export const novoIdLoja = () => randomBytes(6).toString("hex");

/** Marca da loja (nome, logos, contatos, redes e rodapé), lida uma vez por requisição. */
export const lerMarca = cache(async (): Promise<Marca> => (await lerLoja()).config.marca);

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
        pg.linkCartao.ativo && pg.linkCartao.link && { id: "cartao", titulo: pg.linkCartao.titulo, instrucoes: pg.linkCartao.instrucoes },
        pg.naEntrega.ativo && { id: "entrega", titulo: pg.naEntrega.titulo, instrucoes: pg.naEntrega.instrucoes, soRetirada: pg.naEntrega.soRetirada },
      ].filter(Boolean) as { id: string; titulo: string; instrucoes: string; desconto?: number; soRetirada?: boolean }[],
    },
  };
}
export type Vitrine = ReturnType<typeof vitrine>;

/* ---------- pedidos ---------- */

export type NovoPedido = {
  linhas: LinhaCarrinho[];
  cupom?: string;
  freteId?: string;
  pagamento: string;
  cliente: { nome: string; email: string; telefone: string; cpf?: string };
  entrega: Pedido["entrega"];
  observacao?: string;
};

/** Calcula o pedido completo no servidor, incluindo cotação em tempo real pela Frenet e Correios (PAC e SEDEX). */
export async function calcularComFrete(
  d: Pick<DadosLoja, "produtos" | "cupons" | "config" | "pedidos">,
  linhas: LinhaCarrinho[],
  opc: { cupom?: string; cep?: string; freteId?: string; email?: string; pagamento?: string },
): Promise<Calculo> {
  const base = calcular(d, linhas, { ...opc, cep: undefined });
  const cepDigitos = opc.cep ? soDigitos(opc.cep) : "";
  if (cepDigitos.length !== 8 || d.config.frete.frenet?.ativo === false) {
    return calcular(d, linhas, opc);
  }
  const uf = ufDoCep(cepDigitos);
  if (!uf || (d.config.geral.vendaPara === "estados" && !d.config.geral.estadosVenda.includes(uf))) {
    return calcular(d, linhas, opc);
  }
  const fr = await cotarFrenet(d, base.itens, cepDigitos);
  return calcular(d, linhas, opc, { opcoesFrete: fr.opcoes, erroFrete: fr.erro });
}

/** Cria o pedido com os preços do servidor, baixa o estoque e conta o uso do cupom. */
export async function criarPedido(n: NovoPedido) {
  return salvarLoja(async (d) => {
    const cfg = d.config;
    if (!cfg.geral.lojaAberta) throw new Error("A loja está fechada no momento.");
    if ((cfg.contas.exigirCpf || n.cliente.cpf?.trim()) && !cpfValido(n.cliente.cpf)) {
      throw new Error("CPF inválido. Informe um CPF verdadeiro com 11 dígitos.");
    }
    const pg = vitrine(d).config.pagamentos.find((p) => p.id === n.pagamento);
    if (!pg) throw new Error("Escolha uma forma de pagamento.");
    const c = await calcularComFrete(d, n.linhas, { cupom: n.cupom, cep: n.entrega?.cep, freteId: n.freteId, email: n.cliente.email, pagamento: n.pagamento });
    const itens = c.itens.filter((i) => i.qtd > 0 && i.erro !== "Esgotado");
    if (!itens.length) throw new Error("O carrinho está vazio ou os produtos esgotaram.");
    if (n.cupom && c.erroCupom) throw new Error(c.erroCupom);
    if (cfg.frete.exigirEndereco && !n.entrega) throw new Error("Informe o endereço de entrega.");
    if (n.entrega && c.erro) throw new Error(c.erro);
    if (pg.soRetirada && c.frete && !/retirad/i.test(c.frete.nome) && c.frete.valor > 0) throw new Error("Pagar na retirada vale só para retirada na loja.");

    const agora = new Date().toISOString();
    const numero = Math.max(cfg.avancado.proximoNumero, ...d.pedidos.map((p) => p.numero + 1));
    cfg.avancado.proximoNumero = numero + 1;
    const pedido: Pedido = {
      id: novoIdLoja(),
      numero,
      chave: randomBytes(9).toString("base64url"),
      criado: agora,
      alterado: agora,
      status: n.pagamento === "whatsapp" || n.pagamento === "entrega" ? "aguardando" : "pendente",
      cliente: { nome: n.cliente.nome.trim(), email: n.cliente.email.trim().toLowerCase(), telefone: n.cliente.telefone.trim(), cpf: n.cliente.cpf?.trim() || undefined },
      entrega: n.entrega,
      itens: itens.map(({ erro: _e, ...i }) => i),
      subtotal: c.subtotal,
      desconto: c.desconto,
      cupons: c.cuponsAplicados,
      frete: c.frete,
      total: c.total,
      temSobConsulta: c.temSobConsulta,
      pagamento: { metodo: pg.id, nome: pg.titulo },
      observacao: n.observacao?.trim() || undefined,
      notas: [{ id: novoIdLoja(), texto: "Pedido feito na loja virtual.", em: agora, paraCliente: false, autor: "sistema" }],
      estoqueBaixado: false,
    };
    baixarEstoque(d, pedido, -1);
    for (const codigo of c.cuponsAplicados) {
      const cp = d.cupons.find((x) => x.codigo === codigo);
      if (cp) {
        cp.usos++;
        cp.usadoPor.push(pedido.cliente.email);
      }
    }
    d.pedidos.unshift(pedido);
    return pedido;
  });
}

/** Baixa (sinal -1) ou devolve (+1) o estoque e as vendas do pedido. */
export function baixarEstoque(d: DadosLoja, p: Pedido, sinal: 1 | -1) {
  if (sinal === -1 && p.estoqueBaixado) return;
  if (sinal === 1 && !p.estoqueBaixado) return;
  for (const i of p.itens) {
    const prod = d.produtos.find((x) => x.id === i.produtoId);
    if (!prod) continue;
    prod.vendas = Math.max(0, (prod.vendas ?? 0) - sinal * i.qtd);
    const v = i.variacaoId ? prod.variacoes.find((x) => x.id === i.variacaoId) : undefined;
    if (v && v.estoque !== undefined && v.estoque !== null) v.estoque += sinal * i.qtd;
    else if (prod.gerenciarEstoque) {
      prod.estoque = (prod.estoque ?? 0) + sinal * i.qtd;
      prod.situacao = prod.estoque > d.config.produtos.estoqueEsgotado ? "em-estoque" : prod.permitirEncomenda ? "encomenda" : "esgotado";
    }
  }
  p.estoqueBaixado = sinal === -1;
}

/** Status que devolvem o estoque ao entrar neles. */
export const DEVOLVE_ESTOQUE: StatusPedido[] = ["cancelado", "reembolsado", "falhou"];

export function mudarStatus(d: DadosLoja, p: Pedido, status: StatusPedido) {
  if (p.status === status) return;
  const antes = p.status;
  p.status = status;
  p.alterado = new Date().toISOString();
  if (DEVOLVE_ESTOQUE.includes(status)) baixarEstoque(d, p, 1);
  else baixarEstoque(d, p, -1);
  if ((status === "processando" || status === "concluido") && !p.pagamento.pagoEm) p.pagamento.pagoEm = p.alterado;
  p.notas.unshift({ id: novoIdLoja(), texto: `Status: ${STATUS_PEDIDO[antes].nome} → ${STATUS_PEDIDO[status].nome}.`, em: p.alterado, paraCliente: false, autor: "sistema" });
}
