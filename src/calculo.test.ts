import { describe, expect, it } from 'vitest';
import { aliquotasNovas, simular, simularAno, type Entrada } from './calculo';

const base: Entrada = {
  precoLiquido: 1000,
  operacao: 'mercadoria',
  aliquotaLocal: 0.18,
  aliquotaPisCofins: 0.0925,
  cbsReferencia: 0.088,
  ibsReferencia: 0.177,
  reducao: 'padrao',
};

describe('sistema atual', () => {
  it('calcula ICMS por dentro e tira o ICMS da base de PIS/Cofins', () => {
    // bruto = 1000 / (0,82 x 0,9075) = 1343,81
    expect(simularAno(2025, base)).toMatchObject({ local: 241.89, pisCofins: 101.93, precoFinal: 1343.82 });
  });

  it('mantém o ISS na base de PIS/Cofins', () => {
    // bruto = 1000 / (1 - 0,05 - 0,0365) = 1094,69
    const servico = { ...base, operacao: 'servico' as const, aliquotaLocal: 0.05, aliquotaPisCofins: 0.0365 };
    expect(simularAno(2025, servico)).toMatchObject({ local: 54.73, pisCofins: 39.96, precoFinal: 1094.69 });
  });
});

describe('transição', () => {
  it('não aumenta a carga no ano de teste', () => {
    const teste = simularAno(2026, base);
    expect(teste).toMatchObject({ cbs: 9, ibs: 1 });
    expect(teste.totalTributos).toBeCloseTo(simularAno(2025, base).totalTributos, 2);
  });

  it('extingue PIS/Cofins em 2027 e compensa o IBS de 0,1% na CBS', () => {
    expect(simularAno(2027, base)).toMatchObject({ pisCofins: 0, cbs: 87, ibs: 1 });
  });

  it.each([
    [2029, 0.0177],
    [2030, 0.0354],
    [2031, 0.0531],
    [2032, 0.0708],
    [2033, 0.177],
  ] as const)('aplica a parte do IBS de %i', (ano, ibs) => {
    expect(aliquotasNovas(ano, base).ibs).toBeCloseTo(ibs, 6);
  });

  it('em 2033 restam só CBS e IBS, por fora', () => {
    expect(simularAno(2033, base)).toMatchObject({
      local: 0, pisCofins: 0, cbs: 88, ibs: 177, totalTributos: 265, precoFinal: 1265,
    });
  });
});

describe('reduções e limites', () => {
  it('reduz a alíquota em 60%', () => {
    expect(simularAno(2033, { ...base, reducao: 'reduzida' }).totalTributos).toBe(106);
  });

  it('zera CBS e IBS da cesta básica', () => {
    expect(simularAno(2033, { ...base, reducao: 'zero' }).precoFinal).toBe(1000);
  });

  it('sempre fecha a soma das colunas', () => {
    for (const r of simular({ ...base, precoLiquido: 333.33 })) {
      expect(r.pisCofins + r.local + r.cbs + r.ibs).toBeCloseTo(r.totalTributos, 6);
    }
  });

  it('aceita preço zero e recusa alíquotas impossíveis', () => {
    expect(simularAno(2033, { ...base, precoLiquido: 0 }).carga).toBe(0);
    expect(() => simularAno(2025, { ...base, operacao: 'servico', aliquotaLocal: 0.95 })).toThrow(RangeError);
  });
});
