import { dadosIniciais } from "@/lib/loja-dados";
import { STATUS_PEDIDO } from "@/lib/loja-tipos";

export const dynamic = "force-static";

/**
 * Dados padrão da loja gravados no build (out/loja-inicial.json): o PHP (public/api/_base.php) parte deles
 * enquanto a loja ainda não tem o próprio loja.json, e mescla a configuração salva com este padrão.
 */
export function GET() {
  const d = dadosIniciais();
  // A data das "Ofertas da semana" é recalculada pelo PHP (7 dias a partir de hoje) enquanto estiver vazia
  for (const s of d.config.aparencia.secoes) if (s.tipo === "oferta") s.termina = "";
  return Response.json({ dados: d, status: STATUS_PEDIDO });
}
