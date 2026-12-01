"use client";

import { useSyncExternalStore } from "react";

const CHAVE = "loja-privacidade";
const MUDOU = "loja-privacidade-mudou";

function assinar(avisar: () => void) {
  window.addEventListener(MUDOU, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(MUDOU, avisar);
    window.removeEventListener("storage", avisar);
  };
}

/**
 * Aviso de privacidade (LGPD). A loja só usa o que é necessário para funcionar (login e carrinho), que não depende de aceite;
 * por isso o aviso informa e tem só "Entendi". Se um dia entrar análise de visitas ou publicidade, aqui passa a ter "Recusar".
 */
export function AvisoPrivacidade() {
  const visto = useSyncExternalStore(assinar, () => localStorage.getItem(CHAVE) !== null, () => true);
  if (visto) return null;
  const entendi = () => {
    try {
      localStorage.setItem(CHAVE, new Date().toISOString());
    } catch {}
    window.dispatchEvent(new Event(MUDOU));
  };
  return (
    <section className="lp-aviso" role="dialog" aria-modal="false" aria-labelledby="lp-aviso-titulo" aria-describedby="lp-aviso-texto">
      <h2 id="lp-aviso-titulo">Sua privacidade</h2>
      <p id="lp-aviso-texto">
        Esta loja usa apenas o necessário para funcionar: o login da sua conta e o carrinho de compras guardado no seu aparelho.{" "}
        <strong>Não usamos cookies de publicidade nem de rastreamento</strong> e não vendemos seus dados.
      </p>
      <div className="lp-aviso-acoes">
        <button type="button" onClick={entendi}>
          Entendi
        </button>
        <a href="/politica-de-privacidade/#cookies">Política de privacidade</a>
      </div>
    </section>
  );
}
