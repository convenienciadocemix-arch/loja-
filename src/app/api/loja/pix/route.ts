import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { calcularComFrete, lerLoja, pixChaveAtiva } from "@/lib/loja-dados";
import { type LinhaCarrinho, pixCopiaECola } from "@/lib/loja-tipos";

/** Gera QR Code e código Pix copia e cola (BR Code) com o valor exato do pedido na tela de confirmação de compra. */
export async function POST(request: NextRequest) {
  const b = (await request.json().catch(() => ({}))) as {
    linhas?: LinhaCarrinho[];
    cupom?: string;
    cep?: string;
    freteId?: string;
    email?: string;
  };
  const d = await lerLoja();
  const cfg = d.config;
  const chave = pixChaveAtiva(cfg);
  if (!cfg.pagamentos.pix.ativo || !chave) {
    return Response.json({ erro: "Pagamento via Pix não está disponível no momento." }, { status: 400 });
  }

  const c = await calcularComFrete(d, (b.linhas ?? []).slice(0, 60), {
    cupom: b.cupom,
    cep: b.cep,
    freteId: b.freteId,
    email: b.email,
    pagamento: "pix",
  });
  if (c.total <= 0) {
    return Response.json({ erro: "Adicione itens ao carrinho antes de gerar o Pix." }, { status: 400 });
  }

  const txid = `LOJA${randomBytes(4).toString("hex").toUpperCase()}`;
  const codigo = pixCopiaECola({
    chave,
    recebedor: cfg.pagamentos.pix.recebedor,
    cidade: cfg.pagamentos.pix.cidade,
    valor: c.total,
    txid,
  });
  const qr = await QRCode.toDataURL(codigo, { margin: 1, width: 320 });

  return Response.json(
    {
      codigo,
      qr,
      valor: c.total,
      desconto: c.desconto,
      chave,
      recebedor: cfg.pagamentos.pix.recebedor,
      instrucoes: cfg.pagamentos.pix.instrucoes,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
