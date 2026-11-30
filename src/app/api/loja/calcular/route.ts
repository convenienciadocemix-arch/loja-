import type { NextRequest } from "next/server";
import { calcularComFrete, lerLoja } from "@/lib/loja-dados";
import type { LinhaCarrinho } from "@/lib/loja-tipos";

/** Conta o carrinho como o servidor vai cobrar: preços, cupom, frete (Correios/Frenet + zonas) e desconto do Pix. */
export async function POST(request: NextRequest) {
  const b = (await request.json().catch(() => ({}))) as {
    linhas?: LinhaCarrinho[];
    cupom?: string;
    cep?: string;
    freteId?: string;
    email?: string;
    pagamento?: string;
  };
  const d = await lerLoja();
  const c = await calcularComFrete(d, (b.linhas ?? []).slice(0, 60), {
    cupom: b.cupom,
    cep: b.cep,
    freteId: b.freteId,
    email: b.email,
    pagamento: b.pagamento,
  });
  return Response.json(c, { headers: { "Cache-Control": "no-store" } });
}
