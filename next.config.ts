import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:caminho*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] },
      // Painel e API nunca em cache
      { source: "/admin/:caminho*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
  // Endereços antigos do portal: /loja e /admin/loja
  async redirects() {
    return [
      { source: "/loja", destination: "/", permanent: true },
      { source: "/admin/loja", destination: "/admin", permanent: true },
    ];
  },
};

export default nextConfig;
