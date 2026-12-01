import type { Metadata, Viewport } from "next";
import { Inter, Lobster, Nunito, Poppins, Source_Serif_4 } from "next/font/google";
import { AppNativo } from "@/components/loja/AppNativo";
import { AvisoPrivacidade } from "@/components/loja/AvisoPrivacidade";
import { MarcaProvider } from "@/components/loja/MarcaContexto";
import { lerMarca } from "@/lib/loja-dados";
import { faviconDe, previaDe } from "@/lib/marca";
import { jsonLd, siteJsonLd } from "@/lib/seo";
import { SITE } from "@/lib/site";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], weight: ["700", "800", "900"], variable: "--font-nunito", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["700"], variable: "--font-marca", display: "swap" });
// Fonte da logo Doce Mix (script arredondado, como o "Doce mix" da marca)
const lobster = Lobster({ subsets: ["latin"], weight: ["400"], variable: "--font-marca-prime", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serifa", display: "swap" });


export async function generateMetadata(): Promise<Metadata> {
  const m = await lerMarca();
  const previa = { url: previaDe(m), alt: `${m.nome}: ${m.descricao}` };
  const x = m.redes.x.match(/(?:x|twitter)\.com\/([\w]+)/i)?.[1];
  return {
    metadataBase: new URL(SITE.url),
    title: { default: m.nome, template: `%s | ${m.nome}` },
    description: m.descricao,
    icons: { icon: faviconDe(m), apple: "/app/apple-touch-icon.png" },
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: "Doce Mix", statusBarStyle: "default" },
    openGraph: { type: "website", locale: "pt_BR", siteName: m.nome, images: [previa] },
    twitter: { card: "summary_large_image", ...(x ? { site: `@${x}` } : {}), images: [previa] },
    robots: { index: true, follow: true, "max-image-preview": "large" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = { themeColor: "#0b4fd1", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const marca = await lerMarca();
  return (
    <html lang="pt-BR" className={`${nunito.variable} ${poppins.variable} ${lobster.variable} ${inter.variable} ${serif.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(siteJsonLd(marca))} />
        <MarcaProvider marca={marca}>
          {children}
          <AvisoPrivacidade />
          <AppNativo />
        </MarcaProvider>
      </body>
    </html>
  );
}
