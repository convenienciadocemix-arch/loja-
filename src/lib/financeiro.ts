/**
 * Gestão financeira da loja: despesas, equipe e simulações.
 * Nada é cadastrado automaticamente — o painel começa vazio e cresce com o que você informar.
 * Valores em centavos.
 */

export type NaturezaCusto = "fixa" | "variavel";
export type Periodicidade = "unica" | "mensal" | "bimestral" | "trimestral" | "semestral" | "anual";
export type StatusDespesa = "ativa" | "pausada" | "encerrada" | "prevista";
export type EscopoCusto = "loja-virtual" | "loja-fisica" | "equipe" | "marketing" | "tecnologia" | "geral";
export type FormaPagamentoFin = "pix" | "boleto" | "cartao" | "debito-auto" | "dinheiro" | "transferencia" | "outro";

/** Categorias sugeridas de CUSTOS DA LOJA VIRTUAL (só rótulos — nenhuma despesa é criada sozinha). */
export const CATS_LOJA_VIRTUAL: { id: string; nome: string }[] = [
  { id: "hospedagem", nome: "Hospedagem" },
  { id: "dominio", nome: "Domínio" },
  { id: "vps", nome: "Servidor VPS" },
  { id: "seguranca", nome: "Certificados e segurança" },
  { id: "plugins", nome: "Plugins e licenças" },
  { id: "sistemas", nome: "Sistemas e plataformas" },
  { id: "gateway", nome: "Gateway de pagamento" },
  { id: "taxas-transacao", nome: "Taxas de transação" },
  { id: "automacao", nome: "Ferramentas de automação" },
  { id: "email", nome: "Serviços de e-mail" },
  { id: "marketing", nome: "Marketing e publicidade" },
  { id: "manutencao", nome: "Manutenção técnica" },
  { id: "desenvolvimento", nome: "Desenvolvimento" },
  { id: "suporte", nome: "Suporte técnico" },
  { id: "internet", nome: "Internet" },
  { id: "outros-virtual", nome: "Outros custos da loja virtual" },
];

/** Outras categorias úteis (sem aluguel pré-cadastrado). */
export const CATS_GERAIS: { id: string; nome: string }[] = [
  { id: "internet-operacional", nome: "Internet (operacional)" },
  { id: "energia", nome: "Energia elétrica" },
  { id: "agua", nome: "Água" },
  { id: "telefone", nome: "Telefone" },
  { id: "insumos", nome: "Insumos e materiais" },
  { id: "estoque", nome: "Compra de estoque" },
  { id: "impostos", nome: "Impostos e taxas" },
  { id: "contabilidade", nome: "Contabilidade" },
  { id: "seguro", nome: "Seguros" },
  { id: "manutencao-fisica", nome: "Manutenção da loja física" },
  { id: "outros", nome: "Outros" },
];

export const PERIODICIDADE_NOME: Record<Periodicidade, string> = {
  unica: "Única",
  mensal: "Mensal",
  bimestral: "Bimestral",
  trimestral: "Trimestral",
  semestral: "Semestral",
  anual: "Anual",
};

export const FORMA_PAGAMENTO_NOME: Record<FormaPagamentoFin, string> = {
  pix: "Pix",
  boleto: "Boleto",
  cartao: "Cartão",
  "debito-auto": "Débito automático",
  dinheiro: "Dinheiro",
  transferencia: "Transferência",
  outro: "Outro",
};

export const ESCOPO_NOME: Record<EscopoCusto, string> = {
  "loja-virtual": "Loja virtual",
  "loja-fisica": "Loja física",
  equipe: "Equipe",
  marketing: "Marketing",
  tecnologia: "Tecnologia",
  geral: "Geral / operacional",
};

export type ReajusteDespesa = { em: string; valorAnterior: number; valorNovo: number; motivo?: string };

export type Despesa = {
  id: string;
  nome: string;
  valor: number;
  natureza: NaturezaCusto;
  periodicidade: Periodicidade;
  /** Dia do mês (1–28) para despesas recorrentes. */
  vencimentoDia?: number;
  /** Data ISO (YYYY-MM-DD) para despesa única ou próximo vencimento. */
  vencimentoData?: string;
  formaPagamento: FormaPagamentoFin;
  categoria: string;
  escopo: EscopoCusto;
  status: StatusDespesa;
  /** Ligar/desligar no fluxo de caixa sem apagar o cadastro. */
  ativo: boolean;
  parcelasTotal?: number;
  parcelasPagas?: number;
  reajustes: ReajusteDespesa[];
  notas?: string;
  criado: string;
  alterado: string;
};

export type RegimeContrato = "clt" | "pj" | "estagio" | "autonomo" | "outro";

export const REGIME_NOME: Record<RegimeContrato, string> = {
  clt: "CLT",
  pj: "PJ / MEI",
  estagio: "Estágio",
  autonomo: "Autônomo",
  outro: "Outro",
};

/** Cargo modelo: Operador de E-commerce (só o modelo; ninguém é contratado automaticamente). */
export const CARGO_ECOMMERCE = {
  id: "operador-ecommerce",
  nome: "Responsável pela Loja Virtual / Operador de E-commerce",
  responsabilidades: [
    "Cadastro de produtos",
    "Atualização de estoque",
    "Gestão de pedidos",
    "Atendimento ao cliente",
    "Acompanhamento de vendas",
    "Atualização de preços",
    "Organização da loja",
    "Acompanhamento de entregas",
  ],
} as const;

export type Funcionario = {
  id: string;
  nome: string;
  cargo: string;
  cargoModelo?: string;
  dataContratacao?: string;
  /** "simulado" = só planejamento; não entra como despesa real até virar ativo. */
  status: "ativo" | "simulado" | "desligado";
  salario: number;
  regime: RegimeContrato;
  /** Encargos informados por você (% sobre o salário). O sistema não presume valor. */
  encargosPercentual: number;
  beneficios: number;
  valeAlimentacao: number;
  valeTransporte: number;
  comissoes: number;
  bonificacoes: number;
  /** Provisão mensal de férias (centavos), se você cadastrar. */
  feriasMensal: number;
  /** Provisão mensal de 13º (centavos), se você cadastrar. */
  decimoTerceiroMensal: number;
  outros: number;
  responsabilidades: string[];
  notas?: string;
  criado: string;
  alterado: string;
};

export type Financeiro = {
  despesas: Despesa[];
  equipe: Funcionario[];
};

export function financeiroPadrao(): Financeiro {
  return { despesas: [], equipe: [] };
}

/** Converte valor cadastrado na periodicidade para estimativa mensal. */
export function mensalizar(valor: number, p: Periodicidade): number {
  switch (p) {
    case "unica":
      return 0;
    case "mensal":
      return valor;
    case "bimestral":
      return Math.round(valor / 2);
    case "trimestral":
      return Math.round(valor / 3);
    case "semestral":
      return Math.round(valor / 6);
    case "anual":
      return Math.round(valor / 12);
  }
}

export function custoMensalFuncionario(f: Funcionario): number {
  const encargos = Math.round((f.salario * (f.encargosPercentual || 0)) / 100);
  return f.salario + encargos + f.beneficios + f.valeAlimentacao + f.valeTransporte + f.comissoes + f.bonificacoes + f.feriasMensal + f.decimoTerceiroMensal + f.outros;
}

export function despesaNoFluxo(d: Despesa): boolean {
  return d.ativo && (d.status === "ativa" || d.status === "prevista");
}

/** Soma mensal das despesas ativas (sem equipe — equipe entra à parte pelos funcionários ativos). */
export function totalDespesasMensais(despesas: Despesa[], filtro?: (d: Despesa) => boolean): number {
  return despesas.filter((d) => despesaNoFluxo(d) && (!filtro || filtro(d))).reduce((s, d) => s + mensalizar(d.valor, d.periodicidade), 0);
}

export function totalEquipeMensal(equipe: Funcionario[], soAtivos = true): number {
  return equipe.filter((f) => (soAtivos ? f.status === "ativo" : f.status !== "desligado")).reduce((s, f) => s + custoMensalFuncionario(f), 0);
}

export type IndicadoresCusto = {
  lojaVirtual: number;
  lojaFisica: number;
  equipe: number;
  tecnologia: number;
  marketing: number;
  fixos: number;
  variaveis: number;
  operacao: number;
};

export function indicadores(fin: Financeiro): IndicadoresCusto {
  const desp = fin.despesas;
  const lojaVirtual = totalDespesasMensais(desp, (d) => d.escopo === "loja-virtual");
  const lojaFisica = totalDespesasMensais(desp, (d) => d.escopo === "loja-fisica");
  const tecnologia = totalDespesasMensais(desp, (d) => d.escopo === "tecnologia" || ["hospedagem", "dominio", "vps", "seguranca", "plugins", "sistemas", "gateway"].includes(d.categoria));
  const marketing = totalDespesasMensais(desp, (d) => d.escopo === "marketing" || d.categoria === "marketing");
  const fixos = totalDespesasMensais(desp, (d) => d.natureza === "fixa");
  const variaveis = totalDespesasMensais(desp, (d) => d.natureza === "variavel");
  const equipe = totalEquipeMensal(fin.equipe, true);
  const operacao = totalDespesasMensais(desp) + equipe;
  return { lojaVirtual, lojaFisica, equipe, tecnologia, marketing, fixos, variaveis, operacao };
}

/** Ponto de equilíbrio aproximado: despesas mensais / margem percentual (0–100). */
export function pontoEquilibrio(despesasMensais: number, margemPct: number): number {
  if (margemPct <= 0) return 0;
  return Math.round((despesasMensais * 100) / margemPct);
}

export function novaDespesa(): Despesa {
  const agora = new Date().toISOString();
  return {
    id: "",
    nome: "",
    valor: 0,
    natureza: "fixa",
    periodicidade: "mensal",
    vencimentoDia: 10,
    formaPagamento: "pix",
    categoria: "internet",
    escopo: "loja-virtual",
    status: "ativa",
    ativo: true,
    reajustes: [],
    criado: agora,
    alterado: agora,
  };
}

export function novoFuncionario(modeloEcommerce = false): Funcionario {
  const agora = new Date().toISOString();
  return {
    id: "",
    nome: "",
    cargo: modeloEcommerce ? CARGO_ECOMMERCE.nome : "",
    cargoModelo: modeloEcommerce ? CARGO_ECOMMERCE.id : undefined,
    status: "simulado",
    salario: 0,
    regime: "clt",
    encargosPercentual: 0,
    beneficios: 0,
    valeAlimentacao: 0,
    valeTransporte: 0,
    comissoes: 0,
    bonificacoes: 0,
    feriasMensal: 0,
    decimoTerceiroMensal: 0,
    outros: 0,
    responsabilidades: modeloEcommerce ? [...CARGO_ECOMMERCE.responsabilidades] : [],
    criado: agora,
    alterado: agora,
  };
}

export function nomeCategoria(id: string): string {
  return [...CATS_LOJA_VIRTUAL, ...CATS_GERAIS].find((c) => c.id === id)?.nome ?? id;
}
