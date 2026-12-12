'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Moldura from '@/components/Moldura';
import { listarCotacoes, atualizarCotacao, STATUS, statusNome, numeroTxt } from '@/lib/dados';
import { brl, dataBR } from '@/lib/format';
import { menorTotal } from '@/lib/opcoes';

function Painel() {
  const [cots, setCots] = useState(null), [filtro, setFiltro] = useState(''), [busca, setBusca] = useState(''), [erro, setErro] = useState('');
  useEffect(() => { listarCotacoes().then(setCots).catch(e => setErro(e.message)); }, []);
  const mes = useMemo(() => {
    const d = new Date(), ini = new Date(d.getFullYear(), d.getMonth(), 1);
    const l = (cots || []).filter(c => new Date(c.criadaEm) >= ini), f = l.filter(c => c.status === 'fechada');
    return { n: l.length, f: f.length, v: f.reduce((a, c) => a + (Number(c.valorFechado) || 0), 0), ab: (cots || []).filter(c => ['enviada', 'negociacao', 'aguardando_cnpj'].includes(c.status)).length };
  }, [cots]);
  const lista = (cots || []).filter(c => (!filtro || c.status === filtro) && (!busca || `${c.perfil.nome} ${c.perfil.empresa} ${numeroTxt(c.numero)}`.toLowerCase().includes(busca.toLowerCase())));
  async function mudaStatus(c, status) {
    const patch = { status };
    if (status === 'fechada' && !c.valorFechado) { const o = c.opcoes.find(o => o.key === c.destaque) || c.opcoes[0]; if (o?.mods.length) { patch.valorFechado = menorTotal(o); patch.produtoFechado = o.nome; } }
    const n = await atualizarCotacao(c.id, patch); setCots(cs => cs.map(x => x.id === c.id ? n : x));
  }
  return <>
    <div className="entre"><h1>Painel</h1><Link className="btn" href="/nova">+ Nova cotação</Link></div>
    {erro && <p className="erro">{erro}</p>}
    <div className="kpis">
      <div><b>{mes.n}</b><span>cotações neste mês</span></div>
      <div><b>{mes.ab}</b><span>em aberto (enviadas, negociação, aguardando CNPJ)</span></div>
      <div><b>{mes.f}</b><span>vendas fechadas no mês</span></div>
      <div><b>{brl(mes.v)}</b><span>em mensalidades fechadas no mês</span></div>
    </div>
    <div className="card">
      <div className="campos" style={{ marginBottom: 12 }}>
        <div><label htmlFor="bu">Buscar cliente ou nº</label><input id="bu" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Ex.: Andrade ou SL-1001" /></div>
        <div><label htmlFor="fi">Situação</label><select id="fi" value={filtro} onChange={e => setFiltro(e.target.value)}><option value="">Todas</option>{STATUS.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select></div>
      </div>
      {cots === null ? <p className="nota">Carregando…</p> : !lista.length ? <p className="nota">{cots.length ? 'Nenhuma cotação com esse filtro.' : 'Nenhuma cotação ainda. Clique em "Nova cotação" e arraste o PDF do Koter.'}</p> :
        <div className="rolagem"><table className="tabela cartoes"><thead><tr><th>Nº</th><th>Cliente</th><th>Data</th><th>Opções</th><th>A partir de</th><th>Situação</th></tr></thead><tbody>
          {lista.map(c => { const v = c.opcoes.filter(o => o.mods.length).map(menorTotal); return <tr key={c.id}>
            <td className="num"><Link href={`/cotacao/${c.id}`}><b>{numeroTxt(c.numero)}</b></Link></td>
            <td className="cli"><Link href={`/cotacao/${c.id}`} style={{ color: 'inherit', textDecoration: 'none' }}><b>{c.perfil.nome || 'Sem nome'}</b>{c.perfil.empresa && <><br /><span className="nota">{c.perfil.empresa}</span></>}</Link></td>
            <td data-l="Data">{dataBR(c.criadaEm)}</td>
            <td data-l="Opções">{c.opcoes.length}</td>
            <td data-l="A partir de">{c.status === 'fechada' && c.valorFechado ? <><b>{brl(c.valorFechado)}</b><br /><span className="nota">{c.produtoFechado}</span></> : v.length ? brl(Math.min(...v)) : '—'}</td>
            <td className="st"><label className="sr" htmlFor={'st' + c.id}>Situação</label><select id={'st' + c.id} value={c.status} onChange={e => mudaStatus(c, e.target.value)} style={{ minWidth: 160 }}>{STATUS.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select></td>
          </tr>; })}
        </tbody></table></div>}
    </div>
  </>;
}
export default function Page() { return <Moldura><Painel /></Moldura>; }
