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

/** As categorias da loja, na ordem do menu. */
export const CATEGORIAS = ["Sorvetes", "Doces", "Balas", "Bebidas", "Chocolates", "Salgadinhos", "Pastilhas", "Chicletes", "Mercearia"];

/** Categoria de origem de cada linha de produtos → categoria da loja. */
const PARA: Record<string, string> = {
  Açaí: "Sorvetes", Gelinho: "Sorvetes", Sorvetes: "Sorvetes",
  "Doces caseiros": "Doces", "Doce de leite": "Doces",
  "Balas e doces": "Balas",
  Bombons: "Chocolates", Chocolates: "Chocolates",
  Bebidas: "Bebidas",
  Fofura: "Salgadinhos", Torcida: "Salgadinhos", "Roma Lovers": "Salgadinhos", Salgadinhos: "Salgadinhos", "Snacks de trigo": "Salgadinhos",
  Batatas: "Salgadinhos", Pururucas: "Salgadinhos", "Snacks proteicos": "Salgadinhos", Amendoins: "Salgadinhos", "Castanhas e tortilhas": "Salgadinhos",
  Chicletes: "Chicletes", Pipocas: "Salgadinhos",
  Biscoitos: "Mercearia", Lámen: "Mercearia", Mercearia: "Mercearia", Balas: "Balas", Doces: "Doces", Pastilhas: "Pastilhas",
};
const categoriaDa = (p: Produto) => (p.slug.startsWith("mentos-") || p.slug.startsWith("pastilha-") ? "Pastilhas" : PARA[p.categoria] ?? "Mercearia");

const TODOS: Produto[] = [
  ...PRODUTOS_CONVENIENCIA,
  ...PRODUTOS_FOFURA,
  ...PRODUTOS_TORCIDA,
  ...PRODUTOS_ROMANATO,
  ...PRODUTOS_KELECK,
];

export const PRODUTOS: Produto[] = TODOS.map((p) => ({ ...p, categoria: categoriaDa(p) }));
