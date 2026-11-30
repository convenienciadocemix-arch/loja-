"use client";

import { createContext, type ReactNode, useContext } from "react";
import { MARCA_PADRAO, type Marca } from "@/lib/marca";

const Contexto = createContext<Marca>(MARCA_PADRAO);

/** Entrega a marca (lida do servidor no layout) para cabeçalho, rodapé e demais partes da loja. */
export function MarcaProvider({ marca, children }: { marca: Marca; children: ReactNode }) {
  return <Contexto value={marca}>{children}</Contexto>;
}

export const useMarca = () => useContext(Contexto);
