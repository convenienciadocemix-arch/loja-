"use client";

/**
 * Integração com o app Android/iOS (Capacitor, pasta mobile-build/). Só age quando a loja está aberta DENTRO do app:
 * no navegador, nada muda. Usa a ponte que o Capacitor injeta (window.Capacitor), sem dependência no site.
 */
type Plugins = {
  App?: { addListener: (ev: string, fn: (e: { canGoBack: boolean }) => void) => unknown; exitApp: () => void };
  Browser?: { open: (o: { url: string }) => Promise<void> };
  AppLauncher?: { openUrl: (o: { url: string }) => Promise<{ completed: boolean }> };
  Share?: { share: (o: { title?: string; text?: string; url?: string; dialogTitle?: string }) => Promise<unknown> };
};
type Cap = { isNativePlatform?: () => boolean; Plugins?: Plugins };

const cap = (): Cap | undefined => (typeof window === "undefined" ? undefined : (window as unknown as { Capacitor?: Cap }).Capacitor);
export const ehAppNativo = () => !!cap()?.isNativePlatform?.();

/** Apps do celular (WhatsApp, Instagram, mapas, telefone) abrem no app; o resto no navegador do sistema. */
async function abrirFora(url: string) {
  const p = cap()?.Plugins;
  const deApp = /^(tel:|mailto:|https:\/\/(wa\.me|api\.whatsapp\.com|www\.instagram\.com|instagram\.com|maps\.google\.|www\.google\.com\/maps))/i.test(url);
  try {
    if (deApp && p?.AppLauncher) {
      const r = await p.AppLauncher.openUrl({ url });
      if (r?.completed) return;
    }
    if (p?.Browser && /^https?:/i.test(url)) return void (await p.Browser.open({ url }));
  } catch {
    /* cai no padrão abaixo */
  }
  location.href = url;
}

let iniciado = false;
/** Liga os recursos nativos (uma vez por página). */
export function iniciarAppNativo() {
  if (iniciado || !ehAppNativo()) return;
  iniciado = true;
  document.documentElement.classList.add("app-nativo");
  const p = cap()?.Plugins;

  // Links para fora da loja: abrem nos apps / navegador do celular, nunca presos dentro do app
  document.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.href;
      const externo = /^(tel:|mailto:)/i.test(href) || (/^https?:/i.test(href) && new URL(href).host !== location.host);
      if (!externo) return;
      e.preventDefault();
      void abrirFora(href);
    },
    true,
  );

  // Botão voltar do Android: volta uma página; na primeira tela, fecha o app
  p?.App?.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack || history.length > 1) history.back();
    else p.App?.exitApp();
  });
}

/** Compartilhar (app: janela nativa; navegador: Web Share; senão copia o link). Devolve o que aconteceu. */
export async function compartilhar(d: { title: string; text?: string; url: string }): Promise<"compartilhado" | "copiado" | "erro"> {
  try {
    const p = cap()?.Plugins;
    if (ehAppNativo() && p?.Share) {
      await p.Share.share({ ...d, dialogTitle: "Compartilhar" });
      return "compartilhado";
    }
    if (navigator.share) {
      await navigator.share(d);
      return "compartilhado";
    }
    await navigator.clipboard.writeText(d.url);
    return "copiado";
  } catch {
    return "erro";
  }
}
