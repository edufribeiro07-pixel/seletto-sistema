'use client';
import Moldura from '@/components/Moldura';

const ITENS = [
  ['Comissões', 'Quanto cada venda vai pagar, por operadora, em quantas parcelas e se é vitalícia.'],
  ['A receber', 'O que já foi recebido, o que falta receber e quando cada valor cai na conta.'],
  ['Caixa', 'Entradas e saídas, saldo do mês e lançamentos.'],
];

function Admin() {
  return <>
    <h1>Administrativo</h1>
    <p className="nota" style={{ marginTop: -6 }}>Esta parte está em construção. Ela vai usar as vendas fechadas do painel Comercial e a planilha financeira da Seletto.</p>
    <div className="grid g3">{ITENS.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p className="nota" style={{ margin: 0 }}>{d}</p><span className="tag am" style={{ marginTop: 10 }}>Em breve</span></div>)}</div>
  </>;
}
export default function Page() { return <Moldura><Admin /></Moldura>; }
