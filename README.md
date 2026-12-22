# Simulador da Reforma Tributária

![testes](https://github.com/EnzoCastro-dev/simulador-reforma-tributaria/actions/workflows/testes.yml/badge.svg)

Mostra, ano a ano, como os tributos de uma venda mudam na passagem de **PIS, Cofins, ICMS e ISS para CBS e IBS**, de 2025 a 2033.

![Tela do simulador](docs/tela.png)

## Regras implementadas

| Período | O que muda |
|---|---|
| 2025 | Sistema antigo, usado como comparação |
| 2026 | Teste: CBS de 0,9% e IBS de 0,1%, compensados com PIS/Cofins |
| 2027 e 2028 | PIS/Cofins acabam. CBS plena menos 0,1 ponto, IBS de 0,1% |
| 2029 a 2032 | ICMS/ISS caem para 90%, 80%, 70% e 60%. IBS sobe na proporção inversa |
| 2033 | Só CBS e IBS |

Os tributos antigos são calculados **por dentro**, e CBS e IBS, **por fora**. O ICMS sai da base de PIS/Cofins, conforme o Tema 69 do STF.

Base legal: [Emenda Constitucional 132/2023](https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm) e [Lei Complementar 214/2025](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm).

## Como rodar

```bash
npm install
npm run dev
```

Testes: `npm test`

## Decisões

- **Cálculo separado da tela:** `calculo.ts` não depende do React. Os testes conferem valores calculados à mão.
- **Alíquotas editáveis:** 8,8% de CBS e 17,7% de IBS são estimativas, não alíquotas definitivas.
- **A tabela sempre fecha:** o total soma as parcelas já arredondadas.

## O que fica de fora

Créditos, IPI, Imposto Seletivo, Simples Nacional e benefícios fiscais não entram na conta. De 2029 a 2032, a proporção do IBS é uma simplificação: a alíquota real será fixada para manter a arrecadação. É um projeto educativo e não substitui orientação contábil.
