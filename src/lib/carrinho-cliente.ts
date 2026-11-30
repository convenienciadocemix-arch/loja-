import type { Vitrine } from "@/lib/loja-dados";
import { type LinhaCarrinho, precoAtual } from "@/lib/loja-tipos";

export const CHAVE_CARRINHO = "cc-carrinho-v2";
export const CHAVE_DADOS_CLIENTE = "cc-loja-cliente";
export const EVENTO_CARRINHO = "cc-carrinho-atualizado";

export type ItemMiniCarrinho = {
  produtoId: string;
  variacaoId?: string;
  slug: string;
  nome: string;
  detalhe?: string;
  sku?: string;
  qtd: number;
  preco: number | null;
  precoOriginal: number | null;
  imagem?: string;
};

export function lerCarrinhoLocal(): LinhaCarrinho[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CHAVE_CARRINHO) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((x) => x && typeof x.produtoId === "string" && Number(x.qtd) > 0);
  } catch {
    return [];
  }
}

export function salvarCarrinhoLocal(linhas: LinhaCarrinho[]) {
  const limpo = linhas.filter((x) => x.qtd > 0);
  try {
    localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(limpo));
    window.dispatchEvent(new Event(EVENTO_CARRINHO));
  } catch {
    /* navegação privada */
  }
}

export function resolverItensCarrinho(v: Vitrine | null, linhas: LinhaCarrinho[]): ItemMiniCarrinho[] {
  if (!v) return [];
  const res: ItemMiniCarrinho[] = [];
  for (const l of linhas) {
    if (l.qtd < 1) continue;
    const p = v.produtos.find((x) => x.id === l.produtoId);
    if (!p) continue;
    const va = l.variacaoId ? p.variacoes.find((x) => x.id === l.variacaoId) : undefined;
    const base = va ? { preco: va.preco ?? p.preco, precoPromo: va.precoPromo ?? null } : p;
    const preco = precoAtual(base);
    res.push({
      produtoId: p.id,
      variacaoId: va?.id,
      slug: p.slug,
      nome: p.nome,
      detalhe: va ? Object.entries(va.atributos).map(([k, val]) => `${k}: ${val}`).join(", ") : undefined,
      qtd: l.qtd,
      preco,
      precoOriginal: base.preco,
      imagem: p.imagens[0],
    });
  }
  return res;
}
