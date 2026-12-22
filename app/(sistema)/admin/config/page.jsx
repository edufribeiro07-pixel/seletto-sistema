'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useFin, AvisoBanco, Pct, Dinheiro } from '@/components/fin';
import { Titulo, Carregando, Iniciais, Vazio, Seg, Kpi } from '@/components/ui';
import { salvarConfigFin, copiaDeSeguranca } from '@/lib/dados';
import { avisar, avisarErro, confirmar } from '@/lib/avisos';
import { MODALIDADES, OPERADORAS_FIN, REGRAS_PADRAO, pctTxt, hojeISO } from '@/lib/financeiro';

const item = p => typeof p === 'number' ? { pct: p } : p;

function Config() {
  const fin = useFin(), { ok, contratos, despesas, cfg, erro, recarregar } = fin;
  const [k, setK] = useState(null), [msg, setMsg] = useState(''), [bk, setBk] = useState('');
  useEffect(() => { if (ok) setK(cfg); }, [ok, cfg]);
  if (!ok || !k) return <Carregando kpis={0} />;
  const muda = p => setK({ ...k, ...p });
  const mudaR = (i, p) => muda({ regras: k.regras.map((r, j) => j === i ? { ...r, ...p } : r) });
  const mudaItem = (i, n, p) => mudaR(i, { parcelas: k.regras[i].parcelas.map((x, j) => j === n ? { ...item(x), ...p } : x) });
  async function salvar() { try { await salvarConfigFin(k); setMsg('Configurações salvas.'); avisar('Configurações salvas.'); recarregar(); } catch (e) { setMsg(e.message); } setTimeout(() => setMsg(''), 3000); }
  return <>
    <Titulo acoes={<><span className="nota" role="status">{msg}</span><button className="btn" onClick={salvar}>Salvar configurações</button></>}>Configurações</Titulo>
    <AvisoBanco erro={erro} />
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="card"><h2>Geral</h2><div className="campos">
        <div><label htmlFor="ip">Imposto padrão</label><Pct id="ip" value={k.imposto} onChange={v => muda({ imposto: v ?? 0 })} /></div>
        <div><label htmlFor="av">Aviso de reajuste (dias antes)</label><input id="av" type="number" min="1" value={k.avisoReajusteDias} onChange={e => muda({ avisoReajusteDias: Number(e.target.value) || 30 })} /></div>
        <div><label htmlFor="sv">Saldo atual em conta</label><Dinheiro id="sv" value={k.saldo?.valor} onChange={v => muda({ saldo: { valor: v ?? 0, data: hojeISO() } })} /></div>
        <div><label htmlFor="sd">Saldo conferido em</label><input id="sd" type="date" value={k.saldo?.data || ''} onChange={e => muda({ saldo: { ...k.saldo, data: e.target.value } })} /></div>
      </div><p className="nota" style={{ marginBottom: 0 }}>Saldo: coloque o valor que está no banco e a data. A partir dessa data, o sistema soma sozinho as comissões marcadas como recebidas e desconta as despesas pagas e as retiradas. O imposto padrão vale para clientes novos. Em cada cliente, e em cada parcela, dá para usar outro valor.</p></div>
      <div className="card"><h2>Cópia de segurança</h2><p className="nota" style={{ marginTop: 0 }}>Baixa um arquivo com tudo do sistema: cotações, produtos, clientes, comissões, despesas, retiradas e configurações. Guarde no Drive de vez em quando (uma vez por mês, por exemplo).</p>
        <div className="acoes"><button className="btn sec pq" disabled={bk === '…'} onClick={async () => { setBk('…'); try { const d = await copiaDeSeguranca(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' })); a.download = `Seletto - copia de seguranca - ${hojeISO().split('-').reverse().join('-')}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); setBk(`Pronto: ${d.cotacoes.length} cotações e ${d.contratos.length} clientes.`); } catch (e) { setBk('Erro: ' + e.message); } }}>{bk === '…' ? 'Gerando…' : 'Baixar cópia de segurança'}</button><span className="nota" role="status">{bk !== '…' && bk}</span></div></div>
      <div className="card"><h2>Usuários</h2><p className="nota" style={{ marginTop: 0 }}>Quem tem login e o nível de acesso de cada um (Administrador ou Comercial) ficam em <Link href="/admin/usuarios">Usuários</Link>, no menu.</p></div>
    </div>
    <div className="card" style={{ marginTop: 16 }}>
      <div className="entre" style={{ marginBottom: 6 }}><h2 style={{ margin: 0 }}>Regras de comissão</h2><div className="acoes"><button className="btn sec pq" onClick={async () => await confirmar({ titulo: 'Voltar todas as regras para o padrão?', texto: 'As regras que você mudou serão trocadas. Só vale depois de salvar.', acao: 'Voltar ao padrão' }) && muda({ regras: REGRAS_PADRAO })}>Voltar ao padrão</button><button className="btn sec pq" onClick={() => muda({ regras: [...k.regras, { modalidade: 'pme', operadora: '', parcelas: [1] }] })}>+ Regra</button></div></div>
      <p className="nota" style={{ marginTop: 0 }}>Cada regra cria as parcelas de um cliente novo. Deixe a % vazia para um valor digitado à mão (como a adesão). Mudar uma regra não altera os clientes que já existem.</p>
      <div className="lista-c">{k.regras.map((r, i) => <div key={i} className="p" style={{ border: '1px solid var(--linha)', borderRadius: 12, padding: 12 }}>
        <div className="campos">
          <div><label htmlFor={'rm' + i}>Modalidade</label><select id={'rm' + i} value={r.modalidade} onChange={e => mudaR(i, { modalidade: e.target.value })}>{MODALIDADES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
          <div><label htmlFor={'ro' + i}>Operadora (* = todas)</label><input id={'ro' + i} list="opsr" value={r.operadora} onChange={e => mudaR(i, { operadora: e.target.value })} /></div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, alignItems: 'flex-end' }}>
          {r.parcelas.map((x, n) => { const it = item(x); return <div key={n} style={{ width: it.rotulo || it.pct == null ? 230 : 110 }}>
            <label htmlFor={`rp${i}-${n}`}>{it.rotulo || `${n + 1}ª parcela`}</label><Pct id={`rp${i}-${n}`} value={it.pct ?? null} onChange={v => mudaItem(i, n, { pct: v })} placeholder="manual" /></div>; })}
          <button className="btn sec pq" onClick={() => mudaR(i, { parcelas: [...r.parcelas, 1] })}>+</button>
          {r.parcelas.length > 1 && <button className="btn sec pq" onClick={() => mudaR(i, { parcelas: r.parcelas.slice(0, -1) })}>−</button>}
          <span className="nota">Total: {pctTxt(r.parcelas.reduce((a, x) => a + (item(x).pct || 0), 0))}</span>
          <button className="btn perigo pq" style={{ marginLeft: 'auto' }} onClick={async () => await confirmar({ titulo: 'Apagar esta regra?', texto: 'Só vale depois de salvar.', acao: 'Apagar' }) && muda({ regras: k.regras.filter((_, j) => j !== i) })}>Apagar</button>
        </div></div>)}</div>
      <datalist id="opsr">{['*', ...OPERADORAS_FIN].map(o => <option key={o} value={o} />)}</datalist>
      <div className="acoes" style={{ marginTop: 12 }}><button className="btn" onClick={salvar}>Salvar configurações</button></div>
    </div>
  </>;
}
export default function Page() { return <Config />; }
