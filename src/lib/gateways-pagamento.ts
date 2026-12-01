/**
 * Gateways de pagamento (cartão crédito/débito e afins) configuráveis no painel.
 * Credenciais ficam só no servidor (loja.json); a vitrine pública recebe só o que é seguro.
 */

export type GatewayId =
  | "mercado-pago"
  | "pagbank"
  | "picpay"
  | "asaas"
  | "stripe"
  | "paypal"
  | "pagarme"
  | "cielo"
  | "rede"
  | "getnet"
  | "infinitepay"
  | "iugu";

export type GatewayCfg = {
  ativo: boolean;
  titulo: string;
  /** produção = cobrança real; teste = sandbox do provedor */
  modo: "producao" | "teste";
  credito: boolean;
  debito: boolean;
  /** Chave pública / Client ID (pode ir ao front se o provedor exigir) */
  publicKey: string;
  /** Token de acesso / API Key / Client Secret — nunca exposto na vitrine */
  accessToken: string;
  /** E-mail da conta (PagBank etc.) */
  email: string;
  /** Link de checkout pronto (fallback ou InfinitePay / link de pagamento) */
  checkoutUrl: string;
  instrucoes: string;
};

export type CatalogoGateway = {
  id: GatewayId;
  nome: string;
  resumo: string;
  site: string;
  docs: string;
  campos: Array<"publicKey" | "accessToken" | "email" | "checkoutUrl">;
};

export const CATALOGO_GATEWAYS: CatalogoGateway[] = [
  {
    id: "mercado-pago",
    nome: "Mercado Pago",
    resumo: "Cartão de crédito, débito, Pix e boleto via Checkout Pro.",
    site: "https://www.mercadopago.com.br",
    docs: "https://www.mercadopago.com.br/developers/pt/docs",
    campos: ["publicKey", "accessToken"],
  },
  {
    id: "pagbank",
    nome: "PagBank (PagSeguro)",
    resumo: "Cartão, Pix e boleto com a conta PagBank/PagSeguro.",
    site: "https://pagseguro.uol.com.br",
    docs: "https://developer.pagbank.com.br",
    campos: ["email", "accessToken", "checkoutUrl"],
  },
  {
    id: "picpay",
    nome: "PicPay",
    resumo: "Pagamento no app PicPay e cartão via link de cobrança.",
    site: "https://picpay.com",
    docs: "https://studio.picpay.com/public/docs",
    campos: ["accessToken", "checkoutUrl"],
  },
  {
    id: "asaas",
    nome: "Asaas",
    resumo: "Cartão, Pix e boleto com API brasileira completa.",
    site: "https://www.asaas.com",
    docs: "https://docs.asaas.com",
    campos: ["accessToken"],
  },
  {
    id: "stripe",
    nome: "Stripe",
    resumo: "Cartão internacional com Checkout hospedado pela Stripe.",
    site: "https://stripe.com/br",
    docs: "https://docs.stripe.com",
    campos: ["publicKey", "accessToken"],
  },
  {
    id: "paypal",
    nome: "PayPal",
    resumo: "PayPal e cartões através do checkout PayPal.",
    site: "https://www.paypal.com/br",
    docs: "https://developer.paypal.com",
    campos: ["publicKey", "accessToken", "checkoutUrl"],
  },
  {
    id: "pagarme",
    nome: "Pagar.me / Stone",
    resumo: "Adquirência Stone/Pagar.me para cartão crédito e débito.",
    site: "https://pagar.me",
    docs: "https://docs.pagar.me",
    campos: ["publicKey", "accessToken", "checkoutUrl"],
  },
  {
    id: "cielo",
    nome: "Cielo",
    resumo: "Uma das principais adquirentes do Brasil (crédito e débito).",
    site: "https://www.cielo.com.br",
    docs: "https://developercielo.github.io",
    campos: ["publicKey", "accessToken", "checkoutUrl"],
  },
  {
    id: "rede",
    nome: "Rede (Itaú)",
    resumo: "Adquirência Rede para cartões de crédito e débito.",
    site: "https://www.userede.com.br",
    docs: "https://www.userede.com.br/desenvolvedores",
    campos: ["publicKey", "accessToken", "checkoutUrl"],
  },
  {
    id: "getnet",
    nome: "Getnet (Santander)",
    resumo: "Getnet para cartão e meios digitais.",
    site: "https://site.getnet.com.br",
    docs: "https://developers.getnet.com.br",
    campos: ["publicKey", "accessToken", "checkoutUrl"],
  },
  {
    id: "infinitepay",
    nome: "InfinitePay",
    resumo: "Link de pagamento InfiniteTap / InfinitePay para cartão.",
    site: "https://www.infinitepay.io",
    docs: "https://www.infinitepay.io",
    campos: ["checkoutUrl", "publicKey"],
  },
  {
    id: "iugu",
    nome: "Iugu",
    resumo: "Gateway brasileiro com cartão, Pix e boleto.",
    site: "https://iugu.com",
    docs: "https://dev.iugu.com",
    campos: ["accessToken", "checkoutUrl"],
  },
];

export function idGatewayPublico(id: GatewayId): string {
  return `gw-${id}`;
}

export function parseIdGateway(metodo: string): GatewayId | null {
  if (!metodo.startsWith("gw-")) return null;
  const id = metodo.slice(3) as GatewayId;
  return CATALOGO_GATEWAYS.some((g) => g.id === id) ? id : null;
}

export function gatewayPadrao(id: GatewayId): GatewayCfg {
  const cat = CATALOGO_GATEWAYS.find((g) => g.id === id)!;
  return {
    ativo: false,
    titulo: cat.nome,
    modo: "producao",
    credito: true,
    debito: true,
    publicKey: "",
    accessToken: "",
    email: "",
    checkoutUrl: "",
    instrucoes: `Você será direcionado ao ambiente seguro da ${cat.nome} para pagar com cartão de crédito ou débito.`,
  };
}

export function gatewaysPadrao(): Record<GatewayId, GatewayCfg> {
  return Object.fromEntries(CATALOGO_GATEWAYS.map((g) => [g.id, gatewayPadrao(g.id)])) as Record<GatewayId, GatewayCfg>;
}

/** Pronto para aparecer na loja: ativo + (token ou link de checkout). */
export function gatewayPronto(g: GatewayCfg): boolean {
  if (!g.ativo) return false;
  return !!(g.accessToken.trim() || g.checkoutUrl.trim());
}

export function algumPagamentoAtivo(pg: {
  pix: { ativo: boolean; chave?: string };
  whatsapp: { ativo: boolean };
  transferencia: { ativo: boolean };
  linkCartao: { ativo: boolean; link: string };
  naEntrega: { ativo: boolean };
  gateways?: Partial<Record<GatewayId, GatewayCfg>>;
}): boolean {
  if (pg.pix.ativo) return true;
  if (pg.whatsapp.ativo) return true;
  if (pg.transferencia.ativo) return true;
  if (pg.linkCartao.ativo && pg.linkCartao.link.trim()) return true;
  if (pg.naEntrega.ativo) return true;
  return Object.values(pg.gateways ?? {}).some((g) => g && gatewayPronto(g));
}
