"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

/** Lista de produtos: grade no computador; no celular vira trilho horizontal (um produto por vez) com setas e bolinhas. */
export function Trilho({ className, children, rotulo = "Produtos" }: { className: string; children: ReactNode; rotulo?: string }) {
  const lista = useRef<HTMLUListElement>(null);
  const total = Children.count(children);
  const [atual, setAtual] = useState(0);

  useEffect(() => {
    const ul = lista.current;
    if (!ul) return;
    const medir = () => {
      const item = ul.firstElementChild as HTMLElement | null;
      if (!item) return;
      const passo = item.offsetWidth + parseFloat(getComputedStyle(ul).columnGap || "0");
      const fim = ul.scrollLeft + ul.clientWidth >= ul.scrollWidth - 4;
      setAtual(fim ? total - 1 : Math.round(ul.scrollLeft / passo));
    };
    ul.addEventListener("scroll", medir, { passive: true });
    return () => ul.removeEventListener("scroll", medir);
  }, [total]);

  const ir = (i: number) => {
    const ul = lista.current;
    const alvo = ul?.children[Math.max(0, Math.min(total - 1, i))] as HTMLElement | undefined;
    if (ul && alvo) ul.scrollTo({ left: alvo.offsetLeft - parseFloat(getComputedStyle(ul).paddingLeft || "0"), behavior: "smooth" });
  };

  return (
    <div className="tr">
      <ul ref={lista} className={`${className} tr-lista`}>
        {children}
      </ul>
      {total > 1 && (
        <div className="tr-ctrl" aria-label={`${rotulo}: navegação`}>
          <button type="button" aria-label="Produto anterior" disabled={atual === 0} onClick={() => ir(atual - 1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
          </button>
          <span className="tr-pontos" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <i key={i} className={i === atual ? "on" : Math.abs(i - atual) > 2 ? "longe" : undefined} />
            ))}
          </span>
          <button type="button" aria-label="Próximo produto" disabled={atual >= total - 1} onClick={() => ir(atual + 1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
