"use client";

import { useState } from "react";
import { compartilhar } from "@/lib/app-nativo";

/** Botão "Compartilhar" do produto (app: janela nativa; celular: compartilhamento do sistema; computador: copia o link). */
export function BotaoCompartilhar({ titulo, texto }: { titulo: string; texto?: string }) {
  const [aviso, setAviso] = useState("");
  return (
    <button
      type="button"
      className="pp-compartilhar"
      onClick={async () => {
        const r = await compartilhar({ title: titulo, text: texto, url: location.href.split("?")[0] });
        if (r === "copiado") {
          setAviso("Link copiado!");
          setTimeout(() => setAviso(""), 2200);
        }
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3.5v11M8 7.5l4-4 4 4M6.5 11H5.5a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5h-1" />
      </svg>
      {aviso || "Compartilhar"}
    </button>
  );
}
