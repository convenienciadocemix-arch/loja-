import { lerLoja, vitrine } from "@/lib/loja-dados";

/** Catálogo público da loja (o que o painel publicou) e as opções da finalização. */
export async function GET() {
  return Response.json(vitrine(await lerLoja()), { headers: { "Cache-Control": "no-store" } });
}
