/**
 * Loja virtual: tipos e contas usados no painel (/admin), na loja (/) e no servidor.
 * Valores em centavos. Inspirado no que um painel de loja virtual completo oferece
 * (produtos, pedidos, clientes, cupons, relatórios, frete, pagamentos e configurações).
 */
import type { Marca } from "./marca";

export type StatusProduto = "publicado" | "rascunho" | "privado";
export type SituacaoEstoque = "em-estoque" | "esgotado" | "encomenda";

export type Atributo = { nome: string; opcoes: string[]; usarEmVariacoes: boolean };

export type Variacao = {
  id: string;
  /** Ex.: { Tamanho: "M", Cor: "Azul" } */
  atributos: Record<string, string>;
  preco: number | null;
  precoPromo?: number | null;
  sku?: string;
  estoque?: number | null;
  ativa: boolean;
};

export type Produto = {
  /** Marca do fabricante (SEO e feed do Google), quando conhecida. */
  marca?: string;
  id: string;
  slug: string;
  nome: string;
  descricao: string;
  descricaoCurta: string;
  status: StatusProduto;
  tipo: "simples" | "variavel" | "externo";
  /** Preço normal; null = sob consulta. */
  preco: number | null;
  precoPromo?: number | null;
  promoDe?: string;
  promoAte?: string;
  sku?: string;
  gerenciarEstoque: boolean;
  estoque?: number | null;
  situacao: SituacaoEstoque;
  permitirEncomenda?: boolean;
  limitePorPedido?: number | null;
  vendidoIndividualmente?: boolean;
  categorias: string[];
  tags: string[];
  imagens: string[];
  destaque: boolean;
  /** Peso em kg e medidas em cm (frete). */
  peso?: number | null;
  medidas?: { c?: number | null; l?: number | null; a?: number | null };
  atributos: Atributo[];
  variacoes: Variacao[];
  /** Produto externo: link do botão de compra. */
  linkExterno?: string;
  textoBotao?: string;
  notaCompra?: string;
  ordem?: number;
  vendas?: number;
  criado: string;
  alterado: string;
};

export type Categoria = { id: string; nome: string; slug: string; descricao: string; pai?: string | null; imagem?: string; ordem?: number };

export type StatusPedido = "pendente" | "aguardando" | "processando" | "enviado" | "concluido" | "cancelado" | "reembolsado" | "falhou";

export const STATUS_PEDIDO: Record<StatusPedido, { nome: string; cor: string; texto: string }> = {
  pendente: { nome: "Pagamento pendente", cor: "#b45309", texto: "Pedido recebido, aguardando o pagamento." },
  aguardando: { nome: "Aguardando confirmação", cor: "#7a4bc4", texto: "Pagamento informado, aguardando a conferência da equipe." },
  processando: { nome: "Processando", cor: "#1d63d8", texto: "Pagamento confirmado: o pedido está sendo separado." },
  enviado: { nome: "Enviado", cor: "#0f7a8a", texto: "O pedido saiu para entrega." },
  concluido: { nome: "Concluído", cor: "#1d7a3a", texto: "Pedido entregue." },
  cancelado: { nome: "Cancelado", cor: "#6b7280", texto: "Pedido cancelado." },
  reembolsado: { nome: "Reembolsado", cor: "#6b7280", texto: "O valor foi devolvido." },
  falhou: { nome: "Falhou", cor: "#b42318", texto: "O pagamento não foi concluído." },
};

export type Endereco = { cep: string; rua: string; numero: string; complemento?: string; bairro: string; cidade: string; uf: string };

export type ItemPedido = { produtoId: string; variacaoId?: string; nome: string; detalhe?: string; sku?: string; qtd: number; preco: number | null; imagem?: string };

export type NotaPedido = { id: string; texto: string; em: string; paraCliente: boolean; autor: "loja" | "sistema" | "cliente" };

export type Pedido = {
  id: string;
  numero: number;
  /** Código que o cliente recebe para acompanhar o pedido. */
  chave: string;
  criado: string;
  alterado: string;
  status: StatusPedido;
  cliente: { nome: string; email: string; telefone: string; cpf?: string };
  entrega: Endereco | null;
  itens: ItemPedido[];
  subtotal: number;
  desconto: number;
  cupons: string[];
  frete: { metodo: string; nome: string; valor: number } | null;
  total: number;
  temSobConsulta: boolean;
  pagamento: { metodo: string; nome: string; pagoEm?: string; transacao?: string };
  observacao?: string;
  rastreio?: { codigo: string; transportadora: string; link?: string };
  notas: NotaPedido[];
  estoqueBaixado: boolean;
};

export type Cupom = {
  id: string;
  codigo: string;
  descricao: string;
  tipo: "percentual" | "fixo-carrinho" | "fixo-produto";
  valor: number;
  freteGratis: boolean;
  validade?: string;
  minimo?: number | null;
  maximo?: number | null;
  usoIndividual: boolean;
  excluirPromocao: boolean;
  produtos: string[];
  excluirProdutos: string[];
  categorias: string[];
  excluirCategorias: string[];
  emails: string[];
  limiteUso?: number | null;
  limitePorCliente?: number | null;
  limiteItens?: number | null;
  usos: number;
  usadoPor: string[];
  ativo: boolean;
  criado: string;
};

export type MetodoFrete = {
  id: string;
  tipo: "fixo" | "gratis" | "retirada" | "por-peso";
  nome: string;
  /** fixo e retirada: valor; por-peso: valor base. */
  valor: number;
  /** por-peso: valor por kg extra. */
  porKg?: number;
  /** grátis: pedido mínimo (0 = sempre). Fixo: frete grátis acima deste valor (opcional). */
  minimo?: number | null;
  prazo?: string;
  ativo: boolean;
};

export type ZonaFrete = {
  id: string;
  nome: string;
  /** Estados (SP, RJ…) e faixas de CEP ("11000-11999"). Vazio = resto do Brasil. */
  regioes: string[];
  metodos: MetodoFrete[];
};

export type ConfigFrenet = {
  ativo: boolean;
  /** Token da API da Frenet (pode ser configurado aqui no painel ou na variável FRENET_TOKEN do servidor). */
  token?: string;
  cepOrigem: string;
  /** Inclui os serviços dos Correios (PAC e SEDEX) junto às transportadoras da Frenet. */
  incluirCorreios: boolean;
  pesoPadraoKg: number;
  alturaPadraoCm: number;
  larguraPadraoCm: number;
  comprimentoPadraoCm: number;
};

export type ConfigLoja = {
  geral: {
    nome: string;
    endereco: string;
    cidade: string;
    uf: string;
    cep: string;
    email: string;
    whatsapp: string;
    moeda: "BRL";
    lojaAberta: boolean;
    avisoLoja: string;
    vendaPara: "todo-brasil" | "estados";
    estadosVenda: string[];
  };
  produtos: {
    unidadePeso: "kg" | "g";
    unidadeMedida: "cm" | "m";
    estoqueBaixo: number;
    estoqueEsgotado: number;
    ocultarEsgotados: boolean;
    mostrarEstoque: "sempre" | "pouco" | "nunca";
    paginaLojaOrdem: "destaque" | "recentes" | "preco-menor" | "preco-maior" | "nome" | "mais-vendidos";
    reservarMinutos: number;
  };
  impostos: { precosComImposto: boolean; mostrarAviso: string };
  frete: {
    zonas: ZonaFrete[];
    calcularNoCarrinho: boolean;
    exigirEndereco: boolean;
    enviarParaOutroEndereco: boolean;
    frenet: ConfigFrenet;
    /** Campo legado mantido apenas para migração automática de dados antigos. */
    melhorEnvio?: Partial<ConfigFrenet>;
  };
  pagamentos: {
    pix: { ativo: boolean; titulo: string; chave: string; recebedor: string; cidade: string; instrucoes: string; descontoPercentual: number };
    whatsapp: { ativo: boolean; titulo: string; instrucoes: string };
    transferencia: { ativo: boolean; titulo: string; dados: string; instrucoes: string };
    linkCartao: { ativo: boolean; titulo: string; link: string; instrucoes: string };
    naEntrega: { ativo: boolean; titulo: string; instrucoes: string; soRetirada: boolean };
    /** Gateways (Mercado Pago, PagBank, PicPay…). Credenciais só no servidor. */
    gateways: Record<import("@/lib/gateways-pagamento").GatewayId, import("@/lib/gateways-pagamento").GatewayCfg>;
  };
  contas: {
    compraSemConta: boolean;
    exigirCpf: boolean;
    exigirTelefone: boolean;
    textoPrivacidade: string;
    linkTermos: string;
    guardarPedidosDias: number;
  };
  emails: {
    remetenteNome: string;
    remetenteEmail: string;
    avisarNovoPedido: string;
    rodape: string;
    modelos: Record<StatusPedido, { ativo: boolean; assunto: string; texto: string }>;
  };
  aparencia: {
    secoes: Secao[];
    /** Mini banners da coluna lateral da página Produtos. */
    lateralProdutos: BannerPromo[];
  };
  marca: Marca;
  avancado: {
    paginaCarrinho: string;
    paginaFinalizar: string;
    textoFinalizar: string;
    proximoNumero: number;
    prefixoPedido: string;
  };
};

export type DadosLoja = {
  produtos: Produto[];
  categorias: Categoria[];
  tags: string[];
  pedidos: Pedido[];
  cupons: Cupom[];
  config: ConfigLoja;
  /** Gestão financeira (despesas e equipe). Começa vazio — nada é inventado pelo sistema. */
  financeiro?: import("@/lib/financeiro").Financeiro;
  /** CNPJ/MEI, DAS e notas fiscais do painel. */
  fiscal?: import("@/lib/fiscal-mei").FiscalLoja;
  /** E-mails cadastrados no rodapé para receber novidades (e o cupom de boas-vindas). */
  inscritos?: { email: string; em: string }[];
  /** Ajustes de dados já aplicados (cada um roda uma vez só). */
  migracoes?: string[];
};

/* ---------- aparência da loja: seções editáveis no painel ---------- */

export type CorBloco = "navy" | "azul" | "ouro" | "nevoa" | "creme" | "vinho";
/**
 * Cores dos banners: de propósito sem o azul e o amarelo do cabeçalho, para os banners não se confundirem com o menu.
 * `fundo` precisa ser cor sólida (entra em degradês do CSS); `degrade` pinta o banner; `escuro` é o texto do selo e do botão brancos.
 */
export const CORES_BLOCO: Record<CorBloco, { nome: string; fundo: string; degrade: string; texto: string; escuro: string }> = {
  navy: { nome: "Verde chiclete", fundo: "#16a34a", degrade: "linear-gradient(135deg, #4ade80 0%, #16a34a 45%, #166534 100%)", texto: "#ffffff", escuro: "#14532d" },
  azul: { nome: "Rosa balas", fundo: "#db2777", degrade: "linear-gradient(135deg, #f472b6 0%, #ec4899 45%, #be185d 100%)", texto: "#ffffff", escuro: "#9d174d" },
  ouro: { nome: "Chocolate", fundo: "#6b3a1e", degrade: "linear-gradient(135deg, #a0602f 0%, #7a4220 45%, #4a250f 100%)", texto: "#ffffff", escuro: "#3f1f0b" },
  nevoa: { nome: "Roxo açaí", fundo: "#6d28d9", degrade: "linear-gradient(135deg, #a78bfa 0%, #7c3aed 45%, #5b21b6 100%)", texto: "#ffffff", escuro: "#4c1d95" },
  creme: { nome: "Azul sorvete", fundo: "#0891b2", degrade: "linear-gradient(135deg, #1cc2e3 0%, #0891b2 45%, #0e6a85 100%)", texto: "#ffffff", escuro: "#155e75" },
  vinho: { nome: "Vermelho presente", fundo: "#c81e1e", degrade: "linear-gradient(135deg, #f87171 0%, #dc2626 50%, #991b1b 100%)", texto: "#ffffff", escuro: "#7f1d1d" },
};

export const ICONES_LOJA = {
  entrega: "M3 7h11v8H3zM14 10h4l3 3v2h-7M7.5 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M17.5 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3",
  pix: "M12 3l4 4-4 4-4-4zM12 13l4 4-4 4-4-4zM3 12l4-4 4 4-4 4zM13 12l4-4 4 4-4 4z",
  loja: "M4 9l1.5-5h13L20 9M4 9h16v11H4zM4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M10 20v-5h4v5",
  whatsapp: "M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1a4 4 0 0 1-2-2l1-1-1-2z",
  presente: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7S10.5 3 8 4s1 3 4 3M12 7s1.5-4 4-3-1 3-4 3",
  coracao: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  cruz: "M10 3h4v5h5v4h-5v9h-4v-9H5V8h5z",
  escudo: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z",
  livro: "M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11",
  estrela: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
} as const;
export type IconeLoja = keyof typeof ICONES_LOJA;

export type Slide = { id: string; selo: string; titulo: string; texto: string; botao: string; link: string; imagem: string; cor: CorBloco };
export type BannerPromo = { id: string; selo: string; titulo: string; botao: string; link: string; imagem: string; cor: CorBloco };
export type Beneficio = { id: string; icone: IconeLoja; titulo: string; texto: string };
export type Depoimento = { id: string; nome: string; cidade: string; texto: string; foto?: string };
export type Parceiro = { id: string; nome: string; imagem?: string; link?: string };

type Base = { id: string; ativo: boolean };
export type Secao = Base &
  (
    | { tipo: "aviso"; texto: string; link: string; cor: CorBloco }
    | { tipo: "hero"; slides: Slide[]; trocarSegundos: number; laterais?: BannerPromo[] }
    | { tipo: "categorias"; titulo: string; categorias: string[]; imagens: Record<string, string> }
    | { tipo: "banners"; banners: BannerPromo[] }
    | { tipo: "abas"; titulo: string; categorias: string[]; limite: number; banner: BannerPromo | null }
    | { tipo: "oferta"; titulo: string; texto: string; termina: string; produtos: string[] }
    | { tipo: "faixa"; selo: string; titulo: string; texto: string; botao: string; link: string; botao2?: string; link2?: string; imagem: string; /** Banner próprio para o celular (aparece inteiro, no lugar dos textos). */ imagemCelular?: string; cor: CorBloco }
    | { tipo: "beneficios"; itens: Beneficio[] }
    | { tipo: "mais-vendidos"; titulo: string; limite: number }
    | { tipo: "depoimentos"; titulo: string; itens: Depoimento[] }
    | { tipo: "parceiros"; titulo: string; itens: Parceiro[] }
    | { tipo: "whatsapp"; titulo: string; texto: string; botao: string; link: string }
    | { tipo: "catalogo"; titulo: string; texto: string; banner?: BannerPromo | null }
  );
export type TipoSecao = Secao["tipo"];

export const NOMES_SECAO: Record<TipoSecao, { nome: string; texto: string }> = {
  aviso: { nome: "Faixa de aviso", texto: "Uma frase no alto da loja (frete, prazo, campanha)." },
  hero: { nome: "Banner principal", texto: "Carrossel grande à esquerda e até dois banners empilhados à direita." },
  categorias: { nome: "Categorias", texto: "Atalhos com foto para cada categoria." },
  banners: { nome: "Banners de promoção", texto: "Dois a quatro cartões coloridos com chamada." },
  abas: { nome: "Produtos em abas", texto: "Produtos separados por categoria, com banner ao lado." },
  oferta: { nome: "Ofertas com contagem regressiva", texto: "Produtos em promoção e um relógio até o fim da oferta." },
  faixa: { nome: "Faixa larga", texto: "Um banner largo de campanha." },
  beneficios: { nome: "Benefícios", texto: "Entrega, Pix, retirada, atendimento…" },
  "mais-vendidos": { nome: "Mais vendidos", texto: "Lista compacta com os produtos que mais saem." },
  depoimentos: { nome: "Depoimentos", texto: "O que os clientes disseram (use depoimentos reais)." },
  parceiros: { nome: "Parceiros e editoras", texto: "Logos de editoras, artesãos e parceiros." },
  whatsapp: { nome: "Chamada para o WhatsApp", texto: "Faixa para receber novidades e falar com a equipe." },
  catalogo: { nome: "Destaques", texto: "Vitrine de produtos (destaques primeiro), com filtro por categoria e busca." },
};

/* ---------- contas ---------- */

export const brl = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

/** Estado a partir do CEP (faixas dos Correios). */
const FAIXAS_CEP: [number, number, string][] = [
  [1000, 19999, "SP"], [20000, 28999, "RJ"], [29000, 29999, "ES"], [30000, 39999, "MG"], [40000, 48999, "BA"], [49000, 49999, "SE"],
  [50000, 56999, "PE"], [57000, 57999, "AL"], [58000, 58999, "PB"], [59000, 59999, "RN"], [60000, 63999, "CE"], [64000, 64999, "PI"],
  [65000, 65999, "MA"], [66000, 68899, "PA"], [68900, 68999, "AP"], [69000, 69299, "AM"], [69300, 69399, "RR"], [69400, 69899, "AM"],
  [69900, 69999, "AC"], [70000, 72799, "DF"], [72800, 72999, "GO"], [73000, 73699, "DF"], [73700, 76799, "GO"], [76800, 76999, "RO"],
  [77000, 77999, "TO"], [78000, 78899, "MT"], [79000, 79999, "MS"], [80000, 87999, "PR"], [88000, 89999, "SC"], [90000, 99999, "RS"],
];
export const soDigitos = (s: string) => s.replace(/\D/g, "");

/** Valida CPF brasileiro (11 dígitos, rejeita sequências repetidas e confere os 2 dígitos verificadores). */
export function cpfValido(cpf: string | undefined): boolean {
  const d = soDigitos(cpf ?? "");
  if (d.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(d)) return false;
  let soma = 0;
  for (let i = 0; i < 9; i++) soma += Number(d[i]) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(d[9])) return false;
  soma = 0;
  for (let i = 0; i < 10; i++) soma += Number(d[i]) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  return resto === Number(d[10]);
}

export function ufDoCep(cep: string): string | null {
  const n = Number(soDigitos(cep).slice(0, 5));
  if (!n || soDigitos(cep).length !== 8) return null;
  return FAIXAS_CEP.find(([a, b]) => n >= a && n <= b)?.[2] ?? null;
}

export function zonaDoCep(zonas: ZonaFrete[], cep: string): ZonaFrete | null {
  const uf = ufDoCep(cep);
  const n = Number(soDigitos(cep).slice(0, 5));
  if (!uf) return null;
  const casa = (r: string) => {
    const m = r.match(/^(\d{5})\s*-\s*(\d{5})$/);
    if (m) return n >= Number(m[1]) && n <= Number(m[2]);
    return r.toUpperCase() === uf;
  };
  return zonas.find((z) => z.regioes.length && z.regioes.some(casa)) ?? zonas.find((z) => !z.regioes.length) ?? null;
}

const hoje = () => new Date().toISOString().slice(0, 10);

/** Preço que vale agora (promoção dentro do período). */
export function precoAtual(p: { preco: number | null; precoPromo?: number | null; promoDe?: string; promoAte?: string }): number | null {
  if (p.preco === null) return null;
  const promo = p.precoPromo;
  if (promo === null || promo === undefined || promo >= p.preco) return p.preco;
  const d = hoje();
  if (p.promoDe && d < p.promoDe) return p.preco;
  if (p.promoAte && d > p.promoAte) return p.preco;
  return promo;
}
export const emPromocao = (p: Parameters<typeof precoAtual>[0]) => p.preco !== null && precoAtual(p) !== p.preco;

export function estoqueDe(p: Produto, v?: Variacao): number | null {
  if (v && v.estoque !== undefined && v.estoque !== null) return v.estoque;
  return p.gerenciarEstoque ? (p.estoque ?? 0) : null;
}
export function disponivel(p: Produto, v?: Variacao): boolean {
  if (p.situacao === "esgotado" && !p.gerenciarEstoque) return false;
  const e = estoqueDe(p, v);
  if (e === null) return p.situacao !== "esgotado";
  return e > 0 || !!p.permitirEncomenda;
}

export type LinhaCarrinho = { produtoId: string; variacaoId?: string; qtd: number };

export type OpcaoFrete = {
  id: string;
  nome: string;
  valor: number;
  prazo?: string;
  transportadora?: string;
  logo?: string;
  origem?: "frenet" | "zona" | "app-entrega";
  porContaDoCliente?: boolean;
};

export const OPCOES_ENTREGA_APP: OpcaoFrete[] = [
  {
    id: "app-99-entregas",
    nome: "99 Entregas — Você chama o entregador",
    valor: 0,
    prazo: "Retirada pelo app 99 após confirmação do pedido",
    transportadora: "99 Entregas",
    origem: "app-entrega",
    porContaDoCliente: true,
  },
  {
    id: "app-uber-entregas",
    nome: "Uber Entregas — Você chama o entregador",
    valor: 0,
    prazo: "Retirada pelo app Uber Flash após confirmação do pedido",
    transportadora: "Uber Entregas",
    origem: "app-entrega",
    porContaDoCliente: true,
  },
];

export const DESCONTO_COMPRA_MINIMO = 20000; // R$ 200,00
export const DESCONTO_COMPRA_PCT = 10; // 10%
export const DESCONTO_PIX_PADRAO = 5; // 5%

export type Calculo = {
  itens: (ItemPedido & { erro?: string })[];
  subtotal: number;
  descontoAutomatico: number;
  desconto: number;
  cuponsAplicados: string[];
  erroCupom?: string;
  freteGratis: boolean;
  opcoesFrete: OpcaoFrete[];
  frete: { metodo: string; nome: string; valor: number } | null;
  total: number;
  temSobConsulta: boolean;
  pesoKg: number;
  erro?: string;
};

/** Conta o pedido do jeito que o servidor vai cobrar: preços, cupom e frete. */
export function calcular(
  d: Pick<DadosLoja, "produtos" | "cupons" | "config" | "pedidos">,
  linhas: LinhaCarrinho[],
  opc: { cupom?: string; cep?: string; freteId?: string; email?: string; pagamento?: string },
  extras?: { opcoesFrete?: OpcaoFrete[]; erroFrete?: string },
): Calculo {
  const itens: Calculo["itens"] = [];
  let pesoKg = 0;
  for (const l of linhas) {
    const p = d.produtos.find((x) => x.id === l.produtoId && x.status === "publicado");
    if (!p || l.qtd < 1) continue;
    const v = l.variacaoId ? p.variacoes.find((x) => x.id === l.variacaoId && x.ativa) : undefined;
    if (p.tipo === "variavel" && !v) continue;
    let qtd = Math.min(Math.floor(l.qtd), 99);
    if (p.vendidoIndividualmente) qtd = 1;
    if (p.limitePorPedido) qtd = Math.min(qtd, p.limitePorPedido);
    const base = v ? { preco: v.preco ?? p.preco, precoPromo: v.precoPromo ?? null } : p;
    const preco = precoAtual(base);
    const est = estoqueDe(p, v);
    let erro: string | undefined;
    if (!disponivel(p, v)) erro = "Esgotado";
    else if (est !== null && !p.permitirEncomenda && qtd > est) {
      qtd = est;
      erro = `Só ${est} em estoque`;
    }
    pesoKg += (p.peso ?? 0) * qtd;
    itens.push({
      produtoId: p.id,
      variacaoId: v?.id,
      nome: p.nome,
      detalhe: v ? Object.entries(v.atributos).map(([k, x]) => `${k}: ${x}`).join(", ") : undefined,
      sku: v?.sku || p.sku,
      qtd,
      preco,
      imagem: p.imagens[0],
      erro,
    });
  }
  const validos = itens.filter((i) => !i.erro || i.qtd > 0);
  const subtotal = validos.reduce((s, i) => s + (i.preco ?? 0) * i.qtd, 0);
  const temSobConsulta = validos.some((i) => i.preco === null);

  // Desconto automático: 10% em compras acima de R$ 200,00
  const descontoAutomatico = subtotal >= DESCONTO_COMPRA_MINIMO ? Math.round((subtotal * DESCONTO_COMPRA_PCT) / 100) : 0;

  // Cupom
  let descontoCupom = 0;
  let freteGratis = false;
  const cuponsAplicados: string[] = [];
  let erroCupom: string | undefined;
  const codigo = opc.cupom?.trim().toUpperCase();
  if (codigo) {
    const c = d.cupons.find((x) => x.codigo.toUpperCase() === codigo);
    const email = opc.email?.trim().toLowerCase();
    if (!c || !c.ativo) erroCupom = "Cupom não encontrado.";
    else if (c.validade && hoje() > c.validade) erroCupom = "Este cupom venceu.";
    else if (c.limiteUso && c.usos >= c.limiteUso) erroCupom = "Este cupom já atingiu o limite de usos.";
    else if (c.minimo && subtotal < c.minimo) erroCupom = `Cupom válido para compras a partir de ${brl(c.minimo)}.`;
    else if (c.maximo && subtotal > c.maximo) erroCupom = `Cupom válido para compras até ${brl(c.maximo)}.`;
    else if (c.emails.length && email && !c.emails.map((e) => e.toLowerCase()).includes(email)) erroCupom = "Este cupom não vale para este e-mail.";
    else if (c.limitePorCliente && email && c.usadoPor.filter((e) => e === email).length >= c.limitePorCliente) erroCupom = "Você já usou este cupom.";
    else {
      const vale = (i: ItemPedido) => {
        const p = d.produtos.find((x) => x.id === i.produtoId)!;
        if (c.excluirProdutos.includes(p.id)) return false;
        if (c.excluirCategorias.some((k) => p.categorias.includes(k))) return false;
        if (c.excluirPromocao && emPromocao(p)) return false;
        if (c.produtos.length && !c.produtos.includes(p.id)) return false;
        if (c.categorias.length && !c.categorias.some((k) => p.categorias.includes(k))) return false;
        return i.preco !== null;
      };
      const elegiveis = validos.filter(vale);
      const baseCupom = elegiveis.reduce((s, i) => s + (i.preco ?? 0) * i.qtd, 0);
      if (!elegiveis.length && !c.freteGratis) erroCupom = "Este cupom não vale para os produtos do carrinho.";
      else {
        if (c.tipo === "percentual") descontoCupom = Math.round((baseCupom * Math.min(c.valor, 100)) / 100);
        else if (c.tipo === "fixo-carrinho") descontoCupom = Math.min(c.valor, baseCupom);
        else {
          let n = 0;
          for (const i of elegiveis) {
            const q = c.limiteItens ? Math.min(i.qtd, c.limiteItens - n) : i.qtd;
            if (q <= 0) break;
            n += q;
            descontoCupom += Math.min(c.valor, i.preco ?? 0) * q;
          }
        }
        freteGratis = c.freteGratis;
        cuponsAplicados.push(c.codigo);
      }
    }
  }
  let desconto = Math.min(descontoAutomatico + descontoCupom, subtotal);

  // Frete
  const opcoesFrete: OpcaoFrete[] = [];
  const cfg = d.config;
  let erro: string | undefined;
  const temCepValido = Boolean(opc.cep && soDigitos(opc.cep).length === 8);
  if (temCepValido && opc.cep) {
    const uf = ufDoCep(opc.cep);
    if (!uf) erro = "CEP inválido.";
    else if (cfg.geral.vendaPara === "estados" && !cfg.geral.estadosVenda.includes(uf)) erro = `Ainda não entregamos em ${uf}.`;
    else {
      const zona = zonaDoCep(cfg.frete.zonas, opc.cep);
      for (const m of zona?.metodos.filter((x) => x.ativo) ?? []) {
        if (m.tipo === "gratis") {
          if (!m.minimo || subtotal >= m.minimo) opcoesFrete.push({ id: m.id, nome: m.nome, valor: 0, prazo: m.prazo, origem: "zona" });
        } else if (m.tipo === "retirada") opcoesFrete.push({ id: m.id, nome: m.nome, valor: m.valor, prazo: m.prazo, origem: "zona" });
        else if (m.tipo === "fixo") opcoesFrete.push({ id: m.id, nome: m.nome, valor: m.minimo && subtotal >= m.minimo ? 0 : m.valor, prazo: m.prazo, origem: "zona" });
        else opcoesFrete.push({ id: m.id, nome: m.nome, valor: m.valor + Math.max(0, Math.ceil(pesoKg - 1)) * (m.porKg ?? 0), prazo: m.prazo, origem: "zona" });
      }
      if (extras?.opcoesFrete?.length) {
        for (const o of extras.opcoesFrete) {
          if (!opcoesFrete.some((x) => x.id === o.id)) opcoesFrete.push(o);
        }
      }
      if (freteGratis) for (const o of opcoesFrete) o.valor = 0;
      if (!opcoesFrete.length && extras?.erroFrete) erro = extras.erroFrete;
    }
  }
  // Opções para o cliente chamar a entrega por aplicativo (99 Entregas / Uber Entregas)
  if (!erro) {
    for (const appOp of OPCOES_ENTREGA_APP) {
      if (!opcoesFrete.some((x) => x.id === appOp.id)) opcoesFrete.push({ ...appOp });
    }
  }
  const escolhido =
    opcoesFrete.find((o) => o.id === opc.freteId) ??
    (temCepValido ? opcoesFrete[0] ?? null : null);
  const frete = escolhido ? { metodo: escolhido.id, nome: escolhido.nome, valor: escolhido.valor } : null;

  // Desconto do Pix (5% padrão ou configurado no painel)
  let total = subtotal - desconto + (frete?.valor ?? 0);
  const pctPix = cfg.pagamentos.pix.descontoPercentual > 0 ? cfg.pagamentos.pix.descontoPercentual : DESCONTO_PIX_PADRAO;
  if (opc.pagamento === "pix" && pctPix > 0) {
    const dPix = Math.round(((subtotal - desconto) * pctPix) / 100);
    desconto += dPix;
    total -= dPix;
  }
  return { itens, subtotal, descontoAutomatico, desconto, cuponsAplicados, erroCupom, freteGratis, opcoesFrete, frete, total: Math.max(0, total), temSobConsulta, pesoKg, erro };
}

/** Pix "copia e cola" (BR Code estático do Banco Central). */
export function pixCopiaECola({ chave, recebedor, cidade, valor, txid }: { chave: string; recebedor: string; cidade: string; valor: number; txid: string }) {
  const limpa = (s: string, n: number) =>
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9 ]/g, "")
      .toUpperCase()
      .slice(0, n)
      .trim() || "LOJA";
  const campo = (id: string, v: string) => `${id}${String(v.length).padStart(2, "0")}${v}`;
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chave.trim());
  const corpo =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    (valor > 0 ? campo("54", (valor / 100).toFixed(2)) : "") +
    campo("58", "BR") +
    campo("59", limpa(recebedor, 25)) +
    campo("60", limpa(cidade, 15)) +
    campo("62", campo("05", txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***")) +
    "6304";
  let crc = 0xffff;
  for (let i = 0; i < corpo.length; i++) {
    crc ^= corpo.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return corpo + crc.toString(16).toUpperCase().padStart(4, "0");
}

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

/** Texto de um modelo de e-mail/mensagem com os dados do pedido. */
export function preencherModelo(t: string, p: Pedido, loja: string) {
  return t
    .replaceAll("{nome}", p.cliente.nome.split(" ")[0])
    .replaceAll("{pedido}", `#${p.numero}`)
    .replaceAll("{total}", brl(p.total))
    .replaceAll("{loja}", loja)
    .replaceAll("{rastreio}", p.rastreio?.codigo ?? "")
    .replaceAll("{status}", STATUS_PEDIDO[p.status].nome);
}
