import { PRODUTOS_CONVENIENCIA } from "./catalogo-conveniencia";
import { PRODUTOS_FOFURA } from "./catalogo-fofura";
import { PRODUTOS_KELECK } from "./catalogo-keleck";
import { PRODUTOS_ROMANATO } from "./catalogo-romanato";
import { PRODUTOS_TORCIDA } from "./catalogo-torcida";

/**
 * Produtos de exemplo do modelo: aparecem só enquanto a loja não tem catálogo salvo, para mostrar
 * o layout completo. Exclua ou edite no painel (Produtos) e cadastre os produtos reais do cliente.
 * Preço `null` = sob consulta (orçamento).
 */
export type Produto = {
  slug: string;
  nome: string;
  descricao: string;
  /** Em centavos; null quando o preço é combinado pelo WhatsApp. */
  preco: number | null;
  precoPromo?: number;
  categoria: string;
  imagem: string;
  destaque?: boolean;
};

export const PRODUTOS: Produto[] = [
  ...PRODUTOS_CONVENIENCIA,
  ...PRODUTOS_FOFURA,
  ...PRODUTOS_TORCIDA,
  ...PRODUTOS_ROMANATO,
  ...PRODUTOS_KELECK,
];
