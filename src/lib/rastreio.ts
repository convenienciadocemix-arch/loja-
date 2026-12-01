/**
 * Identificação automática de transportadora pelo formato do código de rastreio
 * e tipos de retorno da consulta de rastreamento.
 */

export type TransportadoraInfo = {
  id: string;
  nome: string;
  servico?: string;
  cor: string;
  codigoLimpo: string;
  ehCorreios: boolean;
  ehPedidoLoja: boolean;
  urlOficial: string;
  urlAgregador: string;
  descricao: string;
};

export type EventoRastreio = {
  data: string;
  hora: string;
  local: string;
  status: string;
  detalhe?: string;
};

export type PedidoResumoRastreio = {
  numero: number;
  criado: string;
  status: string;
  statusNome: string;
  statusCor: string;
  statusTexto: string;
  itensQtd: number;
  freteNome?: string;
  rastreio?: { codigo: string; transportadora: string; link?: string };
  notas: { texto: string; em: string }[];
};

export type ResultadoRastreio = {
  codigo: string;
  transportadora: TransportadoraInfo;
  fonte: "correios" | "linketrack" | "detectado" | "loja";
  eventos: EventoRastreio[];
  aviso?: string;
  pedido?: PedidoResumoRastreio;
};

/** Identifica o serviço dos Correios pelo prefixo de duas letras (padrão SRO). */
function servicoCorreios(codigo: string): string {
  const sufixo = codigo.slice(-2);
  const p = codigo.slice(0, 2);
  if (sufixo !== "BR") return `Encomenda internacional (${sufixo})`;
  if (/^(AA|AB|AC|AD|AE|AF|AG|AH|AI|AJ|AK|AL|AM|AN|AO|AP|AQ|AR|AS|AT|AU|AV|AW|AX|AY|AZ|OB|OC|OD|OE|OF|OG|OH|OI|OJ|OK|OL|OM|ON|OP|OQ|OS|OT|OU|OV|OW|OX|OY|OZ|QA|QB|QC|QD|QE|QF|QG|QH|QI|QJ|QK|QL|QM|QN|QO|QP|QQ|QR|QS|QT|QU|QV|QW|QX|QY|QZ|SA|SB|SC|SD|SE|SF|SG|SH|SI|SJ|SK|SL|SM|SN|SO|SP|SQ|SR|SS|ST|SU|SV|SW|SX|SY|SZ|DN|DO|DP|DQ|DR|DS|DT|DU|DV|DW|DX|DY|DZ)$/.test(p)) {
    if (/^(SL|SX|SY|SZ|SE|SF|SG|SH|SI|SJ|SK|SM|SN|SO|SP|SQ|SR|SS|ST|SU|SV|SW|DZ|DY|DX|DW|DN|DO|DP|DQ|DR|DS|DT|DU|DV|AA|AB|AC|AD|AE|AF|AG|AH|AI|AJ|AK|AL|AM|AN|AO|AP|AQ|AR|AS|AT|AU|AV|AW|AX|AY|AZ|OA|OB|OC|OD|OE|OF|OG|OH|OI|OJ|OK|OL|OM|ON|OP|OQ|OS|OT|OU|OV|OW|OX|OY|OZ)$/.test(p)) {
      return "SEDEX / Encomenda Expressa";
    }
    return "SEDEX / PAC";
  }
  if (/^(PA|PB|PC|PD|PE|PF|PG|PH|PI|PJ|PK|PL|PM|PN|PO|PP|PQ|PR|PS|PT|PU|PV|PW|PX|PY|PZ|NA|NB|NC|ND|NE|NF|NG|NH|NI|NJ|NK|NL|NM|NN|NO|NP|NQ|NR|NS|NT|NU|NV|NW|NX|NY|NZ)$/.test(p)) {
    return "PAC / Encomenda Econômica";
  }
  if (/^(OA|TE|TI|TJ|BM|BN|BO|BP|BQ|BR|BS|BT|BU|BV|BW|BX|BY|BZ|JF|JG|JH|JI|JJ|JK|JL|JM|JN|JO|JP|JQ|JR|JS|JT|JU|JV|JW|JX|JY|JZ)$/.test(p)) {
    return "Carta Registrada / Impresso";
  }
  if (/^(MN|MP|MR|MS|MT|MU|MV|MW|MX|MY|MZ)$/.test(p)) {
    return "Correios Mini Envios";
  }
  return "Encomenda Nacional";
}

export function limparCodigo(bruto: string): string {
  return bruto.trim().toUpperCase().replace(/[\s-]+/g, "");
}

/**
 * Identifica automaticamente a transportadora a partir do padrão do código digitado.
 */
export function detectarTransportadora(bruto: string): TransportadoraInfo {
  const raw = bruto.trim();
  const codigo = limparCodigo(raw).replace(/^#/, "");
  const agregador = `https://www.melhorrastreio.com.br/rastreio/${encodeURIComponent(codigo)}`;

  // Pedido da loja: "#1001" ou número curto de 4 a 6 dígitos
  if (/^#?\d{4,6}$/.test(raw.trim())) {
    return {
      id: "loja",
      nome: "Pedido da Loja",
      servico: `Pedido #${codigo}`,
      cor: "#0b4fd1",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: true,
      urlOficial: "/conta/?aba=pedidos",
      urlAgregador: agregador,
      descricao: "Número de pedido da loja.",
    };
  }

  // Correios (padrão UPU S10: 2 letras + 9 números + 2 letras, ex.: AA123456789BR)
  if (/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(codigo)) {
    return {
      id: "correios",
      nome: "Correios",
      servico: servicoCorreios(codigo),
      cor: "#00416b",
      codigoLimpo: codigo,
      ehCorreios: true,
      ehPedidoLoja: false,
      urlOficial: `https://rastreamento.correios.com.br/app/index.php?objetos=${encodeURIComponent(codigo)}`,
      urlAgregador: agregador,
      descricao: "Código no padrão SRO dos Correios (13 caracteres).",
    };
  }

  // UPS (1Z + 16 alfanuméricos)
  if (/^1Z[A-Z0-9]{16}$/.test(codigo)) {
    return {
      id: "ups",
      nome: "UPS",
      servico: "Envio expresso",
      cor: "#351c15",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: `https://www.ups.com/track?loc=pt_BR&tracknum=${encodeURIComponent(codigo)}`,
      urlAgregador: agregador,
      descricao: "Código padrão UPS iniciado em 1Z.",
    };
  }

  // Shopee Xpress (BR + 12+ dígitos + letra/número opcional)
  if (/^BR\d{11,}[A-Z0-9]?$/.test(codigo)) {
    return {
      id: "shopee",
      nome: "Shopee Xpress",
      servico: "SPX Express",
      cor: "#ee4d2d",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: `https://spx.com.br/track?${encodeURIComponent(codigo)}`,
      urlAgregador: agregador,
      descricao: "Código padrão SPX / Shopee Xpress.",
    };
  }

  // Loggi (iniciado em LG / LGI)
  if (/^LG[A-Z0-9]{6,}$/.test(codigo)) {
    return {
      id: "loggi",
      nome: "Loggi",
      servico: "Loggi Express",
      cor: "#00baff",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: "https://www.loggi.com/rastreador/",
      urlAgregador: agregador,
      descricao: "Código padrão Loggi iniciado em LG.",
    };
  }

  // Total Express (TEX / AWB)
  if (/^(TEX|AWB)\d{6,}$/.test(codigo)) {
    return {
      id: "total-express",
      nome: "Total Express",
      servico: "Entrega rodoviária / expressa",
      cor: "#e11d48",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: "https://tracking.totalexpress.com.br/",
      urlAgregador: agregador,
      descricao: "Código padrão Total Express.",
    };
  }

  // J&T Express (888 + 12 dígitos ou JT + 10+ dígitos)
  if (/^(888\d{12}|JT\d{10,})$/.test(codigo)) {
    return {
      id: "jt-express",
      nome: "J&T Express",
      servico: "Entrega nacional",
      cor: "#d9232e",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: `https://www.jtexpress.com.br/trajectoryQuery?waybillNo=${encodeURIComponent(codigo)}`,
      urlAgregador: agregador,
      descricao: "Código padrão J&T Express Brasil.",
    };
  }

  // Azul Cargo Express (AWB 577 + 8 dígitos)
  if (/^577\d{8}$/.test(codigo)) {
    return {
      id: "azul-cargo",
      nome: "Azul Cargo Express",
      servico: "Transporte aéreo",
      cor: "#0033a0",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: "https://www.azulcargoexpress.com.br/Rastreio/Rastreio",
      urlAgregador: agregador,
      descricao: "Conhecimento aéreo Azul Cargo (prefixo 577).",
    };
  }

  // Latam Cargo (AWB 957 ou 045 + 8 dígitos)
  if (/^(957|045)\d{8}$/.test(codigo)) {
    return {
      id: "latam-cargo",
      nome: "LATAM Cargo",
      servico: "Transporte aéreo",
      cor: "#1b0088",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: "https://www.latamcargo.com/pt/trackshipment",
      urlAgregador: agregador,
      descricao: "Conhecimento aéreo LATAM Cargo.",
    };
  }

  // Jadlog (14 dígitos numéricos — padrão mais comum no e-commerce brasileiro)
  if (/^\d{14}$/.test(codigo)) {
    return {
      id: "jadlog",
      nome: "Jadlog",
      servico: ".Package / .Com",
      cor: "#dc0032",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: `https://www.jadlog.com.br/siteInstitucional/tracking.jad?cte=${encodeURIComponent(codigo)}`,
      urlAgregador: agregador,
      descricao: "Código numérico de 14 dígitos (padrão Jadlog).",
    };
  }

  // DHL Express (10 dígitos ou JD/JJD)
  if (/^(\d{10}|J{1,2}D\d{10,})$/.test(codigo)) {
    return {
      id: "dhl",
      nome: "DHL Express",
      servico: "Envio expresso",
      cor: "#d40511",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: `https://www.dhl.com/br-pt/home/rastreamento.html?tracking-id=${encodeURIComponent(codigo)}`,
      urlAgregador: agregador,
      descricao: "Código padrão DHL Express.",
    };
  }

  // FedEx (12, 15 ou 20-22 dígitos)
  if (/^(\d{12}|\d{15}|\d{20,22})$/.test(codigo)) {
    return {
      id: "fedex",
      nome: "FedEx",
      servico: "Entrega expressa",
      cor: "#4d148c",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(codigo)}`,
      urlAgregador: agregador,
      descricao: "Código numérico no padrão FedEx.",
    };
  }

  // Mercado Envios (MEL...)
  if (/^MEL\d{8,}$/.test(codigo)) {
    return {
      id: "mercado-envios",
      nome: "Mercado Envios",
      servico: "Rede logística",
      cor: "#2d3277",
      codigoLimpo: codigo,
      ehCorreios: false,
      ehPedidoLoja: false,
      urlOficial: agregador,
      urlAgregador: agregador,
      descricao: "Código padrão Mercado Envios.",
    };
  }

  // Qualquer outro código de transportadora: consulta universal (Melhor Rastreio + Correios)
  return {
    id: "generica",
    nome: "Transportadora",
    servico: "Consulta universal",
    cor: "#1e5fd8",
    codigoLimpo: codigo,
    ehCorreios: false,
    ehPedidoLoja: false,
    urlOficial: agregador,
    urlAgregador: agregador,
    descricao: "Código não reconhecido como Correios. Use o rastreamento universal ou confira os caracteres.",
  };
}

export const TRANSPORTADORAS_SUPORTADAS = [
  { nome: "Correios", exemplo: "AA123456789BR", detalhe: "SEDEX, PAC, Mini Envios e Carta Registrada" },
  { nome: "Jadlog", exemplo: "10081234567890", detalhe: "14 dígitos numéricos (.Package / .Com)" },
  { nome: "J&T Express", exemplo: "888000123456789", detalhe: "15 dígitos iniciados em 888 ou JT" },
  { nome: "Loggi", exemplo: "LG123456789", detalhe: "Iniciado em LG" },
  { nome: "Total Express", exemplo: "TEX12345678", detalhe: "Iniciado em TEX ou AWB" },
  { nome: "Azul / LATAM Cargo", exemplo: "57712345678", detalhe: "AWB 11 dígitos (577, 957 ou 045)" },
  { nome: "Shopee / DHL / FedEx / UPS", exemplo: "BR... / 1Z...", detalhe: "Identificação automática pelo código" },
];

/**
 * Monta o resultado do rastreio no navegador: o servidor (PHP) só informa o pedido da loja, se houver;
 * a transportadora é identificada pelo código e o acompanhamento abre no site oficial dela.
 */
export function montarRastreio(entrada: string, pedido?: PedidoResumoRastreio): ResultadoRastreio {
  const t = detectarTransportadora(pedido?.rastreio?.codigo || entrada);
  if (pedido?.rastreio?.transportadora && t.id === "generica") {
    t.nome = pedido.rastreio.transportadora;
    if (pedido.rastreio.link) t.urlOficial = pedido.rastreio.link;
  }
  if (t.ehPedidoLoja)
    return {
      codigo: `#${t.codigoLimpo}`,
      transportadora: t,
      fonte: "loja",
      eventos: [],
      pedido,
      aviso: pedido
        ? pedido.rastreio?.codigo
          ? undefined
          : "Seu pedido foi encontrado! Assim que a encomenda sair, o código de rastreio aparecerá aqui."
        : "Pedido não encontrado com este número. Confira o número ou digite o código de rastreio da transportadora (ex.: AA123456789BR).",
    };
  return {
    codigo: t.codigoLimpo,
    transportadora: t,
    fonte: "detectado",
    eventos: [],
    pedido,
    aviso: t.ehCorreios
      ? "Identificamos este código como Correios. Abra o acompanhamento em tempo real no site oficial pelo botão abaixo."
      : `Identificamos automaticamente a transportadora ${t.nome} pelo padrão do código. Clique abaixo para abrir o acompanhamento em tempo real.`,
  };
}
