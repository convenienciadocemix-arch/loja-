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

const DESCRICAO = "Produto de exemplo do modelo de loja. Troque o nome, as fotos, o preço e esta descrição no painel, em Produtos.";

export const PRODUTOS: Produto[] = [
  { slug: "produto-exemplo-1", nome: "Produto de exemplo 1", descricao: DESCRICAO, preco: 8990, precoPromo: 6990, categoria: "Novidades", imagem: "/modelo/exemplo-1.svg", destaque: true },
  { slug: "produto-exemplo-2", nome: "Produto de exemplo 2", descricao: DESCRICAO, preco: 4990, categoria: "Novidades", imagem: "/modelo/exemplo-2.svg", destaque: true },
  { slug: "produto-exemplo-3", nome: "Produto de exemplo 3", descricao: DESCRICAO, preco: 12990, precoPromo: 9990, categoria: "Presentes", imagem: "/modelo/exemplo-3.svg", destaque: true },
  { slug: "produto-exemplo-4", nome: "Produto de exemplo 4", descricao: DESCRICAO, preco: 3590, categoria: "Presentes", imagem: "/modelo/exemplo-4.svg" },
  { slug: "produto-exemplo-5", nome: "Produto de exemplo 5", descricao: DESCRICAO, preco: 15990, categoria: "Kits", imagem: "/modelo/exemplo-1.svg", destaque: true },
  { slug: "produto-exemplo-6", nome: "Produto de exemplo 6", descricao: DESCRICAO, preco: 2490, precoPromo: 1990, categoria: "Kits", imagem: "/modelo/exemplo-2.svg" },
  { slug: "produto-exemplo-7", nome: "Produto de exemplo 7", descricao: DESCRICAO, preco: 6490, categoria: "Novidades", imagem: "/modelo/exemplo-3.svg" },
  { slug: "produto-exemplo-8", nome: "Produto sob consulta", descricao: "Exemplo de produto com preço combinado pelo WhatsApp (orçamento).", preco: null, categoria: "Kits", imagem: "/modelo/exemplo-4.svg" },
];
