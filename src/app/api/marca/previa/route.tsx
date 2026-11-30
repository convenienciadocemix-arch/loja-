import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { lerMarca } from "@/lib/loja-dados";

/** Imagem de prévia padrão (WhatsApp, Facebook, X) enquanto a loja não envia a própria: logo e descrição sobre o azul do tema. */
export async function GET(request: NextRequest) {
  const m = await lerMarca();
  let logo: string | null = null;
  if (m.logo.tipo === "imagem" && /\.(png|jpe?g)(\?|$)/i.test(m.logo.imagem)) {
    try {
      const r = await fetch(new URL(m.logo.imagem, request.url), { signal: AbortSignal.timeout(4000) });
      if (r.ok) logo = `data:${r.headers.get("content-type") ?? "image/png"};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
    } catch {
      /* sem a imagem: usa o nome em texto */
    }
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 36, padding: 80, background: "linear-gradient(135deg, #0a63c7 0%, #0142c2 55%, #06327a 100%)", color: "#fff", textAlign: "center" }}>
        {logo ? (
          <img src={logo} alt="" style={{ maxWidth: 760, maxHeight: 260, objectFit: "contain" }} />
        ) : (
          <div style={{ display: "flex", fontSize: 110, fontWeight: 900, letterSpacing: -2 }}>
            {m.logo.texto || m.nome}
            {m.logo.destaque && <span style={{ color: "#fe8900", fontStyle: "italic" }}>{m.logo.destaque}</span>}
          </div>
        )}
        <div style={{ display: "flex", maxWidth: 900, fontSize: 38, lineHeight: 1.3, color: "rgba(255,255,255,0.88)" }}>{m.descricao}</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=300" } },
  );
}
