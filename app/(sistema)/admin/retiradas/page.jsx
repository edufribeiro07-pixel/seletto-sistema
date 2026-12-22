'use client';
import { useState } from 'react';
import { useFin, AvisoBanco, Dinheiro, Exportar } from '@/components/fin';
import { Titulo, Carregando, Iniciais, Vazio, Seg, Kpi } from '@/components/ui';
import { salvarDespesa, excluirDespesa } from '@/lib/dados';
import { avisar, avisarErro, confirmar } from '@/lib/avisos';
import { brl } from '@/lib/format';
import { dataTxt, hojeISO, r2, FORMAS, resultadoMes, mesNome } from '@/lib/financeiro';

const NOVA = () => ({ tipo: 'retirada', socio: '', valor: null, data: hojeISO(), forma: 'Pix', obs: '' });

function Retiradas() {
  const fin = useFin(), { ok, contratos, despesas, retiradas, erro, recarregar } = fin;
  const [ed, setEd] = useState(null), [mes, setMes] = useState(hojeISO().slice(0, 7)), [e2, setE2] = useState('');
  if (!ok) return <Carregando kpis={0} />;
  const socios = [...new Set(retiradas.map(x => x.socio).filter(Boolean))];
  const res = resultadoMes(contratos, despesas, retiradas, mes);
  const l = retiradas.filter(x => !mes || String(x.data).startsWith(mes)).sort((a, b) => String(b.data).localeCompare(String(a.data)));
  const porSocio = socios.map(s => [s, r2(l.filter(x => x.socio === s).reduce((a, x) => a + (Number(x.valor) || 0), 0))]).filter(x => x[1]);
  const salvar = async d => { try { await salvarDespesa({ ...d, tipo: 'retirada' }); avisar('Retirada salva.'); setEd(null); recarregar(); } catch (e) { setE2(e.message); } };
  return <>
    <Titulo acoes={<><Exportar tipo="retiradas" dados={fin} /><button className="btn" onClick={() => setEd(NOVA())}>+ Nova retirada</button></>} sub="Retirada de lucro fica separada das despesas: ela não é custo da empresa, mas sai do caixa.">Retiradas dos sócios</Titulo>
    <AvisoBanco erro={erro || e2} />
    {ed && <div className="card" style={{ marginBottom: 14 }}><h2>{ed.id ? 'Editar retirada' : 'Nova retirada'}</h2><div className="campos">
      <div><label htmlFor="rs">Sócio</label><input id="rs" list="socios" value={ed.socio} onChange={e => setEd({ ...ed, socio: e.target.value })} placeholder="Nome do sócio" /><datalist id="socios">{socios.map(s => <option key={s} value={s} />)}</datalist></div>
      <div><label htmlFor="rv">Valor</label><Dinheiro id="rv" value={ed.valor} onChange={v => setEd({ ...ed, valor: v })} /></div>
      <div><label htmlFor="rd">Data do pagamento</label><input id="rd" type="date" value={ed.data || ''} onChange={e => setEd({ ...ed, data: e.target.value })} /></div>
      <div><label htmlFor="rf">Como foi pago</label><select id="rf" value={ed.forma} onChange={e => setEd({ ...ed, forma: e.target.value })}>{FORMAS.map(f => <option key={f}>{f}</option>)}</select></div>
      <div style={{ gridColumn: '1/-1' }}><label htmlFor="ro">Observação</label><input id="ro" value={ed.obs || ''} onChange={e => setEd({ ...ed, obs: e.target.value })} placeholder="Ex.: distribuição de lucro de novembro" /></div>
    </div><div className="acoes" style={{ marginTop: 12 }}><button className="btn" disabled={!ed.socio || !ed.valor} onClick={() => salvar(ed)}>Salvar</button><button className="btn sec" onClick={() => setEd(null)}>Cancelar</button>
      {ed.id && <button className="btn perigo pq" onClick={async () => { if (await confirmar({ titulo: 'Excluir esta retirada?', texto: 'Ela sai dos relatórios e do saldo.', acao: 'Excluir' })) { await excluirDespesa(ed.id); setEd(null); recarregar(); } }}>Excluir</button>}</div></div>}
    <div className="card" style={{ marginBottom: 14 }}>
      <div className="campos" style={{ marginBottom: 12 }}><div><label htmlFor="rm">Mês</label><input id="rm" type="month" value={mes} onChange={e => setMes(e.target.value)} /></div></div>
      {mes && <>
        <p className="rot">Resultado de {mesNome(mes)}</p>
        <div className="degraus" style={{ marginBottom: 14 }}><div><span>Recebido</span><b>{brl(res.recebido)}</b></div><div><span>Despesas pagas</span><b>{brl(res.despesas)}</b></div><div><span>Lucro do mês</span><b>{brl(res.lucro)}</b></div><div><span>Retirado pelos sócios</span><b>{brl(res.retiradas)}</b></div><div><span>{res.sobra < 0 ? 'Retirado além do lucro' : 'Ficou na empresa'}</span><b className={res.sobra < 0 ? 'atraso' : ''}>{brl(res.sobra)}</b></div></div>
        {porSocio.length > 0 && <div className="totais">{porSocio.map(([s, v]) => <span key={s}>{s}: <b>{brl(v)}</b></span>)}</div>}
      </>}
      {!mes && <button className="link" onClick={() => setMes(hojeISO().slice(0, 7))}>ver o mês atual</button>}
      {mes && <p className="nota" style={{ marginBottom: 0 }}><button className="link" onClick={() => setMes('')}>ver todas as retiradas</button></p>}
    </div>
    {!l.length ? <Vazio titulo={`Nenhuma retirada ${mes ? 'neste mês' : 'lançada'}`} /> : <div className="lista-c">{l.map(x => <div key={x.id} className="item-c">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Iniciais nome={x.socio} /><div><b>{x.socio}</b><br /><span className="nota">{x.forma}{x.obs ? ' · ' + x.obs : ''} · <button className="link" onClick={() => setEd({ ...x })}>editar</button></span></div></div>
      <div className="dir"><b>{brl(x.valor)}</b><span className="nota">{dataTxt(x.data)}</span></div>
    </div>)}</div>}
  </>;
}
export default function Page() { return <Retiradas />; }
