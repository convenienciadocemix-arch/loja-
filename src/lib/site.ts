/** Endereço público da loja (NEXT_PUBLIC_SITE_URL). Nome, contatos e redes ficam na marca (src/lib/marca.ts). */
export const SITE = {
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001").replace(/\/$/, ""),
};
