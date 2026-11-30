"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import {
  EVENTO_CARRINHO,
  lerCarrinhoLocal,
  resolverItensCarrinho,
  salvarCarrinhoLocal,
} from "@/lib/carrinho-cliente";
import type { Vitrine } from "@/lib/loja-dados";
import type { LinhaCarrinho } from "@/lib/loja-tipos";
import { Cabecalho } from "./Cabecalho";
import { Rodape } from "./Rodape";

/** Moldura das páginas internas (/conta, /rastrear, /carrinho, /produtos e as institucionais) com o mesmo cabeçalho e rodapé da loja. */
export function MolduraPagina({ children, inicial }: { children: ReactNode | ((v: Vitrine | null) => ReactNode); inicial?: Vitrine }) {
  const router = useRouter();
  const [v, setV] = useState<Vitrine | null>(inicial ?? null);
  const [linhas, setLinhas] = useState<LinhaCarrinho[]>([]);

  const recarregarCarrinho = useCallback(() => {
    setLinhas(lerCarrinhoLocal());
  }, []);

  useEffect(() => {
    if (!inicial)
      fetch("/api/loja", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setV(d))
        .catch(() => {});
    recarregarCarrinho();
    window.addEventListener(EVENTO_CARRINHO, recarregarCarrinho);
    window.addEventListener("storage", recarregarCarrinho);
    return () => {
      window.removeEventListener(EVENTO_CARRINHO, recarregarCarrinho);
      window.removeEventListener("storage", recarregarCarrinho);
    };
  }, [recarregarCarrinho]);

  const itensCarrinho = useMemo(() => resolverItensCarrinho(v, linhas), [v, linhas]);
  const qtd = linhas.reduce((s, l) => s + l.qtd, 0);
  const total = useMemo(
    () => itensCarrinho.reduce((s, it) => s + (it.preco ?? 0) * it.qtd, 0),
    [itensCarrinho],
  );

  const removerDoCarrinho = useCallback((produtoId: string, variacaoId?: string) => {
    setLinhas((prev) => {
      const prox = prev.filter((x) => !(x.produtoId === produtoId && x.variacaoId === variacaoId));
      salvarCarrinhoLocal(prox);
      return prox;
    });
  }, []);

  return (
    <div className="lj-pagina-shell">
      <Cabecalho
        v={v}
        cat=""
        naHome={false}
        qtd={qtd}
        total={total}
        itensCarrinho={itensCarrinho}
        removerDoCarrinho={removerDoCarrinho}
        buscar={(texto) => {
          const q = texto.trim();
          router.push(q ? `/produtos?busca=${encodeURIComponent(q)}` : "/produtos");
        }}
        abrirCarrinho={() => router.push("/carrinho")}
      />

      <main className="lj-sub-main">
        <div className="max-w-site">{typeof children === "function" ? children(v) : children}</div>
      </main>

      <Rodape v={v} />
    </div>
  );
}
