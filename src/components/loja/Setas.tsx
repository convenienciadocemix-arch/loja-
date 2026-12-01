"use client";

import { type RefObject, useCallback, useEffect, useState } from "react";

/** Setas de rolagem horizontal (canto superior direito) para uma lista com overflow-x. */
export function Setas({ alvo, rotulo }: { alvo: RefObject<HTMLElement | null>; rotulo: string }) {
  const [pos, setPos] = useState({ ini: true, fim: false });
  const medir = useCallback(() => {
    const el = alvo.current;
    if (el) setPos({ ini: el.scrollLeft <= 4, fim: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, [alvo]);
  useEffect(() => {
    const el = alvo.current;
    medir();
    el?.addEventListener("scroll", medir, { passive: true });
    addEventListener("resize", medir);
    return () => {
      el?.removeEventListener("scroll", medir);
      removeEventListener("resize", medir);
    };
  }, [alvo, medir]);
  const rolar = (dir: 1 | -1) => alvo.current?.scrollBy({ left: dir * alvo.current.clientWidth * 0.85, behavior: "smooth" });
  if (pos.ini && pos.fim) return null;
  return (
    <div className="pf-setas">
      <button type="button" aria-label={`Voltar em ${rotulo}`} disabled={pos.ini} onClick={() => rolar(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <button type="button" aria-label={`Avançar em ${rotulo}`} disabled={pos.fim} onClick={() => rolar(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>
  );
}
