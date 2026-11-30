import type { Produto } from "./catalogo-inicial";

/**
 * Linha Fofura (Elma Chips): cada sabor e tamanho é um produto. Imagens são ilustrações da loja.
 * Preços fictícios (média de R$ 4,50): ajuste no painel, em Produtos.
 */
export const PRODUTOS_FOFURA: Produto[] = [
  { slug: "fofura-queijo-45g", nome: "Fofura Queijo 45g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com sabor marcante de queijo. Embalagem de 45g.", preco: 350, categoria: "Fofura", imagem: "/produtos/fofura/fofura-queijo-45g.svg" },
  { slug: "fofura-queijo-90g", nome: "Fofura Queijo 90g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com sabor marcante de queijo. Embalagem de 90g.", preco: 550, categoria: "Fofura", imagem: "/produtos/fofura/fofura-queijo-90g.svg", destaque: true },
  { slug: "fofura-presunto-45g", nome: "Fofura Presunto 45g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com sabor de presunto defumado. Embalagem de 45g.", preco: 350, categoria: "Fofura", imagem: "/produtos/fofura/fofura-presunto-45g.svg" },
  { slug: "fofura-presunto-90g", nome: "Fofura Presunto 90g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com sabor de presunto defumado. Embalagem de 90g.", preco: 550, categoria: "Fofura", imagem: "/produtos/fofura/fofura-presunto-90g.svg" },
  { slug: "fofura-churrasco-45g", nome: "Fofura Churrasco 45g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com tempero de churrasco. Embalagem de 45g.", preco: 350, categoria: "Fofura", imagem: "/produtos/fofura/fofura-churrasco-45g.svg" },
  { slug: "fofura-churrasco-90g", nome: "Fofura Churrasco 90g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com tempero de churrasco. Embalagem de 90g.", preco: 550, categoria: "Fofura", imagem: "/produtos/fofura/fofura-churrasco-90g.svg" },
  { slug: "fofura-cebola-45g", nome: "Fofura Cebola 45g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com aroma de cebola com ervas. Embalagem de 45g.", preco: 350, categoria: "Fofura", imagem: "/produtos/fofura/fofura-cebola-45g.svg" },
  { slug: "fofura-cebola-90g", nome: "Fofura Cebola 90g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com aroma de cebola com ervas. Embalagem de 90g.", preco: 550, categoria: "Fofura", imagem: "/produtos/fofura/fofura-cebola-90g.svg" },
  { slug: "fofura-mix-45g", nome: "Fofura Mix 45g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com os quatro sabores (queijo, presunto, churrasco e cebola) num só pacote. Embalagem de 45g.", preco: 350, categoria: "Fofura", imagem: "/produtos/fofura/fofura-mix-45g.svg" },
  { slug: "fofura-mix-90g", nome: "Fofura Mix 90g", descricao: "Salgadinho de milho Fofura (Elma Chips), leve e crocante, com os quatro sabores (queijo, presunto, churrasco e cebola) num só pacote. Embalagem de 90g.", preco: 550, categoria: "Fofura", imagem: "/produtos/fofura/fofura-mix-90g.svg", destaque: true },
];
