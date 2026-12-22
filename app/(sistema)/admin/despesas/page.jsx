'use client';
import { useState } from 'react';
import { useFin, AvisoBanco, Dinheiro, Exportar } from '@/components/fin';
import { Titulo, Carregando, Iniciais, Vazio, Seg, Kpi } from '@/components/ui';
import { salvarDespesa, excluirDespesa } from '@/lib/dados';
import { avisar, avisarErro, confirmar } from '@/lib/avisos';
import { brl } from '@/lib/format';
import { dataTxt, hojeISO, baixarCsv, r2 } from '@/lib/financeiro';

const NOVA = { descricao: '', categoria: '', vencimento: '', valor: null, pagoEm: null };

function Despesas() {
  const fin = useFin(), { ok, despesas, erro, recarregar } = fin;
  const [ed, setEd] = useState(null), [f, setF] = useState('pend'), [e2, setE2] = useState('');
  if (!ok) return <Carregando kpis={0} />;
  const hoje = hojeISO();
  const l = despesas.filter(d => f === 'todas' || (f === 'pend' ? !d.pagoEm : d.pagoEm)).sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));
  const cats = [...new Set(despesas.map(d => d.categoria).filter(Boolean))];
  const salvar = async d => { try { await salvarDespesa(d); avisar('Despesa salva.'); setEd(null); recarregar(); } catch (e) { setE2(e.message); } };
  return <>
    <Titulo acoes={<><Exportar tipo="despesas" dados={fin} /><button className="btn" onClick={() => setEd({ ...NOVA })}>+ Nova despesa</button></>}>Despesas</Titulo>
    <AvisoBanco erro={erro || e2} />
    {ed && <div className="card" style={{ marginBottom: 14 }}><h2>{ed.id ? 'Editar despesa' : 'Nova despesa'}</h2><div className="campos">
      <div><label htmlFor="dd">Despesa</label><input id="dd" value={ed.descricao} onChange={e => setEd({ ...ed, descricao: e.target.value })} /></div>
      <div><label htmlFor="dc">Categoria</label><input id="dc" list="cats" value={ed.categoria} onChange={e => setEd({ ...ed, categoria: e.target.value })} /><datalist id="cats">{cats.map(c => <option key={c} value={c} />)}</datalist></div>
      <div><label htmlFor="dv">Vencimento</label><input id="dv" type="date" value={ed.vencimento || ''} onChange={e => setEd({ ...ed, vencimento: e.target.value })} /></div>
      <div><label htmlFor="dl">Valor</label><Dinheiro id="dl" value={ed.valor} onChange={v => setEd({ ...ed, valor: v })} /></div>
      <div><label htmlFor="dp">Pago em</label><input id="dp" type="date" value={ed.pagoEm || ''} onChange={e => setEd({ ...ed, pagoEm: e.target.value || null })} /></div>
    </div><div className="acoes" style={{ marginTop: 12 }}><button className="btn" disabled={!ed.descricao} onClick={() => salvar(ed)}>Salvar</button><button className="btn sec" onClick={() => setEd(null)}>Cancelar</button>
      {ed.id && <button className="btn perigo pq" onClick={async () => { if (await confirmar({ titulo: 'Excluir esta despesa?', texto: 'Ela sai dos relatórios e do saldo.', acao: 'Excluir' })) { await excluirDespesa(ed.id); setEd(null); recarregar(); } }}>Excluir</button>}</div></div>}
    <div className="card" style={{ marginBottom: 14 }}>
      <Seg rotulo="Quais despesas" valor={f} onChange={setF} itens={[['pend', 'A pagar'], ['pago', 'Pagas'], ['todas', 'Todas']]} />
      <div className="totais" style={{ marginTop: 12 }}><span>{l.length} {l.length === 1 ? 'despesa' : 'despesas'}</span><span>Total: <b>{brl(r2(l.reduce((a, d) => a + (Number(d.valor) || 0), 0)))}</b></span></div>
    </div>
    {!l.length ? <Vazio titulo="Nenhuma despesa aqui" /> : <div className="lista-c">{l.map(d => <div key={d.id} className="item-c">
      <div><b>{d.descricao}</b><br /><span className="nota">{d.categoria || 'Sem categoria'} · <button className="link" onClick={() => setEd({ ...d })}>editar</button></span></div>
      <div className="dir"><b>{brl(d.valor)}</b>{d.pagoEm ? <span className="nota">paga em {dataTxt(d.pagoEm)}</span> : <><span className={`nota${d.vencimento && d.vencimento < hoje ? ' atraso' : ''}`}>vence {dataTxt(d.vencimento)}</span><br /><button className="btn verde pq" style={{ marginTop: 6 }} onClick={() => salvar({ ...d, pagoEm: hoje })}>Paguei hoje</button></>}</div>
    </div>)}</div>}
  </>;
}
export default function Page() { return <Despesas />; }
