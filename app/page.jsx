'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Moldura, { useAcesso, Saudacao } from '@/components/Moldura';
import { listarCotacoes, atualizarCotacao, excluirCotacao, nomesEquipe, STATUS, numeroTxt } from '@/lib/dados';
import { brl, dataBR, norm } from '@/lib/format';
import { menorTotal } from '@/lib/opcoes';
import { fraseDoMomento } from '@/lib/frases';

function Painel() {
  const eu = useAcesso();
  const [cots, setCots] = useState(null), [filtro, setFiltro] = useState(''), [busca, setBusca] = useState(''), [erro, setErro] = useState(''), [sel, setSel] = useState(null), [apagando, setApagando] = useState(false), [equipe, setEquipe] = useState({}), [minhas, setMinhas] = useState(false);
  useEffect(() => { listarCotacoes().then(setCots).catch(e => setErro(e.message)); nomesEquipe().then(setEquipe); }, []);
  const variosVendedores = new Set((cots || []).map(c => c.criadoPor).filter(Boolean)).size > 1;
  const mes = useMemo(() => {
    const d = new Date(), ini = new Date(d.getFullYear(), d.getMonth(), 1);
    // fechadas no mês contam pela data do fechamento (cotações antigas sem essa data usam a data da cotação)
    const l = (cots || []).filter(c => new Date(c.criadaEm) >= ini), f = (cots || []).filter(c => c.status === 'fechada' && new Date(c.acomp?.fechadaEm || c.criadaEm) >= ini);
    const ab = (cots || []).filter(c => ['enviada', 'negociacao', 'aguardando_cnpj'].includes(c.status));
    const fimHoje = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    const retorno = c => c.acomp?.proximoRetorno ? new Date(c.acomp.proximoRetorno + 'T12:00') : c.status === 'aguardando_cnpj' ? null : new Date(new Date(c.acomp?.ultimoContato || c.criadaEm).getTime() + 2 * 864e5);
    return { n: l.length, f: f.length, v: f.reduce((a, c) => a + (Number(c.valorFechado) || 0), 0), ab: ab.length, ret: ab.filter(c => { const r = retorno(c); return r && r < fimHoje; }).length };
  }, [cots]);
  const lista = (cots || []).filter(c => (!filtro || c.status === filtro) && (!minhas || c.criadoPor === eu.id) && (!busca || norm(`${c.perfil.nome} ${c.perfil.empresa} ${c.perfil.telefone} ${numeroTxt(c.numero)}`).includes(norm(busca))));
  async function mudaStatus(c, status) {
    const patch = { status };
    if (status === 'fechada' && !c.valorFechado) { const o = c.opcoes.find(o => o.key === c.destaque) || c.opcoes[0]; if (o?.mods.length) { patch.valorFechado = menorTotal(o); patch.produtoFechado = o.nome; } }
    try { const n = await atualizarCotacao(c.id, patch); setCots(cs => cs.map(x => x.id === c.id ? n : x)); setErro(''); }
    catch (e) { setErro('Não consegui mudar a situação: ' + e.message); }
  }
  async function excluirSel() {
    const ids = [...sel]; if (!ids.length) return;
    if (!confirm(`Excluir ${ids.length === 1 ? '1 cotação' : ids.length + ' cotações'} de vez? Isso não pode ser desfeito.`)) return;
    setApagando(true);
    try { for (const id of ids) await excluirCotacao(id); setCots(cs => cs.filter(c => !sel.has(c.id))); setSel(null); } catch (e) { setErro(e.message); }
    setApagando(false);
  }
  const marca = id => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return <>
    <Saudacao acoes={<Link className="btn" href="/nova">+ Nova cotação</Link>}>{cots === null ? 'Carregando as cotações…' : fraseDoMomento({ tela: 'comercial', abertas: mes.ab, fechadasMes: mes.f, valorMes: mes.v, retornosHoje: mes.ret }, eu.id)}</Saudacao>
    <div style={{ height: 16 }} />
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
        {variosVendedores && <div><label htmlFor="fm">Quem fez</label><select id="fm" value={minhas ? 'eu' : ''} onChange={e => setMinhas(e.target.value === 'eu')}><option value="">Toda a equipe</option><option value="eu">Só as minhas</option></select></div>}
      </div>
      {cots?.length > 0 && (sel ? <div className="selbar"><span><b>{sel.size}</b> {sel.size === 1 ? 'selecionada' : 'selecionadas'}</span>
        <button className="link" onClick={() => setSel(new Set(lista.map(c => c.id)))}>marcar todas</button>
        <button className="btn perigo pq" disabled={!sel.size || apagando} onClick={excluirSel}>{apagando ? 'Excluindo…' : 'Excluir'}</button>
        <button className="btn sec pq" onClick={() => setSel(null)}>Cancelar</button></div>
        : <div style={{ marginBottom: 10 }}><button className="link" onClick={() => setSel(new Set())}>Selecionar cotações para excluir</button></div>)}
      {cots === null ? <p className="nota">Carregando…</p> : !lista.length ? <p className="nota">{cots.length ? 'Nenhuma cotação com esse filtro.' : 'Nenhuma cotação ainda. Clique em "Nova cotação" e arraste o PDF do Koter.'}</p> :
        <div className="rolagem"><table className="tabela cartoes"><thead><tr><th>Nº</th><th>Cliente</th><th>Data</th><th>Opções</th><th>A partir de</th><th>Situação</th></tr></thead><tbody>
          {lista.map(c => { const v = c.opcoes.filter(o => o.mods.length).map(menorTotal); return <tr key={c.id} className={sel?.has(c.id) ? 'marcada' : ''}>
            <td className="num">{sel && <input type="checkbox" className="ck-sel" aria-label={'Selecionar ' + numeroTxt(c.numero)} checked={sel.has(c.id)} onChange={() => marca(c.id)} />}<Link href={`/cotacao/${c.id}`}><b>{numeroTxt(c.numero)}</b></Link></td>
            <td className="cli"><Link href={`/cotacao/${c.id}`} style={{ color: 'inherit', textDecoration: 'none' }}><b>{c.perfil.nome || 'Sem nome'}</b>{(c.perfil.empresa || (variosVendedores && equipe[c.criadoPor])) && <><br /><span className="nota">{[c.perfil.empresa, variosVendedores && equipe[c.criadoPor] && 'por ' + equipe[c.criadoPor]].filter(Boolean).join(' · ')}</span></>}</Link></td>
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
