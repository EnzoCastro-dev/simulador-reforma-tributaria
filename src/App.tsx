import { useMemo, useState } from 'react';
import { REDUCOES, simular, type Entrada, type Operacao, type Reducao } from './calculo';

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

const SERIES = [
  { chave: 'local', cor: '#b4540a' },
  { chave: 'pisCofins', cor: '#e0a53d' },
  { chave: 'cbs', cor: '#1d5fa8' },
  { chave: 'ibs', cor: '#4ba3b5' },
] as const;

const PADROES: Record<Operacao, { local: string; pisCofins: string }> = {
  mercadoria: { local: '18', pisCofins: '9.25' },
  servico: { local: '5', pisCofins: '3.65' },
};

function Campo(p: { nome: string; valor: string; max: number; aoMudar: (v: string) => void; sufixo?: string }) {
  return (
    <label>
      {p.nome}
      <span className="campo">
        <input type="number" min={0} max={p.max} step="0.01" value={p.valor} onChange={(e) => p.aoMudar(e.target.value)} />
        <i>{p.sufixo ?? '%'}</i>
      </span>
    </label>
  );
}

export function App() {
  const [operacao, setOperacao] = useState<Operacao>('mercadoria');
  const [preco, setPreco] = useState('1000');
  const [local, setLocal] = useState(PADROES.mercadoria.local);
  const [pisCofins, setPisCofins] = useState(PADROES.mercadoria.pisCofins);
  const [cbs, setCbs] = useState('8.8');
  const [ibs, setIbs] = useState('17.7');
  const [reducao, setReducao] = useState<Reducao>('padrao');

  function trocarOperacao(nova: Operacao) {
    setOperacao(nova);
    setLocal(PADROES[nova].local);
    setPisCofins(PADROES[nova].pisCofins);
  }

  const { resultados, erro } = useMemo(() => {
    const aliquotas = [local, pisCofins, cbs, ibs].map((v) => (v === '' ? NaN : Number(v)));
    const valor = preco === '' ? NaN : Number(preco);
    if (!(valor > 0 && valor <= 1e9)) return { resultados: null, erro: 'Informe um preço maior que zero.' };
    if (aliquotas.some((a) => !(a >= 0 && a < 100))) {
      return { resultados: null, erro: 'As alíquotas precisam ficar entre 0% e 99,99%.' };
    }
    const [aliquotaLocal, aliquotaPisCofins, cbsReferencia, ibsReferencia] = aliquotas.map((a) => a / 100);
    const entrada: Entrada = {
      precoLiquido: valor, operacao, aliquotaLocal, aliquotaPisCofins, cbsReferencia, ibsReferencia, reducao,
    };
    try {
      return { resultados: simular(entrada), erro: null };
    } catch (e) {
      return { resultados: null, erro: e instanceof RangeError ? e.message : 'Não foi possível calcular.' };
    }
  }, [operacao, preco, local, pisCofins, cbs, ibs, reducao]);

  const nomeLocal = operacao === 'mercadoria' ? 'ICMS' : 'ISS';
  const nomes = { local: nomeLocal, pisCofins: 'PIS/Cofins', cbs: 'CBS', ibs: 'IBS' };
  const maior = resultados ? Math.max(...resultados.map((r) => r.totalTributos), 0.01) : 1;
  const hoje = resultados?.[0];
  const fim = resultados?.at(-1);

  return (
    <main>
      <header>
        <h1>Simulador da Reforma Tributária</h1>
        <p>Veja como os tributos de uma venda mudam de 2025 a 2033, mantendo o mesmo preço líquido.</p>
      </header>

      <form onSubmit={(e) => e.preventDefault()}>
        <label>
          Operação
          <select value={operacao} onChange={(e) => trocarOperacao(e.target.value as Operacao)}>
            <option value="mercadoria">Venda de mercadoria</option>
            <option value="servico">Prestação de serviço</option>
          </select>
        </label>
        <Campo nome="Preço sem tributos" valor={preco} max={1e9} aoMudar={setPreco} sufixo="R$" />
        <Campo nome={nomeLocal} valor={local} max={99.99} aoMudar={setLocal} />
        <Campo nome="PIS/Cofins" valor={pisCofins} max={99.99} aoMudar={setPisCofins} />
        <Campo nome="CBS estimada" valor={cbs} max={99.99} aoMudar={setCbs} />
        <Campo nome="IBS estimado" valor={ibs} max={99.99} aoMudar={setIbs} />
        <label>
          Tratamento
          <select value={reducao} onChange={(e) => setReducao(e.target.value as Reducao)}>
            {Object.entries(REDUCOES).map(([chave, r]) => <option key={chave} value={chave}>{r.nome}</option>)}
          </select>
        </label>
      </form>

      {erro && <p role="alert" className="erro">{erro}</p>}

      {resultados && hoje && fim && (
        <>
          <p className="conclusao">
            Os tributos passam de <strong>{reais.format(hoje.totalTributos)}</strong> em 2025 para{' '}
            <strong>{reais.format(fim.totalTributos)}</strong> em 2033. O preço final vai de{' '}
            {reais.format(hoje.precoFinal)} para {reais.format(fim.precoFinal)}.
          </p>

          <section aria-label="Tributos por ano">
            <ul className="legenda">
              {SERIES.map((s) => <li key={s.chave}><b style={{ background: s.cor }} />{nomes[s.chave]}</li>)}
            </ul>
            <div className="grafico" aria-hidden="true">
              {resultados.map((r) => (
                <div className="coluna" key={r.ano}>
                  <span>{percentual.format(r.carga)}</span>
                  <div className="barra" style={{ height: `${(r.totalTributos / maior) * 220}px` }}>
                    {SERIES.map((s) => (
                      <div key={s.chave} style={{ flexGrow: r[s.chave], background: s.cor }} title={`${nomes[s.chave]}: ${reais.format(r[s.chave])}`} />
                    ))}
                  </div>
                  <span>{r.ano}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="tabela">
            <table>
              <thead>
                <tr><th>Ano</th>{SERIES.map((s) => <th key={s.chave}>{nomes[s.chave]}</th>)}<th>Tributos</th><th>Preço final</th></tr>
              </thead>
              <tbody>
                {resultados.map((r) => (
                  <tr key={r.ano}>
                    <th scope="row">{r.ano}</th>
                    {SERIES.map((s) => <td key={s.chave}>{reais.format(r[s.chave])}</td>)}
                    <td>{reais.format(r.totalTributos)}</td>
                    <td>{reais.format(r.precoFinal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <footer>
        Simulação educativa. CBS e IBS de referência são estimativas e podem ser alteradas acima. Créditos, IPI, Imposto
        Seletivo, Simples Nacional e benefícios fiscais não entram na conta.
      </footer>
    </main>
  );
}
