/**
 * Transição da Reforma Tributária (EC 132/2023 e LC 214/2025).
 * Valores em reais, alíquotas em fração (0.18 = 18%).
 */

export const ANOS = [2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033] as const;
export type Ano = (typeof ANOS)[number];
export type Operacao = 'mercadoria' | 'servico';

/** Parte de ICMS/ISS que ainda vale e parte do IBS que já vale, em cada ano. */
const TRANSICAO: Partial<Record<Ano, { antigos: number; ibs: number }>> = {
  2029: { antigos: 0.9, ibs: 0.1 },
  2030: { antigos: 0.8, ibs: 0.2 },
  2031: { antigos: 0.7, ibs: 0.3 },
  2032: { antigos: 0.6, ibs: 0.4 },
  2033: { antigos: 0, ibs: 1 },
};

/** Reduções de alíquota mais comuns da LC 214/2025. */
export const REDUCOES = {
  padrao: { nome: 'Alíquota padrão', fator: 1 },
  profissional: { nome: 'Profissões regulamentadas (-30%)', fator: 0.7 },
  reduzida: { nome: 'Saúde, educação e outros (-60%)', fator: 0.4 },
  zero: { nome: 'Cesta básica nacional (zero)', fator: 0 },
} as const;
export type Reducao = keyof typeof REDUCOES;

export interface Entrada {
  /** Preço sem nenhum tributo sobre consumo. */
  precoLiquido: number;
  operacao: Operacao;
  /** ICMS para mercadoria, ISS para serviço. */
  aliquotaLocal: number;
  aliquotaPisCofins: number;
  /** Alíquotas de referência estimadas, editáveis na tela. */
  cbsReferencia: number;
  ibsReferencia: number;
  reducao: Reducao;
}

export interface ResultadoAno {
  ano: Ano;
  pisCofins: number;
  local: number;
  cbs: number;
  ibs: number;
  totalTributos: number;
  precoFinal: number;
  /** Tributos sobre o preço líquido. */
  carga: number;
}

const centavos = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export function aliquotasNovas(ano: Ano, e: Entrada): { cbs: number; ibs: number } {
  const { fator } = REDUCOES[e.reducao];
  if (ano === 2025) return { cbs: 0, ibs: 0 };
  if (ano === 2026) return { cbs: 0.009 * fator, ibs: 0.001 * fator };
  // Em 2027 e 2028 o IBS é de 0,1% e a CBS é reduzida no mesmo tanto.
  if (ano <= 2028) return { cbs: Math.max(e.cbsReferencia - 0.001, 0) * fator, ibs: 0.001 * fator };
  return { cbs: e.cbsReferencia * fator, ibs: e.ibsReferencia * TRANSICAO[ano]!.ibs * fator };
}

export function simularAno(ano: Ano, e: Entrada): ResultadoAno {
  const local = e.aliquotaLocal * (TRANSICAO[ano]?.antigos ?? 1);
  const pisCofins = ano <= 2026 ? e.aliquotaPisCofins : 0;

  // Tributos antigos são "por dentro": fazem parte da própria base.
  // O ICMS sai da base de PIS/Cofins (Tema 69 do STF); o ISS continua nela.
  const divisor = e.operacao === 'mercadoria' ? (1 - local) * (1 - pisCofins) : 1 - local - pisCofins;
  if (divisor <= 0) throw new RangeError('A soma das alíquotas atuais precisa ser menor que 100%');
  const bruto = e.precoLiquido / divisor;
  const valorLocal = bruto * local;
  const basePisCofins = e.operacao === 'mercadoria' ? bruto - valorLocal : bruto;
  let valorPisCofins = basePisCofins * pisCofins;

  // CBS e IBS são "por fora", sobre o preço sem os demais tributos.
  const novas = aliquotasNovas(ano, e);
  const cbs = e.precoLiquido * novas.cbs;
  const ibs = e.precoLiquido * novas.ibs;
  // Em 2026 o valor de teste é compensado com PIS/Cofins, sem aumentar a carga.
  if (ano === 2026) valorPisCofins = Math.max(valorPisCofins - cbs - ibs, 0);

  const partes = {
    pisCofins: centavos(valorPisCofins),
    local: centavos(valorLocal),
    cbs: centavos(cbs),
    ibs: centavos(ibs),
  };
  // O total soma as partes já arredondadas, para a tabela sempre fechar.
  const totalTributos = centavos(partes.pisCofins + partes.local + partes.cbs + partes.ibs);
  return {
    ano,
    ...partes,
    totalTributos,
    precoFinal: centavos(e.precoLiquido + totalTributos),
    carga: e.precoLiquido > 0 ? totalTributos / e.precoLiquido : 0,
  };
}

export const simular = (e: Entrada): ResultadoAno[] => ANOS.map((ano) => simularAno(ano, e));
