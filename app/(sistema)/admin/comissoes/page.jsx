'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useFin, AvisoBanco, Exportar } from '@/components/fin';
import { Titulo, Carregando, Iniciais, Vazio, Seg, Kpi } from '@/components/ui';
import { salvarContrato } from '@/lib/dados';
import { avisar, avisarErro, confirmar } from '@/lib/avisos';
import { brl } from '@/lib/format';
import { resumoContrato, dataTxt, pctTxt, hojeISO, relatorioParcelas, baixarCsv, r2 } from '@/lib/financeiro';

function Comissoes() {
  const fin = useFin(), { ok, contratos, erro, recarregar } = fin;
  const [f, setF] = useState('pend'), [mes, setMes] = useState(''), [op, setOp] = useState(''), [msg, setMsg] = useState(''), [ultimo, setUltimo] = useState(null);
  if (!ok) return <Carregando kpis={0} />;
  const hoje = hojeISO();
  const ops = [...new Set(contratos.map(c => c.operadora).filter(Boolean))].sort();
  const linhas = contratos.filter(c => !op || c.operadora === op).flatMap(c => resumoContrato(c).parcelas.map((p, i) => ({ c, p, i })))
    .filter(({ c, p }) => (f === 'todas' || (f === 'pend' ? !p.paga && !c.cancelado : p.paga)) && (!mes || String(p.paga ? p.recebidoEm : p.previsao).startsWith(mes)))
    .map(x => ({ ...x, k: String(x.p.paga ? x.p.recebidoEm : x.p.previsao || '9999') }))
    .sort((a, b) => a.p.paga !== b.p.paga ? (a.p.paga ? 1 : -1) : a.p.paga ? b.k.localeCompare(a.k) : a.k.localeCompare(b.k));
  const tot = linhas.reduce((a, { p }) => ({ bruto: a.bruto + p.brutoCalc, imp: a.imp + p.impR, liq: a.liq + (p.paga ? p.recebidoVal : p.liquido) }), { bruto: 0, imp: 0, liq: 0 });
  async function marca(c, i, mud, aviso) {
    await salvarContrato({ ...c, parcelas: c.parcelas.map((p, j) => j === i ? { ...p, ...mud } : p) }); setMsg(aviso); avisar(aviso); recarregar();
  }
  async function recebi(c, i, liq) {
    try { await marca(c, i, { recebidoEm: hoje, recebido: liq }, 'Recebimento registrado e somado ao saldo em conta.'); setUltimo({ id: c.id, i }); } catch (e) { setMsg(e.message); avisarErro(e.message); }
  }
  async function desfazer(c, i, p) {
    if (!await confirmar({ titulo: `Cancelar o recebimento de ${brl(p.recebidoVal)}?`, texto: `${c.empresa}, ${p.rotulo}. A parcela volta para "A receber" e o valor sai do saldo em conta.`, acao: 'Cancelar recebimento' })) return;
    try { await marca(c, i, { recebidoEm: null, recebido: null }, 'Recebimento cancelado. A parcela voltou para "A receber".'); setUltimo(null); } catch (e) { setMsg(e.message); avisarErro(e.message); }
  }
  const achar = u => { const c = u && contratos.find(x => x.id === u.id); const p = c && resumoContrato(c).parcelas[u.i]; return p?.paga ? { c, p, i: u.i } : null; };
  const ult = achar(ultimo);
  return <>
    <Titulo acoes={<Exportar tipo="comissoes" dados={fin} />}>Comissões</Titulo>
    <AvisoBanco erro={erro} />
    <div className="card" style={{ marginBottom: 14 }}>
      <div style={{ marginBottom: 14 }}><Seg rotulo="Quais parcelas" valor={f} onChange={setF} itens={[['pend', 'A receber'], ['pago', 'Recebidas'], ['todas', 'Todas']]} /></div>
      <div className="campos">
        <div><label htmlFor="ms">Mês</label><input id="ms" type="month" value={mes} onChange={e => setMes(e.target.value)} /></div>
        <div><label htmlFor="oo">Operadora</label><select id="oo" value={op} onChange={e => setOp(e.target.value)}><option value="">Todas</option>{ops.map(o => <option key={o}>{o}</option>)}</select></div>
      </div>
      <div className="totais" style={{ marginTop: 12 }}><span>{linhas.length} {linhas.length === 1 ? 'parcela' : 'parcelas'}</span><span>Bruto: <b>{brl(r2(tot.bruto))}</b></span><span>Imposto: <b>{brl(r2(tot.imp))}</b></span><span>Líquido: <b>{brl(r2(tot.liq))}</b></span><span className="nota" role="status">{msg}{ult && <> <button className="link" onClick={() => desfazer(ult.c, ult.i, ult.p)}>Desfazer</button></>}</span></div>
    </div>
    {!linhas.length ? <Vazio titulo="Nenhuma parcela aqui" /> : <div className="lista-c">{linhas.map(({ c, p, i }) => <div key={c.id + i} className="item-c">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Iniciais nome={c.empresa} /><div><Link href={`/admin/clientes/${c.id}`} style={{ color: 'inherit', textDecoration: 'none' }}><b>{c.empresa}</b></Link><br /><span className="nota">{p.rotulo} ({p.pct == null ? 'valor fixo' : pctTxt(p.pct)}) · {c.operadora} · bruto {brl(p.brutoCalc)} − imposto {brl(p.impR)}</span></div></div>
      <div className="dir"><b>{brl(p.paga ? p.recebidoVal : p.liquido)}</b>
        {p.paga ? <><span className="nota">recebida em {dataTxt(p.recebidoEm)}</span><br /><button className="btn perigo pq" style={{ marginTop: 6 }} onClick={() => desfazer(c, i, p)}>Cancelar recebimento</button></> : <><span className={`nota${p.previsao && p.previsao < hoje ? ' atraso' : ''}`}>previsão {dataTxt(p.previsao)}</span><br /><button className="btn verde pq" style={{ marginTop: 6 }} onClick={() => recebi(c, i, p.liquido)}>Recebi hoje</button></>}</div>
    </div>)}</div>}
  </>;
}
export default function Page() { return <Comissoes />; }
