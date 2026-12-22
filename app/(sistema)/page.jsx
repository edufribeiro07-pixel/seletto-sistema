'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAcesso, Saudacao } from '@/components/Moldura';
import { listarCotacoes, atualizarCotacao, excluirCotacao, nomesEquipe, STATUS, numeroTxt } from '@/lib/dados';
import { avisar, avisarErro, confirmar } from '@/lib/avisos';
import { brl, dataBR, norm } from '@/lib/format';
import { menorTotal, incluidas, opcaoDaVenda } from '@/lib/opcoes';
import { fraseDoMomento } from '@/lib/frases';
import { FileText, Hourglass, Handshake, Wallet, List, Columns3, Trash2, Plus } from 'lucide-react';
import { Kpi, Iniciais, Logos, Carregando, Vazio, Seg } from '@/components/ui';

const COR_ST = { enviada: '#5b67e8', negociacao: '#e9a52b', aguardando_cnpj: '#9a63dd', fechada: '#1f9d5b', perdida: '#a3abc2' };
const dataCurta = iso => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
const valorDe = c => { const v = incluidas(c.opcoes).filter(o => o.mods.length).map(menorTotal); return c.status === 'fechada' && c.valorFechado ? c.valorFechado : v.length ? Math.min(...v) : null; };
const Situacao = ({ c, muda }) => <select className={`sit s-${c.status}`} aria-label={`Situação de ${numeroTxt(c.numero)}`} value={c.status} onChange={e => muda(c, e.target.value)}>{STATUS.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select>;

// Quadro de vendas: uma coluna por situação. No computador dá para arrastar; no celular, troca pela lista de cada cartão.
function Quadro({ lista, muda }) {
  const [indo, setIndo] = useState(null), [alvo, setAlvo] = useState(null);
  return <div className="quadro">{STATUS.map(([s, t]) => { const l = lista.filter(c => c.status === s); return <section key={s} className={`coluna${alvo === s ? ' alvo' : ''}`} aria-label={t}
    onDragOver={e => { e.preventDefault(); if (alvo !== s) setAlvo(s); }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setAlvo(null); }} onDrop={e => { e.preventDefault(); const c = lista.find(x => x.id === indo); setAlvo(null); setIndo(null); if (c && c.status !== s) muda(c, s); }}>
    <header><span className={`pill s-${s}`}>{t}</span><b>{l.length}</b></header>
    {l.map(c => <article key={c.id} className={`ficha${indo === c.id ? ' indo' : ''}`} draggable onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.id); setIndo(c.id); }} onDragEnd={() => { setIndo(null); setAlvo(null); }}>
      <Link className="quem" draggable={false} href={`/cotacao/${c.id}`}><span><b>{c.perfil.nome || 'Sem nome'}</b><small>{c.perfil.empresa || numeroTxt(c.numero)}</small></span></Link>
      <div className="pe"><span className="val">{brl(valorDe(c))}</span><small className="nota">{dataCurta(c.criadaEm)}</small></div>
      <div className="pe"><Logos ops={incluidas(c.opcoes).map(o => o.operadora)} /></div><Situacao c={c} muda={muda} /></article>)}</section>; })}</div>;
}

function Painel() {
  const eu = useAcesso();
  const [cots, setCots] = useState(null), [filtro, setFiltro] = useState(''), [busca, setBusca] = useState(''), [erro, setErro] = useState(''), [sel, setSel] = useState(null), [apagando, setApagando] = useState(false), [equipe, setEquipe] = useState({}), [minhas, setMinhas] = useState(false), [ver, setVer] = useState('lista');
  useEffect(() => { try { setVer(localStorage.getItem('seletto:ver') || 'lista'); } catch {} }, []);
  const trocaVer = v => { setVer(v); setSel(null); try { localStorage.setItem('seletto:ver', v); } catch {} };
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
  const base = (cots || []).filter(c => (!minhas || c.criadoPor === eu.id) && (!busca || norm(`${c.perfil.nome} ${c.perfil.empresa} ${c.perfil.telefone} ${numeroTxt(c.numero)}`).includes(norm(busca))));
  const lista = base.filter(c => ver === 'quadro' || !filtro || c.status === filtro);
  async function mudaStatus(c, status) {
    const patch = { status };
    if (status === 'fechada' && !c.valorFechado) { const o = opcaoDaVenda(c); if (o) { patch.valorFechado = menorTotal(o); patch.produtoFechado = o.nome; } }
    try { const n = await atualizarCotacao(c.id, patch); setCots(cs => cs.map(x => x.id === c.id ? n : x)); setErro(''); avisar(`${c.perfil.nome || numeroTxt(c.numero)}: ${STATUS.find(s => s[0] === status)[1]}`); }
    catch (e) { setErro('Não consegui mudar a situação: ' + e.message); }
  }
  async function excluirSel() {
    const ids = [...sel]; if (!ids.length) return;
    if (!await confirmar({ titulo: `Excluir ${ids.length === 1 ? '1 cotação' : ids.length + ' cotações'}?`, texto: 'Elas saem do sistema de vez. Isso não pode ser desfeito.', acao: 'Excluir' })) return;
    setApagando(true);
    try { for (const id of ids) await excluirCotacao(id); setCots(cs => cs.filter(c => !sel.has(c.id))); setSel(null); } catch (e) { setErro(e.message); }
    setApagando(false);
  }
  const marca = id => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  if (cots === null && !erro) return <><Saudacao>Carregando as cotações…</Saudacao><Carregando /></>;
  const total = (cots || []).length, porSt = STATUS.map(([k, t]) => [k, t, (cots || []).filter(c => c.status === k).length]);
  return <>
    <Saudacao acoes={<Link className="btn so-desk" href="/nova"><Plus size={18} />Nova cotação</Link>}>{fraseDoMomento({ tela: 'comercial', abertas: mes.ab, fechadasMes: mes.f, valorMes: mes.v, retornosHoje: mes.ret }, eu.id)}</Saudacao>
    {erro && <p className="erro">{erro}</p>}
    <div className="kpis">
      <Kpi icone={FileText} valor={mes.n} rotulo="Cotações no mês" />
      <Kpi icone={Hourglass} tom="amarelo" valor={mes.ab} rotulo="Em aberto" nota={mes.ret ? <Link href="/acompanhamento">{mes.ret === 1 ? '1 retorno para hoje' : `${mes.ret} retornos para hoje`}</Link> : 'Nenhum retorno para hoje'} />
      <Kpi icone={Handshake} tom="verde" valor={mes.f} rotulo="Vendas no mês" />
      <Kpi icone={Wallet} tom="verde" valor={brl(mes.v)} rotulo="Mensalidades fechadas" nota="neste mês" />
    </div>
    {total > 0 && <div className="card" style={{ marginBottom: 20 }}>
      <div className="funil" aria-hidden="true">{porSt.filter(x => x[2]).map(([k, , n]) => <i key={k} style={{ flexGrow: n, background: COR_ST[k] }} />)}</div>
      <div className="leg">{porSt.map(([k, t, n]) => <span key={k}><i style={{ background: COR_ST[k] }} />{t} <b>{n}</b></span>)}</div>
    </div>}
    <div className="entre" style={{ marginBottom: 14 }}>
      <div className="flex" style={{ flex: '1 1 320px' }}>
        <div style={{ flex: '1 1 220px', maxWidth: 380 }}><label className="sr" htmlFor="bu">Buscar cliente ou nº</label><input id="bu" type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar cliente ou número" /></div>
        {variosVendedores && <div style={{ flex: '0 1 190px' }}><label className="sr" htmlFor="fm">Quem fez</label><select id="fm" value={minhas ? 'eu' : ''} onChange={e => setMinhas(e.target.value === 'eu')}><option value="">Toda a equipe</option><option value="eu">Só as minhas</option></select></div>}
      </div>
      <Seg rotulo="Como ver" valor={ver} onChange={trocaVer} itens={[['lista', <><List size={16} />Lista</>], ['quadro', <><Columns3 size={16} />Quadro</>]]} />
    </div>
    {ver === 'quadro' ? <Quadro lista={lista} muda={mudaStatus} /> : <>
    <div style={{ marginBottom: 14 }}><Seg rotulo="Situação" valor={filtro} onChange={setFiltro} itens={[['', 'Todas', base.length], ...STATUS.map(([k, t]) => [k, t, base.filter(c => c.status === k).length])]} /></div>
    <div className="card" style={{ paddingBlock: 10 }}>
      {sel && <div className="selbar"><span><b>{sel.size}</b> {sel.size === 1 ? 'selecionada' : 'selecionadas'}</span>
        <button className="link" onClick={() => setSel(new Set(lista.map(c => c.id)))}>marcar todas</button>
        <button className="btn perigo pq" disabled={!sel.size || apagando} onClick={excluirSel}>{apagando ? 'Excluindo…' : 'Excluir'}</button>
        <button className="btn sec pq" onClick={() => setSel(null)}>Cancelar</button></div>}
      {!lista.length ? <Vazio icone={FileText} titulo={cots?.length ? 'Nenhuma cotação com esse filtro' : 'Nenhuma cotação ainda'} texto={cots?.length ? 'Troque a situação ou limpe a busca.' : 'Comece arrastando o PDF do Koter.'} acao={!cots?.length && <Link className="btn" href="/nova">Fazer a primeira cotação</Link>} /> :
        <div className="rolagem"><table className="tabela cartoes"><thead><tr><th>Cliente</th><th>Operadoras</th><th>Data</th><th style={{ textAlign: 'right' }}>A partir de</th><th>Situação</th></tr></thead><tbody>
          {lista.map(c => <tr key={c.id} className={sel?.has(c.id) ? 'marcada' : ''}>
            <td><div style={{ display: 'flex', alignItems: 'center' }}>{sel && <input type="checkbox" className="ck-sel" aria-label={'Selecionar ' + numeroTxt(c.numero)} checked={sel.has(c.id)} onChange={() => marca(c.id)} />}
              <Link className="quem" href={`/cotacao/${c.id}`}><Iniciais nome={c.perfil.nome || c.perfil.empresa} /><span><b>{c.perfil.nome || 'Sem nome'}</b><small>{[numeroTxt(c.numero), c.perfil.empresa, variosVendedores && equipe[c.criadoPor] && 'por ' + equipe[c.criadoPor]].filter(Boolean).join(' · ')}</small></span></Link></div></td>
            <td className="some"><Logos ops={incluidas(c.opcoes).map(o => o.operadora)} /></td>
            <td className="some">{dataBR(c.criadaEm)}</td>
            <td className="val" style={{ textAlign: 'right' }}><b>{brl(valorDe(c))}</b>{c.status === 'fechada' && c.produtoFechado && <><br /><span className="nota">{c.produtoFechado}</span></>}</td>
            <td><Situacao c={c} muda={mudaStatus} /></td>
          </tr>)}
        </tbody></table></div>}
      {!sel && lista.length > 0 && <div style={{ padding: '10px 2px 4px' }}><button className="link nota" onClick={() => setSel(new Set())}><Trash2 size={14} style={{ verticalAlign: -2, marginRight: 6 }} />Selecionar para excluir</button></div>}
    </div></>}
  </>;
}
export default function Page() { return <Painel />; }
