import type { Produto } from "./catalogo-inicial";

/**
 * Linha Roma Lovers (romanato.com.br/snacks), 70 g, com a foto real da embalagem.
 * Preços fictícios: R$ 2,30 cada e o Bacon R$ 4,00. Ajuste no painel, em Produtos.
 */
export const PRODUTOS_ROMANATO: Produto[] = [
  { slug: "roma-lovers-cebola-70g", nome: "Roma Lovers Cebola 70g", descricao: "Salgadinho de milho Roma Lovers (Romanato), sabor cebola. Embalagem de 70g.", preco: 230, categoria: "Roma Lovers", imagem: "/produtos/romanato/roma-lovers-cebola-70g.webp" },
  { slug: "roma-lovers-queijo-70g", nome: "Roma Lovers Queijo 70g", descricao: "Salgadinho de milho Roma Lovers (Romanato), sabor queijo. Embalagem de 70g.", preco: 230, categoria: "Roma Lovers", imagem: "/produtos/romanato/roma-lovers-queijo-70g.webp", destaque: true },
  { slug: "roma-lovers-presunto-70g", nome: "Roma Lovers Presunto 70g", descricao: "Salgadinho de milho Roma Lovers (Romanato), sabor presunto. Embalagem de 70g.", preco: 230, categoria: "Roma Lovers", imagem: "/produtos/romanato/roma-lovers-presunto-70g.webp" },
  { slug: "roma-lovers-bacon-70g", nome: "Roma Lovers Bacon 70g", descricao: "Salgadinho sabor bacon Roma Lovers (Romanato), crocante e defumado. Embalagem de 70g.", preco: 400, categoria: "Roma Lovers", imagem: "/produtos/romanato/romanato-bacon-70g.webp", destaque: true },
];
