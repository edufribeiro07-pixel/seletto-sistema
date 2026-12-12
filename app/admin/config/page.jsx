'use client';
import { useEffect, useState } from 'react';
import Moldura from '@/components/Moldura';
import { useFin, AvisoBanco, Pct, Dinheiro } from '@/components/fin';
import { salvarConfigFin, salvarContrato, salvarDespesa } from '@/lib/dados';
import { MODALIDADES, OPERADORAS_FIN, REGRAS_PADRAO, pctTxt, hojeISO, relatorioContratos, relatorioParcelas, baixarCsv } from '@/lib/financeiro';
import { PLANILHA_CONTRATOS, PLANILHA_DESPESAS, PLANILHA_SALDO, PLANILHA_DATA } from '@/lib/financeiro-planilha';

const item = p => typeof p === 'number' ? { pct: p } : p;

function Config() {
  const { ok, contratos, despesas, cfg, erro, recarregar } = useFin();
  const [k, setK] = useState(null), [msg, setMsg] = useState(''), [imp, setImp] = useState('');
  useEffect(() => { if (ok) setK(cfg); }, [ok, cfg]);
  if (!ok || !k) return null;
  const muda = p => setK({ ...k, ...p });
  const mudaR = (i, p) => muda({ regras: k.regras.map((r, j) => j === i ? { ...r, ...p } : r) });
  const mudaItem = (i, n, p) => mudaR(i, { parcelas: k.regras[i].parcelas.map((x, j) => j === n ? { ...item(x), ...p } : x) });
  async function salvar() { try { await salvarConfigFin(k); setMsg('Configurações salvas.'); recarregar(); } catch (e) { setMsg(e.message); } setTimeout(() => setMsg(''), 3000); }
  async function importar() {
    setImp('Importando…');
    try {
      const cnpjs = new Set(contratos.map(c => c.cnpj)); let nc = 0, nd = 0;
      for (const c of PLANILHA_CONTRATOS) if (!cnpjs.has(c.cnpj)) { await salvarContrato(c); nc++; }
      const chave = d => [d.descricao, d.vencimento, d.valor].join('|'), ja = new Set(despesas.map(chave));
      for (const d of PLANILHA_DESPESAS) if (!ja.has(chave(d))) { await salvarDespesa(d); nd++; }
      if (!Number(k.saldo?.valor)) { const n = { ...k, saldo: { valor: PLANILHA_SALDO, data: PLANILHA_DATA } }; await salvarConfigFin(n); setK(n); }
      setImp(`Pronto: ${nc} ${nc === 1 ? 'cliente importado' : 'clientes importados'} e ${nd} ${nd === 1 ? 'despesa' : 'despesas'}.${nc < PLANILHA_CONTRATOS.length ? ' Quem já estava no sistema (mesmo CNPJ) não foi duplicado.' : ''}`);
      recarregar();
    } catch (e) { setImp(e.message); }
  }
  return <>
    <div className="entre"><h1 style={{ margin: 0 }}>Configurações</h1><div className="acoes"><span className="nota" role="status">{msg}</span><button className="btn" onClick={salvar}>Salvar configurações</button></div></div>
    <AvisoBanco erro={erro} />
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="card"><h2>Geral</h2><div className="campos">
        <div><label htmlFor="ip">Imposto padrão</label><Pct id="ip" value={k.imposto} onChange={v => muda({ imposto: v ?? 0 })} /></div>
        <div><label htmlFor="av">Aviso de reajuste (dias antes)</label><input id="av" type="number" min="1" value={k.avisoReajusteDias} onChange={e => muda({ avisoReajusteDias: Number(e.target.value) || 30 })} /></div>
        <div><label htmlFor="sv">Saldo atual em conta</label><Dinheiro id="sv" value={k.saldo?.valor} onChange={v => muda({ saldo: { valor: v ?? 0, data: hojeISO() } })} /></div>
        <div><label htmlFor="sd">Saldo conferido em</label><input id="sd" type="date" value={k.saldo?.data || ''} onChange={e => muda({ saldo: { ...k.saldo, data: e.target.value } })} /></div>
      </div><p className="nota" style={{ marginBottom: 0 }}>O imposto padrão vale para clientes novos. Em cada cliente, e em cada parcela, dá para usar outro valor.</p></div>
      <div className="card"><h2>Relatórios</h2>
        {!contratos.length && <><p className="nota" style={{ marginTop: 0 }}>Primeiro uso: traga os clientes, as parcelas, as despesas e o saldo da planilha FINANCEIRO SELETTO (versão de {PLANILHA_DATA.split('-').reverse().join('/')}). Isso só é feito uma vez. Depois, os clientes novos são cadastrados direto no sistema.</p>
        <div className="acoes" style={{ marginBottom: 12 }}><button className="btn pq" onClick={importar}>Importar planilha</button></div></>}
        {imp && <p className="nota" role="status">{imp}</p>}
        <p className="nota" style={{ marginTop: 0 }}>Baixe os relatórios para abrir no Excel ou no Google Planilhas:</p>
        <div className="acoes"><button className="btn sec pq" onClick={() => baixarCsv('Seletto - clientes.csv', relatorioContratos(contratos))}>Clientes</button><button className="btn sec pq" onClick={() => baixarCsv('Seletto - comissões.csv', relatorioParcelas(contratos))}>Comissões (parcelas)</button></div>
      </div>
    </div>
    <div className="card" style={{ marginTop: 16 }}>
      <div className="entre" style={{ marginBottom: 6 }}><h2 style={{ margin: 0 }}>Regras de comissão</h2><div className="acoes"><button className="btn sec pq" onClick={() => confirm('Voltar todas as regras para o padrão?') && muda({ regras: REGRAS_PADRAO })}>Voltar ao padrão</button><button className="btn sec pq" onClick={() => muda({ regras: [...k.regras, { modalidade: 'pme', operadora: '', parcelas: [1] }] })}>+ Regra</button></div></div>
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
          <button className="btn perigo pq" style={{ marginLeft: 'auto' }} onClick={() => confirm('Apagar esta regra?') && muda({ regras: k.regras.filter((_, j) => j !== i) })}>Apagar</button>
        </div></div>)}</div>
      <datalist id="opsr">{['*', ...OPERADORAS_FIN].map(o => <option key={o} value={o} />)}</datalist>
      <div className="acoes" style={{ marginTop: 12 }}><button className="btn" onClick={salvar}>Salvar configurações</button></div>
    </div>
  </>;
}
export default function Page() { return <Moldura><Config /></Moldura>; }
