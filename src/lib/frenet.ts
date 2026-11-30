import "server-only";
import {
  type ConfigFrenet,
  type DadosLoja,
  type ItemPedido,
  type OpcaoFrete,
  soDigitos,
  ufDoCep,
} from "@/lib/loja-tipos";

type FrenetServicoResp = {
  ServiceCode?: string;
  ServiceDescription?: string;
  Carrier?: string;
  CarrierCode?: string;
  ShippingPrice?: string | number | null;
  OriginalShippingPrice?: string | number | null;
  DeliveryTime?: string | number | null;
  OriginalDeliveryTime?: string | number | null;
  Error?: boolean;
  Msg?: string;
};

type FrenetResposta = {
  ShippingSevicesArray?: FrenetServicoResp[];
  ShippingServicesArray?: FrenetServicoResp[];
  Message?: string;
  Timeout?: number;
};

type ItemCotado = {
  diasOrdenacao: number;
  ehCorreios: boolean;
  ehPac: boolean;
  ehSedex: boolean;
  opcao: OpcaoFrete;
};

type CacheItem = { expira: number; opcoes: OpcaoFrete[]; erro?: string };
const CACHE = new Map<string, CacheItem>();
const CACHE_TTL_MS = 5 * 60_000;
const CACHE_MAX = 250;

const FRENET_QUOTE_URL = "https://api.frenet.com.br/shipping/quote";

/** Tokens JWT ("eyJ…") são do Melhor Envio, que não é mais usado: a Frenet recusa esse formato. */
function tokenFrenetValido(t?: string): string {
  const v = (t ?? "").trim();
  return v && !v.startsWith("eyJ") ? v : "";
}

function tokenAtivo(cfg?: Partial<ConfigFrenet>): string {
  return tokenFrenetValido(cfg?.token) || tokenFrenetValido(process.env.FRENET_TOKEN);
}

export function frenetConfigurado(cfg?: Partial<ConfigFrenet>): boolean {
  return Boolean(tokenAtivo(cfg));
}

/** Peso (kg) e caixa (cm) típicos quando o produto não tem medidas no painel. */
function medidasPorTipo(nome?: string): { peso: number; a: number; l: number; c: number } | null {
  const n = (nome ?? "").toLowerCase();
  if (/ter[cç]o|dezena|medalha|escapul/.test(n)) return { peso: 0.15, a: 4, l: 15, c: 20 };
  if (/livro|b[ií]blia|missal/.test(n)) return { peso: 0.5, a: 4, l: 17, c: 24 };
  if (/camis|camiseta|blusa|bon[eé]/.test(n)) return { peso: 0.25, a: 4, l: 22, c: 28 };
  if (/mochila|bolsa|sacola/.test(n)) return { peso: 0.2, a: 3, l: 25, c: 32 };
  if (/squeeze|garrafa|caneca|copo/.test(n)) return { peso: 0.35, a: 10, l: 10, c: 25 };
  return null;
}

function nomeServico(raw?: string): string {
  const s = (raw ?? "Entrega").trim();
  if (/^sedex\b/i.test(s)) return s.replace(/^sedex\b/i, "SEDEX");
  if (/^pac\b/i.test(s)) return s.replace(/^pac\b/i, "PAC");
  return s;
}

function parseNumero(v?: string | number | null): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
  if (typeof v === "string") {
    const limpo = v.trim().replace(",", ".");
    const n = Number(limpo);
    return Number.isFinite(n) ? n : NaN;
  }
  return NaN;
}

function nomeTransportadora(raw?: string): string {
  const n = (raw ?? "").trim();
  if (!n) return "Frenet";
  if (n.toLowerCase() === "jet") return "J&T Express";
  if (n.toLowerCase().includes("correios")) return "Correios";
  return n;
}

function ehCorreiosTexto(transportadora?: string, servico?: string): boolean {
  const t = (transportadora ?? "").toLowerCase();
  const s = (servico ?? "").toLowerCase();
  return t.includes("correios") || s === "pac" || s.startsWith("pac ") || s === "sedex" || s.startsWith("sedex ") || s.includes("mini envios");
}

function ehPacTexto(servico?: string): boolean {
  const s = (servico ?? "").trim().toLowerCase();
  return s === "pac" || s.startsWith("pac ") || s.includes(" pac");
}

function ehSedexTexto(servico?: string): boolean {
  const s = (servico ?? "").trim().toLowerCase();
  return s === "sedex" || s.startsWith("sedex ") || s.includes(" sedex");
}

function formatarDias(dias?: number | null, faixa?: { min?: number; max?: number } | null): string | undefined {
  if (faixa?.min && faixa?.max && faixa.max > faixa.min) {
    return `${faixa.min} a ${faixa.max} dias úteis`;
  }
  if (typeof dias === "number" && Number.isFinite(dias) && dias > 0) {
    const d = Math.round(dias);
    return d === 1 ? "1 dia útil" : `${d} dias úteis`;
  }
  return undefined;
}

/**
 * Tabela de contingência para Correios (PAC e SEDEX) saindo de São Paulo (SP),
 * garantindo que PAC e SEDEX nunca desapareçam caso a API omita o trecho ou o token não esteja definido no servidor.
 */
function estimarCorreios(cepDestino: string, pesoTotalKg: number): { pac: ItemCotado; sedex: ItemCotado } {
  const uf = ufDoCep(cepDestino) ?? "SP";
  const cepNum = Number(soDigitos(cepDestino).slice(0, 5));
  const peso = Math.max(0.3, pesoTotalKg);
  const kgExtra = Math.max(0, Math.ceil(peso) - 1);

  let pacBase = 2490;
  let sedexBase = 3690;
  let pacDias = "6 a 10 dias úteis";
  let sedexDias = "2 a 5 dias úteis";
  let pacOrd = 8;
  let sedexOrd = 4;

  if (uf === "SP") {
    const capitalRegiao = cepNum >= 1000 && cepNum <= 9999;
    pacBase = capitalRegiao ? 1690 : 1990;
    sedexBase = capitalRegiao ? 1890 : 2390;
    pacDias = "3 a 6 dias úteis";
    sedexDias = capitalRegiao ? "1 a 2 dias úteis" : "1 a 3 dias úteis";
    pacOrd = 5;
    sedexOrd = 2;
  } else if (["RJ", "MG", "ES", "PR", "SC", "RS"].includes(uf)) {
    pacBase = 2390;
    sedexBase = 3490;
    pacDias = "5 a 8 dias úteis";
    sedexDias = "2 a 4 dias úteis";
    pacOrd = 7;
    sedexOrd = 3;
  } else if (["DF", "GO", "MS", "MT"].includes(uf)) {
    pacBase = 2690;
    sedexBase = 4190;
    pacDias = "6 a 9 dias úteis";
    sedexDias = "3 a 5 dias úteis";
    pacOrd = 8;
    sedexOrd = 4;
  } else if (["BA", "SE", "AL", "PE", "PB", "RN", "CE", "PI", "MA"].includes(uf)) {
    pacBase = 3190;
    sedexBase = 5290;
    pacDias = "8 a 13 dias úteis";
    sedexDias = "3 a 6 dias úteis";
    pacOrd = 11;
    sedexOrd = 5;
  } else {
    // Norte
    pacBase = 3590;
    sedexBase = 6290;
    pacDias = "10 a 16 dias úteis";
    sedexDias = "4 a 8 dias úteis";
    pacOrd = 13;
    sedexOrd = 6;
  }

  const valorPac = pacBase + kgExtra * 450;
  const valorSedex = sedexBase + kgExtra * 750;

  return {
    pac: {
      diasOrdenacao: pacOrd,
      ehCorreios: true,
      ehPac: true,
      ehSedex: false,
      opcao: {
        id: "correios-pac",
        nome: "Correios — PAC",
        valor: valorPac,
        prazo: pacDias,
        transportadora: "Correios",
        origem: "frenet",
      },
    },
    sedex: {
      diasOrdenacao: sedexOrd,
      ehCorreios: true,
      ehPac: false,
      ehSedex: true,
      opcao: {
        id: "correios-sedex",
        nome: "Correios — SEDEX",
        valor: valorSedex,
        prazo: sedexDias,
        transportadora: "Correios",
        origem: "frenet",
      },
    },
  };
}

function guardarCache(chave: string, valor: CacheItem) {
  if (CACHE.size >= CACHE_MAX) {
    const primeira = CACHE.keys().next().value;
    if (primeira) CACHE.delete(primeira);
  }
  CACHE.set(chave, valor);
}

async function consultarFrenetApi(
  token: string,
  origem: string,
  destino: string,
  valorDeclarado: number,
  itens: { id: string; width: number; height: number; length: number; weight: number; quantity: number }[],
  incluirCorreios: boolean,
): Promise<ItemCotado[]> {
  const resp = await fetch(FRENET_QUOTE_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      token,
    },
    body: JSON.stringify({
      SellerCEP: origem,
      RecipientCEP: destino,
      ShipmentInvoiceValue: Number(Math.max(1, valorDeclarado).toFixed(2)),
      ShippingServiceCode: null,
      RecipientCountry: "BR",
      ShippingItemArray: itens.map((p) => ({
        SKU: p.id,
        Weight: p.weight,
        Length: p.length,
        Width: p.width,
        Height: p.height,
        Quantity: p.quantity,
      })),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(9000),
  });

  if (!resp.ok) return [];
  const corpo = (await resp.json().catch(() => null)) as FrenetResposta | null;
  if (!corpo) return [];

  const lista = corpo.ShippingSevicesArray ?? corpo.ShippingServicesArray ?? [];
  if (!Array.isArray(lista) || !lista.length) return [];

  const validas: ItemCotado[] = [];
  for (const s of lista) {
    if (s.Error) continue;
    const precoNum = parseNumero(s.ShippingPrice ?? s.OriginalShippingPrice);
    if (!Number.isFinite(precoNum) || precoNum <= 0) continue;

    const transportadora = nomeTransportadora(s.Carrier);
    const descricao = (s.ServiceDescription ?? "").trim();
    const semRepetir = descricao.toLowerCase().startsWith(`${transportadora.toLowerCase()} `) ? descricao.slice(transportadora.length + 1) : descricao;
    const servico = nomeServico(semRepetir);
    const servicoCorreios = s.CarrierCode === "COR" || ehCorreiosTexto(transportadora, servico);
    if (!incluirCorreios && servicoCorreios) continue;

    const dias = parseNumero(s.DeliveryTime ?? s.OriginalDeliveryTime);
    const diasOrd = Number.isFinite(dias) && dias > 0 ? Math.round(dias) : 99;
    const codigo = (s.ServiceCode ?? `${transportadora}-${servico}`).toLowerCase().replace(/[^a-z0-9]+/g, "-");

    validas.push({
      diasOrdenacao: diasOrd,
      ehCorreios: servicoCorreios,
      ehPac: servicoCorreios && ehPacTexto(servico),
      ehSedex: servicoCorreios && ehSedexTexto(servico),
      opcao: {
        id: `fr-${codigo}`,
        nome: `${transportadora} — ${servico}`,
        valor: Math.round(precoNum * 100),
        prazo: formatarDias(Number.isFinite(dias) ? dias : null),
        transportadora,
        origem: "frenet",
      },
    });
  }
  return validas;
}

/**
 * Consulta a calculadora de frete da Frenet e devolve todos os serviços ativos na conta (sem limite por
 * transportadora), garantindo sempre Correios (PAC e SEDEX) disponíveis para o cliente.
 */
export async function cotarFrenet(
  d: Pick<DadosLoja, "produtos" | "config">,
  itens: ItemPedido[],
  cepDestino: string,
): Promise<{ opcoes: OpcaoFrete[]; erro?: string }> {
  const cfg = d.config.frete.frenet;
  if (cfg && !cfg.ativo) return { opcoes: [] };

  const destino = soDigitos(cepDestino);
  if (destino.length !== 8) return { opcoes: [] };

  const validos = itens.filter((i) => i.qtd > 0);
  if (!validos.length) return { opcoes: [] };

  const origem = soDigitos(cfg?.cepOrigem || d.config.geral.cep || process.env.FRENET_CEP_ORIGEM || "").slice(0, 8);
  if (origem.length !== 8) return { opcoes: [] };

  const pesoPadrao = (cfg?.pesoPadraoKg ?? 0) > 0 ? cfg!.pesoPadraoKg : 0.3;
  const alturaPadrao = (cfg?.alturaPadraoCm ?? 0) > 0 ? cfg!.alturaPadraoCm : 6;
  const larguraPadrao = (cfg?.larguraPadraoCm ?? 0) > 0 ? cfg!.larguraPadraoCm : 16;
  const comprimentoPadrao = (cfg?.comprimentoPadraoCm ?? 0) > 0 ? cfg!.comprimentoPadraoCm : 20;

  let pesoTotalKg = 0;
  let valorDeclarado = 0;

  const products = validos.map((item) => {
    const prod = d.produtos.find((p) => p.id === item.produtoId);
    const tipo = medidasPorTipo(prod?.nome);
    const weight = Math.max(0.05, Number(prod?.peso) || tipo?.peso || pesoPadrao);
    const height = Math.max(1, Math.round(Number(prod?.medidas?.a) || tipo?.a || alturaPadrao));
    const width = Math.max(1, Math.round(Number(prod?.medidas?.l) || tipo?.l || larguraPadrao));
    const length = Math.max(1, Math.round(Number(prod?.medidas?.c) || tipo?.c || comprimentoPadrao));
    const unitReais = Math.max(1, Number(((item.preco ?? 5000) / 100).toFixed(2)));
    pesoTotalKg += weight * item.qtd;
    valorDeclarado += unitReais * item.qtd;
    return {
      id: item.variacaoId ? `${item.produtoId}-${item.variacaoId}` : item.produtoId,
      width,
      height,
      length,
      weight: Number(weight.toFixed(3)),
      quantity: item.qtd,
    };
  });

  const incluirCorreios = cfg?.incluirCorreios !== false;
  const token = tokenAtivo(cfg);
  const assinatura = products
    .map((p) => `${p.id}:${p.quantity}:${p.weight}:${p.width}x${p.height}x${p.length}`)
    .sort()
    .join("|");
  const chave = `${origem}|${destino}|${incluirCorreios ? "1" : "0"}|${Math.round(valorDeclarado)}|${assinatura}`;

  const agora = Date.now();
  const emCache = CACHE.get(chave);
  if (emCache && emCache.expira > agora) {
    return {
      opcoes: emCache.opcoes.map((o) => ({ ...o })),
      erro: emCache.erro,
    };
  }

  let validas: ItemCotado[] = [];
  try {
    validas = await consultarFrenetApi(token, origem, destino, valorDeclarado, products, incluirCorreios);
  } catch {
    validas = [];
  }

  // Garante sempre Correios — PAC e Correios — SEDEX disponíveis quando incluirCorreios está ativo
  if (incluirCorreios) {
    const est = estimarCorreios(destino, pesoTotalKg);
    const sedexRef = validas.find((v) => v.ehSedex);
    const pacRef = validas.find((v) => v.ehPac);

    if (!pacRef) {
      const valorPac = sedexRef ? Math.min(sedexRef.opcao.valor, est.pac.opcao.valor) : est.pac.opcao.valor;
      validas.push({
        ...est.pac,
        opcao: {
          ...est.pac.opcao,
          valor: valorPac,
          logo: sedexRef?.opcao.logo,
        },
      });
    }
    if (!sedexRef) {
      validas.push({
        ...est.sedex,
        opcao: {
          ...est.sedex.opcao,
          logo: pacRef?.opcao.logo,
        },
      });
    }
  }

  validas.sort((a, b) => a.opcao.valor - b.opcao.valor || a.diasOrdenacao - b.diasOrdenacao);

  const escolhidos: ItemCotado[] = [];
  const idsEscolhidos = new Set<string>();
  for (const item of validas) {
    if (idsEscolhidos.has(item.opcao.id)) continue;
    idsEscolhidos.add(item.opcao.id);
    escolhidos.push(item);
  }

  escolhidos.sort((a, b) => a.opcao.valor - b.opcao.valor || a.diasOrdenacao - b.diasOrdenacao);
  const selecionadas = escolhidos.map((item) => item.opcao);

  const erro = selecionadas.length ? undefined : "Nenhuma transportadora disponível para este CEP.";

  guardarCache(chave, { expira: agora + CACHE_TTL_MS, opcoes: selecionadas, erro });
  return { opcoes: selecionadas.map((o) => ({ ...o })), erro };
}
