'use client';
import '@/components/pdf.css';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFin, AvisoBanco, Exportar } from '@/components/fin';
import PaginasPdf from '@/components/PaginasPdf';
import { Titulo, Carregando } from '@/components/ui';
import BotaoPdf from '@/components/BotaoPdf';
import { nomeArquivo } from '@/lib/gerar-pdf';
import { montarRelatorio, RELATORIOS, GRUPOS } from '@/lib/relatorio.jsx';
import { PERIODOS_RECEBER, PERIODOS_ANIV, PERIODOS_VENDAS, operadorasDe } from '@/lib/relatorios-dados';
import { listarCotacoes } from '@/lib/dados';
import { CONSULTOR, linkWhats } from '@/lib/contato';
import { dataTxt, hojeISO } from '@/lib/financeiro';

const DISC = 'Relatório interno da Seletto Seguros, gerado a partir dos lançamentos do sistema. Previsões de comissão são estimativas e dependem do pagamento das operadoras.';
const PADRAO = { periodo: 'mes', aniv: '30', vendas: 'mes', op: '', cliente: '' };
const Sel = ({ id, rot, value, onChange, children }) => <div><label htmlFor={id}>{rot}</label><select id={id} value={value} onChange={e => onChange(e.target.value)}>{children}</select></div>;

function Rel() {
  const q = useSearchParams(), rt = useRouter(), dados = useFin();
  const [nPag, setNPag] = useState(1);
  const [r, setR] = useState(RELATORIOS.some(x => x[0] === q.get('r')) ? q.get('r') : 'receber');
  const [o, setO] = useState(() => ({ ...PADRAO, cliente: q.get('c') || '' }));
  const [cots, setCots] = useState(null), [erroCot, setErroCot] = useState('');
  const def = RELATORIOS.find(x => x[0] === r), [, nomeR, , , filtros] = def;
  useEffect(() => { document.title = `Seletto - Relatório ${nomeR}`; }, [nomeR]);
  useEffect(() => { if (r === 'vendas' && !cots) listarCotacoes().then(setCots).catch(e => setErroCot(e.message)); }, [r, cots]);
  const escolhe = v => { setR(v); rt.replace(`/admin/relatorio?r=${v}${v === 'cliente' && o.cliente ? '&c=' + o.cliente : ''}`, { scroll: false }); };
  const muda = p => { setO(x => ({ ...x, ...p })); if (p.cliente !== undefined) rt.replace(`/admin/relatorio?r=cliente${p.cliente ? '&c=' + p.cliente : ''}`, { scroll: false }); };
  const d = useMemo(() => ({ ...dados, cotacoes: cots || [] }), [dados, cots]);
  if (!dados.ok) return <Carregando kpis={0} />;
  const clientes = [...dados.contratos].sort((a, b) => a.empresa.localeCompare(b.empresa, 'pt-BR'));
  const cli = clientes.find(c => c.id === o.cliente);
  const paginas = montarRelatorio(r, d, o);
  const extra = r === 'cliente' ? cli?.empresa : o.op && filtros.includes('op') ? o.op : '';
  const nome = nomeArquivo('Seletto', 'Relatório ' + nomeR, extra, dataTxt(hojeISO()).replace(/\//g, '-'));
  const semCliente = r === 'cliente' && !cli;
  return <>
    <div className="nao-imprime">
      <Titulo sub="Escolha o relatório, confira a prévia e baixe em PDF ou Excel.">Relatórios</Titulo>
      <AvisoBanco erro={dados.erro || erroCot} />
      <div className="card painel-esc" style={{ marginBottom: 20 }}>
        {GRUPOS.map(g => <div key={g}><p className="rot">{g}</p>
          <div className="logos-esc" role="group" aria-label={g} style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>{RELATORIOS.filter(x => x[3] === g).map(([v, t, ds]) => <button key={v} className={r === v ? 'on' : ''} aria-pressed={r === v} onClick={() => escolhe(v)} style={{ height: 'auto', minHeight: 64, textAlign: 'left', placeItems: 'start', display: 'block' }}><span style={{ display: 'block' }}>{t}</span><span className="nota" style={{ fontWeight: 500, fontSize: 12 }}>{ds}</span></button>)}</div></div>)}
        {filtros.length > 0 && <div><p className="rot">Filtros</p><div className="campos">
          {filtros.includes('cliente') && <Sel id="fc" rot="Cliente" value={o.cliente} onChange={v => muda({ cliente: v })}><option value="">Escolha o cliente…</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.empresa}{c.cancelado ? ' (cancelado)' : ''}</option>)}</Sel>}
          {filtros.includes('periodo') && <Sel id="fp" rot="Período" value={o.periodo} onChange={v => muda({ periodo: v })}>{PERIODOS_RECEBER.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Sel>}
          {filtros.includes('aniv') && <Sel id="fa" rot="Quando" value={o.aniv} onChange={v => muda({ aniv: v })}>{PERIODOS_ANIV.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Sel>}
          {filtros.includes('vendas') && <Sel id="fv" rot="Período" value={o.vendas} onChange={v => muda({ vendas: v })}>{PERIODOS_VENDAS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Sel>}
          {filtros.includes('op') && <Sel id="fo" rot="Operadora" value={o.op} onChange={v => muda({ op: v })}><option value="">Todas</option>{operadorasDe(dados.contratos).map(x => <option key={x}>{x}</option>)}</Sel>}
        </div></div>}
        <div className="acoes">{semCliente ? <span className="nota">Escolha um cliente para baixar o relatório.</span> : <>
          <span className="so-desk"><BotaoPdf nome={nome} chave={r + JSON.stringify(o) + (cots ? 1 : 0)} /></span>
          <Exportar tipo={r} dados={d} opts={o} pq={false} soExcel /><span className="nota">{nPag} {nPag === 1 ? 'página' : 'páginas'}</span></>}</div>
      </div>
      <p className="rot">Prévia</p>
    </div>
    {r === 'vendas' && !cots && !erroCot ? <p className="nota">Carregando as cotações…</p> : <PaginasPdf aoContar={setNPag} key={r} paginas={paginas} wa={linkWhats(CONSULTOR.whatsapp)} disc={DISC} />}
    {!semCliente && <div className="fixo-mob nao-imprime"><BotaoPdf nome={nome} chave={r + JSON.stringify(o)} /></div>}
  </>;
}
export default function Page() { return <Suspense><Rel /></Suspense>; }
