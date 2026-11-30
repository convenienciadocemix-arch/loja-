import { NextResponse } from "next/server";
import { lerLoja } from "@/lib/loja-dados";
import { STATUS_PEDIDO } from "@/lib/loja-tipos";
import {
  detectarTransportadora,
  type EventoRastreio,
  limparCodigo,
  type PedidoResumoRastreio,
  type ResultadoRastreio,
} from "@/lib/rastreio";

export const dynamic = "force-dynamic";

type CorreiosCwsEvento = {
  dtHrCriado?: string;
  descricao?: string;
  detalhe?: string;
  unidade?: { tipo?: string; endereco?: { cidade?: string; uf?: string } };
  unidadeDestino?: { tipo?: string; endereco?: { cidade?: string; uf?: string } };
};

type CorreiosCwsResp = {
  objetos?: {
    codObjeto?: string;
    mensagem?: string;
    eventos?: CorreiosCwsEvento[];
  }[];
};

type LinketrackEvento = {
  data?: string;
  hora?: string;
  local?: string;
  status?: string;
  subStatus?: string[];
};

type LinketrackResp = {
  codigo?: string;
  eventos?: LinketrackEvento[];
};

async function tokenCorreiosCws(): Promise<string | null> {
  if (process.env.CORREIOS_TOKEN) return process.env.CORREIOS_TOKEN.trim();
  const user = process.env.CORREIOS_USER?.trim();
  const codigoAcesso = process.env.CORREIOS_CODIGO_ACESSO?.trim();
  const cartao = process.env.CORREIOS_CARTAO_POSTAGEM?.trim();
  if (!user || !codigoAcesso) return null;

  try {
    const auth = Buffer.from(`${user}:${codigoAcesso}`).toString("base64");
    const url = cartao
      ? "https://api.correios.com.br/token/v1/autentica/cartaopostagem"
      : "https://api.correios.com.br/token/v1/autentica";
    const r = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: cartao ? JSON.stringify({ numero: cartao }) : undefined,
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { token?: string };
    return j.token ?? null;
  } catch {
    return null;
  }
}

async function consultarCorreiosCws(codigo: string): Promise<{ eventos: EventoRastreio[]; mensagem?: string } | null> {
  const token = await tokenCorreiosCws();
  if (!token) return null;

  try {
    const r = await fetch(`https://api.correios.com.br/srorastro/v1/objetos/${encodeURIComponent(codigo)}?resultado=T`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      signal: AbortSignal.timeout(4500),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as CorreiosCwsResp;
    const obj = j.objetos?.[0];
    if (!obj) return null;
    const eventos: EventoRastreio[] = (obj.eventos ?? []).map((ev) => {
      const dt = ev.dtHrCriado ? new Date(ev.dtHrCriado) : null;
      const valido = dt && !Number.isNaN(dt.getTime());
      const data = valido ? dt.toLocaleDateString("pt-BR") : "";
      const hora = valido ? dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
      const cid = ev.unidade?.endereco?.cidade;
      const uf = ev.unidade?.endereco?.uf;
      const local = [ev.unidade?.tipo, cid && uf ? `${cid}/${uf}` : cid || uf].filter(Boolean).join(" — ");
      const destCid = ev.unidadeDestino?.endereco?.cidade;
      const destUf = ev.unidadeDestino?.endereco?.uf;
      const destino = destCid ? `Destino: ${destCid}${destUf ? `/${destUf}` : ""}` : "";
      return {
        data,
        hora,
        local: local || "Correios",
        status: ev.descricao ?? "Movimentação registrada",
        detalhe: [ev.detalhe, destino].filter(Boolean).join(" · ") || undefined,
      };
    });
    return { eventos, mensagem: obj.mensagem };
  } catch {
    return null;
  }
}

async function consultarCorreiosPublico(codigo: string): Promise<EventoRastreio[] | null> {
  const user = process.env.LINKETRACK_USER?.trim() || "teste";
  const token = process.env.LINKETRACK_TOKEN?.trim() || "1abcd00b2731640e886fb41a8a9671ad1434c599dbaa0a0de9a5aa619f29a83f";
  try {
    const url = `https://api.linketrack.com/track/json?user=${encodeURIComponent(user)}&token=${encodeURIComponent(token)}&codigo=${encodeURIComponent(codigo)}`;
    const r = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(3500),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as LinketrackResp;
    if (!Array.isArray(j.eventos) || !j.eventos.length) return null;
    return j.eventos.map((ev) => ({
      data: ev.data ?? "",
      hora: ev.hora ?? "",
      local: ev.local ?? "Correios",
      status: ev.status ?? "Atualização",
      detalhe: ev.subStatus?.filter(Boolean).join(" · ") || undefined,
    }));
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const entrada = (searchParams.get("codigo") ?? "").trim();
  if (entrada.length < 4) {
    return NextResponse.json({ erro: "Digite um código de rastreio ou o número do pedido." }, { status: 400 });
  }

  let codigoBusca = entrada;
  let pedidoResumo: PedidoResumoRastreio | undefined;

  // 1. Verifica se corresponde a algum pedido da loja (por número ou por código de rastreio salvo)
  try {
    const dados = await lerLoja();
    const limpo = limparCodigo(entrada).replace(/^#/, "");
    const numero = /^\d{4,6}$/.test(limpo) ? Number(limpo) : null;
    const encontrado = dados.pedidos.find(
      (p) =>
        (numero !== null && p.numero === numero) ||
        (p.rastreio?.codigo && limparCodigo(p.rastreio.codigo) === limpo),
    );
    if (encontrado) {
      pedidoResumo = {
        numero: encontrado.numero,
        criado: encontrado.criado,
        status: encontrado.status,
        statusNome: STATUS_PEDIDO[encontrado.status].nome,
        statusCor: STATUS_PEDIDO[encontrado.status].cor,
        statusTexto: STATUS_PEDIDO[encontrado.status].texto,
        itensQtd: encontrado.itens.reduce((s, i) => s + i.qtd, 0),
        freteNome: encontrado.frete?.nome,
        rastreio: encontrado.rastreio,
        notas: encontrado.notas
          .filter((n) => n.paraCliente)
          .map((n) => ({ texto: n.texto, em: n.em })),
      };
      if (encontrado.rastreio?.codigo) {
        codigoBusca = encontrado.rastreio.codigo;
      }
    }
  } catch {
    /* segue com a consulta externa */
  }

  // 2. Identifica automaticamente a transportadora pelo código
  const transportadora = detectarTransportadora(codigoBusca);
  if (pedidoResumo?.rastreio?.transportadora && transportadora.id === "generica") {
    transportadora.nome = pedidoResumo.rastreio.transportadora;
    if (pedidoResumo.rastreio.link) transportadora.urlOficial = pedidoResumo.rastreio.link;
  }

  // 3. Se for apenas número de pedido da loja sem código de rastreio cadastrado ainda
  if (transportadora.ehPedidoLoja) {
    const resp: ResultadoRastreio = {
      codigo: `#${transportadora.codigoLimpo}`,
      transportadora,
      fonte: "loja",
      eventos: [],
      pedido: pedidoResumo,
      aviso: pedidoResumo
        ? pedidoResumo.rastreio?.codigo
          ? undefined
          : "Seu pedido foi encontrado! Assim que a encomenda for postada, o código de rastreio aparecerá aqui."
        : "Pedido não encontrado com este número. Confira o número ou digite o código de rastreio da transportadora (ex.: AA123456789BR).",
    };
    return NextResponse.json(resp);
  }

  // 4. Se for código dos Correios, busca na base SRO dos Correios
  if (transportadora.ehCorreios) {
    const cws = await consultarCorreiosCws(transportadora.codigoLimpo);
    if (cws && cws.eventos.length > 0) {
      const resp: ResultadoRastreio = {
        codigo: transportadora.codigoLimpo,
        transportadora,
        fonte: "correios",
        eventos: cws.eventos,
        pedido: pedidoResumo,
      };
      return NextResponse.json(resp);
    }

    const pub = await consultarCorreiosPublico(transportadora.codigoLimpo);
    if (pub && pub.length > 0) {
      const resp: ResultadoRastreio = {
        codigo: transportadora.codigoLimpo,
        transportadora,
        fonte: "linketrack",
        eventos: pub,
        pedido: pedidoResumo,
      };
      return NextResponse.json(resp);
    }

    const resp: ResultadoRastreio = {
      codigo: transportadora.codigoLimpo,
      transportadora,
      fonte: "detectado",
      eventos: [],
      pedido: pedidoResumo,
      aviso:
        cws?.mensagem ||
        "Identificamos este código como Correios. Se o objeto foi postado recentemente ou o retorno automático dos Correios estiver temporariamente indisponível, abra o rastreio direto no site oficial abaixo.",
    };
    return NextResponse.json(resp);
  }

  // 5. Outras transportadoras identificadas automaticamente pelo código
  const resp: ResultadoRastreio = {
    codigo: transportadora.codigoLimpo,
    transportadora,
    fonte: "detectado",
    eventos: [],
    pedido: pedidoResumo,
    aviso: `Identificamos automaticamente a transportadora ${transportadora.nome} pelo padrão do código. Clique abaixo para abrir o acompanhamento em tempo real.`,
  };
  return NextResponse.json(resp);
}
