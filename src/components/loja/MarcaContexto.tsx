"use client";

import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { buscarLoja } from "@/lib/loja-viva";
import { MARCA_PADRAO, type Marca } from "@/lib/marca";

const Contexto = createContext<Marca>(MARCA_PADRAO);

/** Entrega a marca (lida do servidor no layout) para cabeçalho, rodapé e demais partes da loja. */
export function MarcaProvider({ marca, children }: { marca: Marca; children: ReactNode }) {
  // A página sai do build com a marca padrão; aqui entra a marca salva no painel
  const [atual, setAtual] = useState(marca);
  useEffect(() => {
    buscarLoja().then((d) => d?.marca && setAtual(d.marca));
  }, []);
  return <Contexto value={atual}>{children}</Contexto>;
}

export const useMarca = () => useContext(Contexto);
