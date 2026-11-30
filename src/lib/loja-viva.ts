import type { Vitrine } from "@/lib/loja-dados";
import type { Marca } from "@/lib/marca";

/** Resposta de /api/loja (PHP): vitrine pública e a marca atual, como salvas no painel. */
export type LojaViva = Vitrine & { marca?: Marca };

let promessa: Promise<LojaViva | null> | null = null;

/**
 * Dados ao vivo da loja, buscados uma vez por página e compartilhados (cabeçalho, vitrine, rodapé e marca).
 * As páginas saem do build com os dados padrão; isto troca pelo que está salvo no servidor.
 */
export function buscarLoja(): Promise<LojaViva | null> {
  promessa ??= fetch("/api/loja", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<LojaViva>) : null))
    .catch(() => null);
  return promessa;
}
