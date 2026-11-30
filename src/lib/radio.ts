"use client";

import { useEffect, useState } from "react";

export type StatusRadio = "parado" | "conectando" | "tocando";

// Reprodutor único do áudio ao vivo (ligado em Marca e rodapé); mantém o som contínuo ao navegar entre páginas
let audioRadio: HTMLAudioElement | null = null;
function obterAudioRadio(): HTMLAudioElement {
  if (!audioRadio) {
    audioRadio = new Audio();
    audioRadio.preload = "none";
  }
  return audioRadio;
}

/** Estado e botão de tocar/pausar do áudio ao vivo; todos os botões da tela compartilham o mesmo áudio. */
export function useRadioAoVivo(stream: string) {
  const [status, setStatus] = useState<StatusRadio>("parado");

  useEffect(() => {
    const audio = obterAudioRadio();
    const sincronizar = () => setStatus(audio.paused ? "parado" : audio.readyState < 2 ? "conectando" : "tocando");
    const aoPlay = () => setStatus("tocando");
    const aoEsperar = () => setStatus("conectando");
    const aoPausar = () => setStatus("parado");
    sincronizar();
    const eventos: [string, () => void][] = [
      ["playing", aoPlay],
      ["waiting", aoEsperar],
      ["play", aoEsperar],
      ["pause", aoPausar],
      ["ended", aoPausar],
      ["error", aoPausar],
    ];
    for (const [e, f] of eventos) audio.addEventListener(e, f);
    return () => {
      for (const [e, f] of eventos) audio.removeEventListener(e, f);
    };
  }, []);

  function alternar() {
    const audio = obterAudioRadio();
    if (!audio.paused || status === "conectando") {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      setStatus("parado");
      return;
    }
    if (!stream) return;
    setStatus("conectando");
    audio.src = `${stream}${stream.includes("?") ? "&" : "?"}t=${Date.now()}`;
    audio.play().catch(() => setStatus("parado"));
  }

  return { status, alternar };
}
