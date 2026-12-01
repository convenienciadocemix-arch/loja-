/**
 * MEI / CNPJ / notas fiscais do painel.
 * Consulta pública (BrasilAPI) + calendário DAS e rascunhos de NFS-e.
 */

export type DadosCnpj = {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  situacao: string;
  dataSituacao: string;
  dataAbertura: string;
  naturezaJuridica: string;
  porte: string;
  capitalSocial: string;
  mei: boolean;
  dataOpcaoMei: string;
  dataExclusaoMei: string;
  cnae: string;
  cnaeDescricao: string;
  cnaesSecundarios: { codigo: string; descricao: string }[];
  endereco: {
    logradouro: string;
    numero: string;
    complemento: string;
    bairro: string;
    cep: string;
    municipio: string;
    uf: string;
  };
  telefone: string;
  email: string;
  consultadoEm: string;
  bruto?: Record<string, unknown>;
};

export type StatusNota = "rascunho" | "emitida" | "cancelada" | "erro";

export type NotaFiscal = {
  id: string;
  numero: string;
  serie: string;
  tipo: "nfse" | "nfce" | "nfe";
  status: StatusNota;
  pedidoId?: string;
  pedidoNumero?: number;
  clienteNome: string;
  clienteDoc: string;
  descricao: string;
  valor: number; // centavos
  competencia: string; // YYYY-MM
  emitidaEm?: string;
  urlPdf?: string;
  urlXml?: string;
  protocolo?: string;
  erro?: string;
  criado: string;
  alterado: string;
};

export type ConfigFiscal = {
  cnpj: string;
  /** Dados preenchidos pela consulta (ou editados à mão) */
  empresa: DadosCnpj | null;
  inscricaoMunicipal: string;
  inscricaoEstadual: string;
  regime: "mei" | "simples" | "outro";
  /** Valor aproximado do DAS atual (centavos) — editável */
  dasMensal: number;
  /** Dia de vencimento do DAS (padrão 20) */
  dasDiaVencimento: number;
  /** Token Focus NFe / similar (opcional) */
  emissorToken: string;
  emissorAmbiente: "producao" | "homologacao";
  /** Próximo número sugerido de NFS-e */
  proximoNumeroNfse: number;
  observacoes: string;
};

export type FiscalLoja = {
  config: ConfigFiscal;
  notas: NotaFiscal[];
};

export function fiscalPadrao(): FiscalLoja {
  return {
    config: {
      cnpj: "",
      empresa: null,
      inscricaoMunicipal: "",
      inscricaoEstadual: "ISENTO",
      regime: "mei",
      dasMensal: 8090, // ~R$ 80,90 serviços 2025 (ajustável)
      dasDiaVencimento: 20,
      emissorToken: "",
      emissorAmbiente: "homologacao",
      proximoNumeroNfse: 1,
      observacoes: "",
    },
    notas: [],
  };
}

export function soDigitosCnpj(v: string): string {
  return v.replace(/\D/g, "").slice(0, 14);
}

export function formatarCnpj(v: string): string {
  const d = soDigitosCnpj(v);
  if (d.length !== 14) return v;
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}

/** Valida CNPJ (dígitos verificadores). */
export function cnpjValido(v: string): boolean {
  const c = soDigitosCnpj(v);
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const calc = (base: string, pesos: number[]) => {
    let s = 0;
    for (let i = 0; i < pesos.length; i++) s += Number(base[i]) * pesos[i];
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const p2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = calc(c, p1);
  const d2 = calc(c, p2);
  return d1 === Number(c[12]) && d2 === Number(c[13]);
}

export type DasMes = {
  competencia: string; // YYYY-MM
  competenciaLabel: string;
  vencimento: string; // YYYY-MM-DD
  vencimentoLabel: string;
  status: "pago" | "aberto" | "atrasado" | "futuro";
};

function fimSemanaParaUtil(d: Date): Date {
  const x = new Date(d);
  const dia = x.getDay();
  if (dia === 6) x.setDate(x.getDate() + 2);
  if (dia === 0) x.setDate(x.getDate() + 1);
  return x;
}

/** Calendário DAS-MEI: vencimento no dia informado do mês seguinte à competência. */
export function calendarioDas(ano: number, diaVenc = 20, pagosCompetencias?: Set<string>): DasMes[] {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const out: DasMes[] = [];
  for (let m = 0; m < 12; m++) {
    const comp = `${ano}-${String(m + 1).padStart(2, "0")}`;
    const vencMes = m === 11 ? 0 : m + 1;
    const vencAno = m === 11 ? ano + 1 : ano;
    let venc = new Date(vencAno, vencMes, diaVenc);
    venc = fimSemanaParaUtil(venc);
    const vencStr = `${venc.getFullYear()}-${String(venc.getMonth() + 1).padStart(2, "0")}-${String(venc.getDate()).padStart(2, "0")}`;
    const pago = pagosCompetencias?.has(comp);
    let status: DasMes["status"] = "futuro";
    if (pago) status = "pago";
    else if (venc < hoje) status = "atrasado";
    else if (venc.getFullYear() === hoje.getFullYear() && venc.getMonth() === hoje.getMonth()) status = "aberto";
    else if (venc <= new Date(hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate() + 15)) status = "aberto";
    else status = "futuro";
    out.push({
      competencia: comp,
      competenciaLabel: new Date(ano, m, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }),
      vencimento: vencStr,
      vencimentoLabel: venc.toLocaleDateString("pt-BR"),
      status,
    });
  }
  return out;
}

export const LIMITE_FATURAMENTO_MEI = 8100000; // R$ 81.000 em centavos

export const LINKS_MEI = {
  pgmei: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/pgmei.app/Identificacao",
  portal: "https://www.gov.br/empresas-e-negocios/pt-br/empreendedor",
  dasn: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/dasnsimei.app/Identificacao",
  nfseNacional: "https://www.nfse.gov.br/EmissorNacional",
  certificado: "https://www.gov.br/iti/pt-br/assuntos/certificado-digital",
  cnpj: "https://solucoes.receita.fazenda.gov.br/servicos/cnpjreva/cnpjreva_solicitacao.asp",
};

export function mapearBrasilApi(j: Record<string, unknown>): DadosCnpj {
  const sec = Array.isArray(j.cnaes_secundarios)
    ? (j.cnaes_secundarios as { codigo?: number | string; descricao?: string }[]).map((c) => ({
        codigo: String(c.codigo ?? ""),
        descricao: String(c.descricao ?? ""),
      }))
    : [];
  const meiRaw = j.opcao_pelo_mei ?? j.opcao_pelo_simples;
  const mei =
    meiRaw === true ||
    String(meiRaw).toUpperCase() === "SIM" ||
    String(j.natureza_juridica ?? "").toLowerCase().includes("mei") ||
    String(j.descricao_porte ?? j.porte ?? "").toUpperCase().includes("MEI");

  const log = [j.descricao_tipo_de_logradouro, j.logradouro].filter(Boolean).join(" ").trim();

  return {
    cnpj: formatarCnpj(String(j.cnpj ?? "")),
    razaoSocial: String(j.razao_social ?? j.nome ?? ""),
    nomeFantasia: String(j.nome_fantasia ?? ""),
    situacao: String(j.descricao_situacao_cadastral ?? j.situacao_cadastral ?? ""),
    dataSituacao: String(j.data_situacao_cadastral ?? ""),
    dataAbertura: String(j.data_inicio_atividade ?? ""),
    naturezaJuridica: String(j.natureza_juridica ?? j.descricao_natureza_juridica ?? ""),
    porte: String(j.descricao_porte ?? j.porte ?? ""),
    capitalSocial: String(j.capital_social ?? ""),
    mei,
    dataOpcaoMei: String(j.data_opcao_pelo_mei ?? ""),
    dataExclusaoMei: String(j.data_exclusao_do_mei ?? ""),
    cnae: String(j.cnae_fiscal ?? ""),
    cnaeDescricao: String(j.cnae_fiscal_descricao ?? ""),
    cnaesSecundarios: sec,
    endereco: {
      logradouro: log,
      numero: String(j.numero ?? ""),
      complemento: String(j.complemento ?? ""),
      bairro: String(j.bairro ?? ""),
      cep: String(j.cep ?? ""),
      municipio: String(j.municipio ?? ""),
      uf: String(j.uf ?? ""),
    },
    telefone: String(j.ddd_telefone_1 ?? j.telefone ?? ""),
    email: String(j.email ?? ""),
    consultadoEm: new Date().toISOString(),
    bruto: j,
  };
}
