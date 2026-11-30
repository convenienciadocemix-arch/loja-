import type { NextRequest } from "next/server";
import { COOKIE, conferirSenha, criarSessao, definirSenha, emailConfere, senhaDefinida, sessaoValida } from "@/lib/dados";

/** Situação do acesso ao painel da loja. */
export async function GET(request: NextRequest) {
  return Response.json({ logado: await sessaoValida(request.cookies.get(COOKIE)?.value), senhaDefinida: senhaDefinida() }, { headers: { "Cache-Control": "no-store" } });
}

const erros = new Map<string, { n: number; ate: number }>();

/** Entrar com o e-mail do responsável e a senha do painel (criada no primeiro acesso). */
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  const e = erros.get(ip);
  if (e && e.n >= 5 && e.ate > Date.now()) return Response.json({ erro: "Muitas tentativas. Espere 10 minutos." }, { status: 429 });
  const { email, senha, sair } = (await request.json().catch(() => ({}))) as { email?: string; senha?: string; sair?: boolean };
  if (sair) {
    const r = Response.json({ ok: true });
    r.headers.append("Set-Cookie", `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure`);
    return r;
  }
  const falhou = () => {
    erros.set(ip, { n: (e && e.ate > Date.now() ? e.n : 0) + 1, ate: Date.now() + 10 * 60_000 });
    return Response.json({ erro: "E-mail ou senha incorretos." }, { status: 401 });
  };
  if (!email || !senha || senha.length < 8) return Response.json({ erro: "Digite o e-mail e a senha (mínimo 8 caracteres)." }, { status: 400 });
  if (!(await emailConfere(email))) return falhou();
  if (!senhaDefinida()) await definirSenha(senha, email);
  else if (!(await conferirSenha(senha))) return falhou();
  erros.delete(ip);
  const { valor, ate } = await criarSessao();
  const r = Response.json({ ok: true });
  r.headers.append("Set-Cookie", `${COOKIE}=${valor}; Path=/; Expires=${new Date(ate).toUTCString()}; HttpOnly; SameSite=Lax; Secure`);
  return r;
}
