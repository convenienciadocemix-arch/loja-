import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { ProvedorOAuth } from "@/lib/clientes";
import { SITE } from "@/lib/site";

export const COOKIE_OAUTH_STATE = "cc-loja-oauth-state";

export function ehProvedorOAuth(v: string): v is ProvedorOAuth {
  return v === "google" || v === "microsoft";
}

export function nomeProvedor(p: ProvedorOAuth): string {
  return p === "google" ? "Google" : "Microsoft";
}

function credenciais(p: ProvedorOAuth) {
  if (p === "google") {
    return {
      clientId: (process.env.GOOGLE_CLIENT_ID ?? "").trim(),
      clientSecret: (process.env.GOOGLE_CLIENT_SECRET ?? "").trim(),
    };
  }
  return {
    clientId: (process.env.MICROSOFT_CLIENT_ID ?? "").trim(),
    clientSecret: (process.env.MICROSOFT_CLIENT_SECRET ?? "").trim(),
    tenant: (process.env.MICROSOFT_TENANT_ID ?? "").trim() || "common",
  };
}

export function oauthConfigurado(): Record<ProvedorOAuth, boolean> {
  const g = credenciais("google");
  const m = credenciais("microsoft");
  return {
    google: Boolean(g.clientId && g.clientSecret),
    microsoft: Boolean(m.clientId && m.clientSecret),
  };
}

export function origemRequisicao(req: Request): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto");
  if (host) {
    const esquema = proto || (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
    return `${esquema}://${host}`;
  }
  try {
    return new URL(req.url).origin;
  } catch {
    return SITE.url.replace(/\/$/, "");
  }
}

export function urlCallbackOAuth(req: Request, provedor: ProvedorOAuth): string {
  return `${origemRequisicao(req)}/api/conta/oauth/${provedor}/callback`;
}

export function ehHttps(req: Request): boolean {
  return origemRequisicao(req).startsWith("https://");
}

function segredoState(): string {
  return (
    process.env.CLIENTE_SEGREDO ||
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.MICROSOFT_CLIENT_SECRET ||
    "cc-loja-oauth-fallback"
  );
}

export function gerarStateOAuth(provedor: ProvedorOAuth): { state: string; cookie: string } {
  const nonce = randomBytes(20).toString("hex");
  const exp = Date.now() + 10 * 60 * 1000;
  const payload = `${provedor}.${nonce}.${exp}`;
  const ass = createHmac("sha256", segredoState()).update(payload).digest("hex");
  return { state: nonce, cookie: `${payload}.${ass}` };
}

export function validarStateOAuth(provedor: ProvedorOAuth, stateRecebido: string | null, cookieValor: string | undefined): boolean {
  if (!stateRecebido || !cookieValor) return false;
  const partes = cookieValor.split(".");
  if (partes.length !== 4) return false;
  const [prov, nonce, exp, ass] = partes;
  if (prov !== provedor || !nonce || !exp || !ass) return false;
  if (Number(exp) < Date.now()) return false;
  const esperado = createHmac("sha256", segredoState()).update(`${prov}.${nonce}.${exp}`).digest("hex");
  if (esperado.length !== ass.length || nonce.length !== stateRecebido.length) return false;
  return (
    timingSafeEqual(Buffer.from(esperado), Buffer.from(ass)) &&
    timingSafeEqual(Buffer.from(nonce), Buffer.from(stateRecebido))
  );
}

export function urlAutorizacaoOAuth(req: Request, provedor: ProvedorOAuth, state: string): string | null {
  const c = credenciais(provedor);
  if (!c.clientId || !c.clientSecret) return null;
  const redirectUri = urlCallbackOAuth(req, provedor);

  if (provedor === "google") {
    const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    u.searchParams.set("client_id", c.clientId);
    u.searchParams.set("redirect_uri", redirectUri);
    u.searchParams.set("response_type", "code");
    u.searchParams.set("scope", "openid email profile");
    u.searchParams.set("state", state);
    u.searchParams.set("prompt", "select_account");
    return u.toString();
  }

  const tenant = ("tenant" in c && c.tenant) || "common";
  const u = new URL(`https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/authorize`);
  u.searchParams.set("client_id", c.clientId);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("response_mode", "query");
  u.searchParams.set("scope", "openid profile email User.Read");
  u.searchParams.set("state", state);
  u.searchParams.set("prompt", "select_account");
  return u.toString();
}

export type PerfilOAuth = {
  nome: string;
  email: string;
  foto?: string;
};

function decodificarJwtPayload(token: string | undefined): Record<string, unknown> | null {
  if (!token) return null;
  const partes = token.split(".");
  if (partes.length < 2) return null;
  try {
    const b64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(Buffer.from(b64, "base64").toString("utf-8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function trocarCodigoPorPerfil(req: Request, provedor: ProvedorOAuth, code: string): Promise<PerfilOAuth> {
  const c = credenciais(provedor);
  if (!c.clientId || !c.clientSecret) {
    throw new Error(`Login com ${nomeProvedor(provedor)} ainda não está configurado.`);
  }
  const redirectUri = urlCallbackOAuth(req, provedor);

  if (provedor === "google") {
    const body = new URLSearchParams({
      code,
      client_id: c.clientId,
      client_secret: c.clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    });

    const tr = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
    });
    if (!tr.ok) throw new Error("Não foi possível validar sua conta Google.");
    const tj = (await tr.json()) as { access_token?: string; id_token?: string };
    if (!tj.access_token) throw new Error("Resposta inválida do Google.");

    const ur = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tj.access_token}` },
      cache: "no-store",
    });
    if (!ur.ok) throw new Error("Não foi possível obter seus dados do Google.");
    const uj = (await ur.json()) as { email?: string; name?: string; given_name?: string; picture?: string };
    const email = String(uj.email ?? "").trim().toLowerCase();
    if (!email) throw new Error("Sua conta Google não informou um e-mail.");
    const nome = String(uj.name ?? uj.given_name ?? email.split("@")[0]).trim();
    return { nome, email, foto: uj.picture ? String(uj.picture) : undefined };
  }

  const tenant = ("tenant" in c && c.tenant) || "common";
  const body = new URLSearchParams({
    code,
    client_id: c.clientId,
    client_secret: c.clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
    scope: "openid profile email User.Read",
  });

  const tr = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
  });
  if (!tr.ok) throw new Error("Não foi possível validar sua conta Microsoft.");
  const tj = (await tr.json()) as { access_token?: string; id_token?: string };
  const claims = decodificarJwtPayload(tj.id_token);

  let email = String(claims?.email ?? claims?.preferred_username ?? "").trim().toLowerCase();
  let nome = String(claims?.name ?? "").trim();

  if (tj.access_token && (!email || !nome)) {
    try {
      const gr = await fetch("https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName", {
        headers: { Authorization: `Bearer ${tj.access_token}` },
        cache: "no-store",
      });
      if (gr.ok) {
        const gj = (await gr.json()) as { displayName?: string; mail?: string; userPrincipalName?: string };
        if (!email) email = String(gj.mail ?? gj.userPrincipalName ?? "").trim().toLowerCase();
        if (!nome) nome = String(gj.displayName ?? "").trim();
      }
    } catch {
      /* segue com os dados do id_token */
    }
  }

  if (!email || !email.includes("@")) {
    throw new Error("Sua conta Microsoft não informou um e-mail válido.");
  }
  return { nome: nome || email.split("@")[0], email };
}
