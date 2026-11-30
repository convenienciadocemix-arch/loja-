import type { Produto } from "./catalogo-inicial";

/**
 * Linha Fofura (Lucky / Elma Chips): cada sabor e tamanho é um produto, com a foto real da embalagem.
 * Preços fictícios: 47 g R$ 3,59 e 90 g R$ 5,29 (média de R$ 4,52). Ajuste no painel, em Produtos.
 */
export const PRODUTOS_FOFURA: Produto[] = [
  { slug: "fofura-queijo-47g", nome: "Fofura Queijo 47g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor queijo. Embalagem de 47g.", preco: 359, categoria: "Fofura", imagem: "/produtos/fofura/fofura-queijo-47g.webp" },
  { slug: "fofura-queijo-90g", nome: "Fofura Queijo 90g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor queijo. Embalagem de 90g.", preco: 529, categoria: "Fofura", imagem: "/produtos/fofura/fofura-queijo-90g.webp", destaque: true },
  { slug: "fofura-presunto-47g", nome: "Fofura Presunto 47g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor presunto. Embalagem de 47g.", preco: 359, categoria: "Fofura", imagem: "/produtos/fofura/fofura-presunto-47g.webp" },
  { slug: "fofura-presunto-90g", nome: "Fofura Presunto 90g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor presunto. Embalagem de 90g.", preco: 529, categoria: "Fofura", imagem: "/produtos/fofura/fofura-presunto-90g.webp" },
  { slug: "fofura-churrasco-47g", nome: "Fofura Churrasco 47g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor churrasco. Embalagem de 47g.", preco: 359, categoria: "Fofura", imagem: "/produtos/fofura/fofura-churrasco-47g.webp" },
  { slug: "fofura-churrasco-90g", nome: "Fofura Churrasco 90g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor churrasco. Embalagem de 90g.", preco: 529, categoria: "Fofura", imagem: "/produtos/fofura/fofura-churrasco-90g.webp" },
  { slug: "fofura-cebola-47g", nome: "Fofura Cebola 47g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor cebola. Embalagem de 47g.", preco: 359, categoria: "Fofura", imagem: "/produtos/fofura/fofura-cebola-47g.webp" },
  { slug: "fofura-cebola-90g", nome: "Fofura Cebola 90g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor cebola. Embalagem de 90g.", preco: 529, categoria: "Fofura", imagem: "/produtos/fofura/fofura-cebola-90g.webp" },
  { slug: "fofura-requeijao-47g", nome: "Fofura Requeijão 47g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor requeijão. Embalagem de 47g.", preco: 359, categoria: "Fofura", imagem: "/produtos/fofura/fofura-requeijao-47g.webp" },
  { slug: "fofura-requeijao-90g", nome: "Fofura Requeijão 90g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor requeijão. Embalagem de 90g.", preco: 529, categoria: "Fofura", imagem: "/produtos/fofura/fofura-requeijao-90g.webp" },
  { slug: "fofura-mix-90g", nome: "Fofura Mix 90g", descricao: "Salgadinho de milho assado Fofura (Lucky / Elma Chips), sabor mix (queijo, presunto, churrasco e cebola juntos). Embalagem de 90g.", preco: 529, categoria: "Fofura", imagem: "/produtos/fofura/fofura-mix-90g.webp", destaque: true },
];
