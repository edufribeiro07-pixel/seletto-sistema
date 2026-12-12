'use client';
import { useState } from 'react';
import Link from 'next/link';
import Moldura from '@/components/Moldura';
import { useFin, AvisoBanco } from '@/components/fin';
import { salvarContrato } from '@/lib/dados';
import { brl } from '@/lib/format';
import { resumoContrato, dataTxt, pctTxt, hojeISO, relatorioParcelas, baixarCsv, r2 } from '@/lib/financeiro';

function Comissoes() {
  const { ok, contratos, erro, recarregar } = useFin();
  const [f, setF] = useState('pend'), [mes, setMes] = useState(''), [op, setOp] = useState(''), [msg, setMsg] = useState('');
  if (!ok) return null;
  const hoje = hojeISO();
  const ops = [...new Set(contratos.map(c => c.operadora).filter(Boolean))].sort();
  const linhas = contratos.filter(c => !op || c.operadora === op).flatMap(c => resumoContrato(c).parcelas.map((p, i) => ({ c, p, i })))
    .filter(({ c, p }) => (f === 'todas' || (f === 'pend' ? !p.paga && !c.cancelado : p.paga)) && (!mes || String(p.paga ? p.recebidoEm : p.previsao).startsWith(mes)))
    .map(x => ({ ...x, k: String(x.p.paga ? x.p.recebidoEm : x.p.previsao || '9999') }))
    .sort((a, b) => a.p.paga !== b.p.paga ? (a.p.paga ? 1 : -1) : a.p.paga ? b.k.localeCompare(a.k) : a.k.localeCompare(b.k));
  const tot = linhas.reduce((a, { p }) => ({ bruto: a.bruto + p.brutoCalc, imp: a.imp + p.impR, liq: a.liq + (p.paga ? p.recebidoVal : p.liquido) }), { bruto: 0, imp: 0, liq: 0 });
  async function recebi(c, i, liq) {
    try { await salvarContrato({ ...c, parcelas: c.parcelas.map((p, j) => j === i ? { ...p, recebidoEm: hoje, recebido: liq } : p) }); setMsg('Recebimento registrado.'); recarregar(); setTimeout(() => setMsg(''), 2500); } catch (e) { setMsg(e.message); }
  }
  return <>
    <div className="entre"><h1 style={{ margin: 0 }}>Comissões</h1><button className="btn sec pq" onClick={() => baixarCsv('Seletto - comissões.csv', relatorioParcelas(contratos))}>Exportar todas</button></div>
    <AvisoBanco erro={erro} />
    <div className="card" style={{ marginBottom: 14 }}>
      <div className="seg s3" role="group" aria-label="Quais parcelas" style={{ maxWidth: 480, marginBottom: 12 }}>{[['pend', 'A receber'], ['pago', 'Recebidas'], ['todas', 'Todas']].map(([v, t]) => <button key={v} className={f === v ? 'on' : ''} aria-pressed={f === v} onClick={() => setF(v)}>{t}</button>)}</div>
      <div className="campos">
        <div><label htmlFor="ms">Mês</label><input id="ms" type="month" value={mes} onChange={e => setMes(e.target.value)} /></div>
        <div><label htmlFor="oo">Operadora</label><select id="oo" value={op} onChange={e => setOp(e.target.value)}><option value="">Todas</option>{ops.map(o => <option key={o}>{o}</option>)}</select></div>
      </div>
      <div className="tot" style={{ marginTop: 12 }}><span>{linhas.length} {linhas.length === 1 ? 'parcela' : 'parcelas'}</span><span>Bruto: <b>{brl(r2(tot.bruto))}</b></span><span>Imposto: <b>{brl(r2(tot.imp))}</b></span><span>Líquido: <b>{brl(r2(tot.liq))}</b></span><span className="nota" role="status">{msg}</span></div>
    </div>
    {!linhas.length ? <div className="vazio">Nenhuma parcela aqui.</div> : <div className="lista-c">{linhas.map(({ c, p, i }) => <div key={c.id + i} className="item-c">
      <div><Link href={`/admin/clientes/${c.id}`}><b>{c.empresa}</b></Link><br /><span className="nota">{p.rotulo} ({p.pct == null ? 'valor fixo' : pctTxt(p.pct)}) · {c.operadora} · bruto {brl(p.brutoCalc)} − imposto {brl(p.impR)}</span></div>
      <div className="dir"><b>{brl(p.paga ? p.recebidoVal : p.liquido)}</b>
        {p.paga ? <span className="nota">recebida em {dataTxt(p.recebidoEm)}</span> : <><span className={`nota${p.previsao && p.previsao < hoje ? ' atraso' : ''}`}>previsão {dataTxt(p.previsao)}</span><br /><button className="btn verde pq" style={{ marginTop: 6 }} onClick={() => recebi(c, i, p.liquido)}>Recebi hoje</button></>}</div>
    </div>)}</div>}
  </>;
}
export default function Page() { return <Moldura><Comissoes /></Moldura>; }
