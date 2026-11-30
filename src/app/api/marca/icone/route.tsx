import { ImageResponse } from "next/og";
import { lerMarca } from "@/lib/loja-dados";

/** Favicon padrão enquanto a loja não envia o próprio: a inicial do nome da loja nas cores do tema. */
export async function GET() {
  const m = await lerMarca();
  const inicial = (m.logo.texto || m.nome).trim().charAt(0).toUpperCase() || "L";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 56, background: "linear-gradient(135deg, #1a7fe0, #0052b4)", color: "#fff", fontSize: 170, fontWeight: 800 }}>
        {inicial}
        <div style={{ position: "absolute", right: 38, bottom: 40, width: 44, height: 44, borderRadius: 22, background: "#fcce0e" }} />
      </div>
    ),
    { width: 256, height: 256, headers: { "Cache-Control": "public, max-age=300" } },
  );
}
