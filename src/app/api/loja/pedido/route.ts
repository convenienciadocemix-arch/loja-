import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { criarPedido, lerLoja, type NovoPedido, pixChaveAtiva } from "@/lib/loja-dados";
import { brl, pixCopiaECola, soDigitos, STATUS_PEDIDO, type Pedido } from "@/lib/loja-tipos";

// Pedidos por IP, para segurar robôs.
const recentes = new Map<string, number[]>();

async function comoPagar(p: Pedido) {
  const cfg = (await lerLoja()).config;
  const pg = cfg.pagamentos;
  const itens = p.itens.map((i) => `• ${i.qtd}x ${i.nome}${i.detalhe ? ` (${i.detalhe})` : ""}: ${i.preco === null ? "sob consulta" : brl(i.preco * i.qtd)}`).join("\n");
  const texto = [
    `Olá! Fiz o pedido #${p.numero} na ${cfg.geral.nome}.`,
    itens,
    `Total: ${brl(p.total)}${p.temSobConsulta ? " (mais os itens sob consulta)" : ""}`,
    `Pagamento: ${p.pagamento.nome}`,
    `Nome: ${p.cliente.nome}`,
  ].join("\n\n");
  const whatsapp = `https://wa.me/${soDigitos(cfg.geral.whatsapp)}?text=${encodeURIComponent(texto)}`;
  const r: Record<string, unknown> = { whatsapp };
  const chavePix = pixChaveAtiva(cfg);
  if (p.pagamento.metodo === "pix" && chavePix && p.total > 0) {
    const codigo = pixCopiaECola({ chave: chavePix, recebedor: pg.pix.recebedor, cidade: pg.pix.cidade, valor: p.total, txid: `PED${p.numero}` });
    r.pix = {
      codigo,
      qr: await QRCode.toDataURL(codigo, { margin: 1, width: 320 }),
      chave: chavePix,
      recebedor: pg.pix.recebedor,
      instrucoes: pg.pix.instrucoes,
    };
  }
  if (p.pagamento.metodo === "transferencia") r.transferencia = { dados: pg.transferencia.dados, instrucoes: pg.transferencia.instrucoes };
  if (p.pagamento.metodo === "cartao") r.cartao = { link: pg.linkCartao.link, instrucoes: pg.linkCartao.instrucoes };
  return r;
}

const publico = (p: Pedido) => ({
  numero: p.numero,
  chave: p.chave,
  criado: p.criado,
  status: p.status,
  statusNome: STATUS_PEDIDO[p.status].nome,
  statusTexto: STATUS_PEDIDO[p.status].texto,
  itens: p.itens,
  subtotal: p.subtotal,
  desconto: p.desconto,
  frete: p.frete,
  total: p.total,
  temSobConsulta: p.temSobConsulta,
  pagamento: p.pagamento.nome,
  metodo: p.pagamento.metodo,
  rastreio: p.rastreio,
  notas: p.notas.filter((n) => n.paraCliente).map((n) => ({ texto: n.texto, em: n.em })),
});

/** Finalizar a compra. */
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  const agora = Date.now();
  const lista = (recentes.get(ip) ?? []).filter((t) => agora - t < 10 * 60_000);
  if (lista.length >= 8) return Response.json({ erro: "Muitos pedidos seguidos. Espere alguns minutos ou fale pelo WhatsApp." }, { status: 429 });

  const b = (await request.json().catch(() => null)) as NovoPedido | null;
  if (!b?.cliente?.nome?.trim() || !/^\S+@\S+\.\S+$/.test(b.cliente.email ?? "")) return Response.json({ erro: "Informe nome e e-mail válidos." }, { status: 400 });
  const cfg = (await lerLoja()).config;
  if (cfg.contas.exigirTelefone && soDigitos(b.cliente.telefone ?? "").length < 10) return Response.json({ erro: "Informe um telefone com DDD." }, { status: 400 });
  if (cfg.contas.exigirCpf && soDigitos(b.cliente.cpf ?? "").length !== 11) return Response.json({ erro: "Informe o CPF." }, { status: 400 });
  if (b.entrega) {
    const e = b.entrega;
    if (soDigitos(e.cep).length !== 8 || !e.rua?.trim() || !e.numero?.trim() || !e.cidade?.trim() || !e.uf?.trim()) return Response.json({ erro: "Complete o endereço de entrega." }, { status: 400 });
  }
  try {
    const { r: pedido } = await criarPedido({ ...b, linhas: (b.linhas ?? []).slice(0, 60) });
    lista.push(agora);
    recentes.set(ip, lista);
    return Response.json({ pedido: publico(pedido), ...(await comoPagar(pedido)) });
  } catch (e) {
    return Response.json({ erro: e instanceof Error ? e.message : "Não foi possível fechar o pedido." }, { status: 400 });
  }
}

/** Acompanhar o pedido: número + chave que o cliente recebeu. */
export async function GET(request: NextRequest) {
  const n = Number(request.nextUrl.searchParams.get("n"));
  const chave = request.nextUrl.searchParams.get("chave") ?? "";
  const p = (await lerLoja()).pedidos.find((x) => x.numero === n && x.chave === chave);
  if (!p) return Response.json({ erro: "Pedido não encontrado." }, { status: 404 });
  return Response.json({ pedido: publico(p), ...(["pendente", "aguardando"].includes(p.status) ? await comoPagar(p) : {}) }, { headers: { "Cache-Control": "no-store" } });
}
