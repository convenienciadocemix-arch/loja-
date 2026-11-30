import { NextResponse } from "next/server";
import {
  COOKIE_OAUTH_STATE,
  ehHttps,
  ehProvedorOAuth,
  gerarStateOAuth,
  origemRequisicao,
  urlAutorizacaoOAuth,
} from "@/lib/oauth";

export const dynamic = "force-dynamic";

export async function GET(req: Request, contexto: { params: Promise<{ provedor: string }> }) {
  const { provedor } = await contexto.params;
  const origem = origemRequisicao(req);

  if (!ehProvedorOAuth(provedor)) {
    return NextResponse.redirect(`${origem}/conta?erro=provedor_invalido`);
  }

  const { state, cookie } = gerarStateOAuth(provedor);
  const destino = urlAutorizacaoOAuth(req, provedor, state);

  if (!destino) {
    return NextResponse.redirect(`${origem}/conta?erro=oauth_nao_configurado&provedor=${provedor}`);
  }

  const res = NextResponse.redirect(destino);
  res.cookies.set(COOKIE_OAUTH_STATE, cookie, {
    httpOnly: true,
    sameSite: "lax",
    secure: ehHttps(req),
    path: "/",
    maxAge: 600,
  });
  return res;
}
