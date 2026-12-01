import type { CapacitorConfig } from "@capacitor/cli";

/**
 * App da Conveniência Doce Mix.
 * O app abre a loja ao vivo (server.url): login, carrinho, checkout, Pix e pedidos são os mesmos do site, sem nenhuma
 * chave ou segredo dentro do app. A pasta www/ só tem a tela de "sem conexão", usada quando não há internet.
 */
const config: CapacitorConfig = {
  appId: "br.com.docemixconveniencia.app",
  appName: "Doce Mix",
  webDir: "www",
  server: {
    url: "https://docemixconveniencia.com.br/?origem=app",
    cleartext: false,
    // Só o domínio da loja abre dentro do app; WhatsApp, Instagram, Maps e outros abrem nos apps/navegador do celular
    allowNavigation: ["docemixconveniencia.com.br"],
    errorPath: "offline.html",
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#0b4fd1",
  },
  ios: {
    contentInset: "automatic",
    backgroundColor: "#0b4fd1",
    limitsNavigationsToAppBoundDomains: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#0b4fd1",
      showSpinner: false,
      androidScaleType: "CENTER_INSIDE",
    },
    StatusBar: {
      backgroundColor: "#0b4fd1",
      style: "DARK",
      overlaysWebView: false,
    },
  },
};

export default config;
