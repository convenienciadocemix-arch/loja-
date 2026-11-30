import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { autenticarOuCriarClienteOAuth, cadastroEstaCompleto, COOKIE_CLIENTE, criarSessaoCliente } from "@/lib/clientes";
import {
  COOKIE_OAUTH_STATE,
  ehHttps,
  ehProvedorOAuth,
  origemRequisicao,
  trocarCodigoPorPerfil,
  validarStateOAuth,
} from "@/lib/oauth";

export const dynamic = "force-dynamic";

export async function GET(req: Request, contexto: { params: Promise<{ provedor: string }> }) {
  const { provedor } = await contexto.params;
  const origem = origemRequisicao(req);

  if (!ehProvedorOAuth(provedor)) {
    return NextResponse.redirect(`${origem}/conta?erro=provedor_invalido`);
  }

  const url = new URL(req.url);
  const erroOAuth = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const limparState = (res: NextResponse) => {
    res.cookies.set(COOKIE_OAUTH_STATE, "", { path: "/", maxAge: 0 });
    return res;
  };

  if (erroOAuth) {
    return limparState(NextResponse.redirect(`${origem}/conta?erro=oauth_cancelado&provedor=${provedor}`));
  }

  const store = await cookies();
  const stateCookie = store.get(COOKIE_OAUTH_STATE)?.value;
  if (!code || !validarStateOAuth(provedor, state, stateCookie)) {
    return limparState(NextResponse.redirect(`${origem}/conta?erro=oauth_estado&provedor=${provedor}`));
  }

  try {
    const perfil = await trocarCodigoPorPerfil(req, provedor, code);
    const conta = await autenticarOuCriarClienteOAuth({
      provedor,
      nome: perfil.nome,
      email: perfil.email,
      foto: perfil.foto,
    });
    const sessao = await criarSessaoCliente(conta.id);
    const destino = cadastroEstaCompleto(conta)
      ? `${origem}/conta?entrou=${provedor}`
      : `${origem}/conta?completar=1&entrou=${provedor}`;
    const res = NextResponse.redirect(destino);
    res.cookies.set(COOKIE_OAUTH_STATE, "", { path: "/", maxAge: 0 });
    res.cookies.set(COOKIE_CLIENTE, sessao.valor, {
      httpOnly: true,
      sameSite: "lax",
      secure: ehHttps(req),
      path: "/",
      expires: new Date(sessao.ate),
    });
    return res;
  } catch {
    return limparState(NextResponse.redirect(`${origem}/conta?erro=oauth_falha&provedor=${provedor}`));
  }
}
