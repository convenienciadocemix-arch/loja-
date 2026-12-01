"use client";

import { useSyncExternalStore } from "react";

/**
 * Instalação da loja como aplicativo (PWA): registra o service worker, guarda o convite de instalação
 * do Android/Chrome (beforeinstallprompt) e detecta iPhone (lá a instalação é pelo "Adicionar à Tela de Início").
 */
type ConviteInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Estado = { convite: ConviteInstalar | null; instalado: boolean; ios: boolean };

let estado: Estado = { convite: null, instalado: false, ios: false };
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());
let iniciado = false;

function iniciar() {
  if (iniciado || typeof window === "undefined") return;
  iniciado = true;
  const nativo = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  const standalone = nativo || matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  estado = { ...estado, instalado: standalone, ios: /iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone };
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    estado = { ...estado, convite: e as ConviteInstalar };
    avisar();
  });
  addEventListener("appinstalled", () => {
    estado = { ...estado, convite: null, instalado: true };
    avisar();
  });
  // Dentro do app nativo o próprio app cuida do offline; o service worker é só para o navegador
  if (!nativo && "serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
  avisar();
}

const SERVIDOR: Estado = { convite: null, instalado: false, ios: false };

export function useInstalarApp() {
  const e = useSyncExternalStore(
    (f) => {
      iniciar();
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => estado,
    () => SERVIDOR,
  );
  const instalar = async () => {
    if (!e.convite) return false;
    await e.convite.prompt();
    const r = await e.convite.userChoice;
    estado = { ...estado, convite: null, instalado: r.outcome === "accepted" };
    avisar();
    return r.outcome === "accepted";
  };
  return { podeInstalar: !!e.convite, ios: e.ios, instalado: e.instalado, instalar };
}
