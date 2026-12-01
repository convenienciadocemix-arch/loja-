"use client";

import { useEffect, useState } from "react";
import { useInstalarApp } from "@/lib/app-instalar";

const ICONE = {
  baixar: "M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14",
  compartilhar: "M12 3.5v11M8 7.5l4-4 4 4M6.5 11H5.5a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5h-1",
  mais: "M12 6v12M6 12h12",
  fechar: "M6 6l12 12M18 6 6 18",
};

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Passo a passo do iPhone (Safari não tem botão automático de instalar). */
function PassosIphone() {
  return (
    <ol className="ia-passos">
      <li>
        Toque em <b>Compartilhar</b> <Icone d={ICONE.compartilhar} /> na barra do Safari
      </li>
      <li>
        Escolha <b>Adicionar à Tela de Início</b> <Icone d={ICONE.mais} />
      </li>
      <li>
        Toque em <b>Adicionar</b>: o ícone da Doce Mix aparece no seu celular
      </li>
    </ol>
  );
}

/** Cartão "Baixe o app" do menu lateral. Some quando a loja já está instalada ou o navegador não permite instalar. */
export function CartaoInstalar() {
  const { podeInstalar, ios, instalado, instalar } = useInstalarApp();
  const [passos, setPassos] = useState(false);
  if (instalado || (!podeInstalar && !ios)) return null;
  return (
    <div className="ia-cartao">
      <img src="/app/icone-192.png" alt="" width={48} height={48} />
      <div>
        <b>Baixe o app da Doce Mix</b>
        <small>Abra a loja direto da tela do celular, como um aplicativo.</small>
      </div>
      {podeInstalar ? (
        <button type="button" onClick={instalar}>
          <Icone d={ICONE.baixar} />
          Instalar
        </button>
      ) : (
        <button type="button" onClick={() => setPassos((p) => !p)} aria-expanded={passos}>
          <Icone d={ICONE.baixar} />
          Como instalar
        </button>
      )}
      {passos && <PassosIphone />}
    </div>
  );
}

const CHAVE = "dm-instalar-fechado";

/** Convite flutuante (só celular), uma vez a cada 7 dias, acima da barra de navegação. */
export function AvisoInstalar() {
  const { podeInstalar, ios, instalado, instalar } = useInstalarApp();
  const [visivel, setVisivel] = useState(false);
  const [passos, setPassos] = useState(false);
  useEffect(() => {
    if (instalado || (!podeInstalar && !ios)) return;
    try {
      const em = Number(localStorage.getItem(CHAVE) ?? 0);
      if (Date.now() - em < 7 * 864e5) return;
    } catch {
      /* sem localStorage: mostra */
    }
    const t = setTimeout(() => setVisivel(true), 6000);
    return () => clearTimeout(t);
  }, [instalado, podeInstalar, ios]);
  if (!visivel || instalado) return null;
  const fechar = () => {
    setVisivel(false);
    try {
      localStorage.setItem(CHAVE, String(Date.now()));
    } catch {
      /* ignora */
    }
  };
  return (
    <div className="ia-aviso" role="dialog" aria-label="Instalar o app da Doce Mix">
      <img src="/app/icone-192.png" alt="" width={44} height={44} />
      <div className="ia-aviso-txt">
        <b>Doce Mix no seu celular</b>
        <small>Compre em 2 toques e retire na loja.</small>
      </div>
      {podeInstalar ? (
        <button type="button" className="ia-aviso-btn" onClick={() => instalar().then(fechar)}>
          Instalar
        </button>
      ) : (
        <button type="button" className="ia-aviso-btn" onClick={() => setPassos((p) => !p)}>
          Como?
        </button>
      )}
      <button type="button" className="ia-aviso-x" aria-label="Fechar" onClick={fechar}>
        <Icone d={ICONE.fechar} />
      </button>
      {passos && <PassosIphone />}
    </div>
  );
}
