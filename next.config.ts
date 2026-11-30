import type { NextConfig } from "next";

/**
 * Exportação estática (HTML/CSS/JS) para hospedagem PHP (Hostinger): `npm run build` gera a pasta `out/`.
 * A API (/api/...) é feita em PHP (public/api) e as rotas amigáveis ficam no public/.htaccess.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
