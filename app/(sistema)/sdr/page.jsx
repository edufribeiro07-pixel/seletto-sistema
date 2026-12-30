'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Users, Flame, FileText, Wallet, Upload, CalendarClock, Check, Search } from 'lucide-react';
import { useAcesso, ehAdmin } from '@/components/Moldura';
import { Titulo, Kpi, Iniciais, Carregando, Vazio, Seg } from '@/components/ui';
import { Etapa, Temp, Mensagem, Resultados, useMensagem, corEtapa } from '@/components/Sdr';
import { listarContatosSdr, mudarContatoSdr, importarContatosSdr, sdrSoAqui } from '@/lib/dados';
import { ETAPAS_SDR, TEMPERATURAS, etapaNome, nomeDe, telTxt, haQuanto, filaDoDia, porQue, registrar, resultadoNome, numeros, porAnuncio, porObjecao, filtrar, recebeuCotacao, lerArquivo } from '@/lib/sdr';
import { avisar } from '@/lib/avisos';
import { brl } from '@/lib/format';

const LOTE = 15, PAGINA = 40;
const VAZIO = { busca: '', etapa: '', temp: '', cot: '', obj: '' };
const pct = (a, b) => { const p = b ? a / b * 100 : 0; return p > 0 && p < 1 ? '<1%' : Math.round(p) + '%'; };
const guarda = { ler: () => { try { return JSON.parse(sessionStorage.getItem('seletto:sdr-tela')) || {}; } catch { return {}; } }, por: v => { try { sessionStorage.setItem('seletto:sdr-tela', JSON.stringify(v)); } catch {} } };

function Cartao({ c, feito }) {
  const [aberto, setAberto] = useState(false), [ocupado, setOcupado] = useState(false), [texto, setTexto] = useMensagem(c);
  const escolhe = async k => { setOcupado(true); await feito(c, k); setOcupado(false); };
  const fala = c.dados.ultima_fala;
  return <article className="card sdr-c">
    <div className="sdr-topo"><Link className="quem" href={`/sdr/${c.id}`}><Iniciais nome={nomeDe(c)} /><span><b>{nomeDe(c)}</b><small>{telTxt(c.telefone)} · falou {haQuanto(c.dados.ultima_msg_cliente || c.dados.ultimo_contato)}</small></span></Link>
      <div className="sdr-pills"><Etapa k={c.etapa} /><Temp t={c.temperatura} /></div></div>
    <p className="sdr-pq">{porQue(c)}</p>
    <div className="sdr-fatos">{[c.ficha.vidas && `${c.ficha.vidas} ${c.ficha.vidas === 1 ? 'vida' : 'vidas'}`, c.ficha.idades?.length && `idades ${c.ficha.idades.join(', ')}`, c.dados.menor_valor_cotado && `cotação a partir de ${brl(c.dados.menor_valor_cotado)}`, c.ficha.hospitais?.[0]].filter(Boolean).map(x => <span key={x}>{x}</span>)}</div>
    {fala && <p className="sdr-fala">“{fala}”</p>}
    {aberto ? <><Mensagem c={c} texto={texto} setTexto={setTexto} /><div><p className="rot">Depois de falar, marque o que aconteceu</p><Resultados onEscolher={escolhe} ocupado={ocupado} /></div></>
      : <div className="acoes"><button className="btn" onClick={() => setAberto(true)}>Falar agora</button><Link className="btn sec" href={`/sdr/${c.id}`}>Ver ficha</Link></div>}
  </article>;
}

function Fila({ l, feito }) {
  const { marcados, novos } = useMemo(() => filaDoDia(l), [l]), [n, setN] = useState(LOTE);
  if (!marcados.length && !novos.length) return <Vazio icone={Check} titulo="Fila zerada" texto="Ninguém para chamar agora. Os próximos retornos aparecem aqui no dia certo." />;
  return <>
    {marcados.length > 0 && <section className="grupo" style={{ marginTop: 0 }}><h2>Retornos de hoje <span className="nota">{marcados.length}</span></h2><div className="sdr-lista">{marcados.map(c => <Cartao key={c.id} c={c} feito={feito} />)}</div></section>}
    {novos.length > 0 && <section className="grupo" style={marcados.length ? {} : { marginTop: 0 }}><h2>Chamar primeiro <span className="nota">{novos.length} na fila, do mais promissor para o menos</span></h2>
      <div className="sdr-lista">{novos.slice(0, n).map(c => <Cartao key={c.id} c={c} feito={feito} />)}</div>
      {novos.length > n && <div style={{ textAlign: 'center', marginTop: 16 }}><button className="btn sec" onClick={() => setN(n + LOTE)}>Mostrar mais {Math.min(LOTE, novos.length - n)}</button></div>}</section>}
  </>;
}

function Contatos({ l, f, setF }) {
  const [n, setN] = useState(PAGINA), r = useMemo(() => filtrar(l, f), [l, f]), objs = useMemo(() => porObjecao(l), [l]);
  const muda = p => { setF({ ...f, ...p }); setN(PAGINA); }, algum = Object.values(f).some(Boolean);
  return <>
    <div className="campos sdr-filtros">
      <div className="larga"><label htmlFor="sb">Buscar</label><input id="sb" type="search" value={f.busca} onChange={e => muda({ busca: e.target.value })} placeholder="Nome, telefone, CNPJ, hospital ou plano" /></div>
      <div><label htmlFor="se">Etapa</label><select id="se" value={f.etapa} onChange={e => muda({ etapa: e.target.value })}><option value="">Todas</option>{ETAPAS_SDR.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
      <div><label htmlFor="st">Temperatura</label><select id="st" value={f.temp} onChange={e => muda({ temp: e.target.value })}><option value="">Todas</option>{TEMPERATURAS.map(t => <option key={t}>{t}</option>)}</select></div>
      <div><label htmlFor="sc">Cotação</label><select id="sc" value={f.cot} onChange={e => muda({ cot: e.target.value })}><option value="">Tanto faz</option><option value="sim">Já recebeu</option><option value="nao">Ainda não recebeu</option></select></div>
      <div><label htmlFor="so">Objeção</label><select id="so" value={f.obj} onChange={e => muda({ obj: e.target.value })}><option value="">Todas</option>{objs.map(([o, q]) => <option key={o} value={o}>{o} ({q})</option>)}</select></div>
    </div>
    <p className="nota" role="status" style={{ margin: '14px 0 10px' }}><b>{r.length}</b> {r.length === 1 ? 'contato' : 'contatos'}{algum && <> · <button className="link" onClick={() => muda(VAZIO)}>limpar filtros</button></>}</p>
    {!r.length ? <Vazio icone={Search} titulo="Nenhum contato com esse filtro" texto="Troque ou limpe os filtros." /> : <div className="card" style={{ paddingBlock: 8 }}><div className="rolagem"><table className="tabela cartoes"><thead><tr><th>Contato</th><th>Etapa</th><th>Cotação</th><th>Última conversa</th><th>Próximo retorno</th></tr></thead><tbody>
      {r.slice(0, n).map(c => <tr key={c.id}>
        <td><Link className="quem" href={`/sdr/${c.id}`}><Iniciais nome={nomeDe(c)} /><span><b>{nomeDe(c)}</b><small>{[telTxt(c.telefone), c.ficha.vidas && `${c.ficha.vidas} ${c.ficha.vidas === 1 ? 'vida' : 'vidas'}`].filter(Boolean).join(' · ')}</small></span></Link></td>
        <td className="sdr-et"><Etapa k={c.etapa} /> <Temp t={c.temperatura} /></td>
        <td className="some">{recebeuCotacao(c) ? <><b>Recebeu</b>{c.dados.menor_valor_cotado && <><br /><span className="nota">a partir de {brl(c.dados.menor_valor_cotado)}</span></>}</> : <span className="nota">{c.dados.recebeu_cotacao === 'Conferir' ? 'Conferir' : 'Não encontrada'}</span>}</td>
        <td className="some">{haQuanto(c.dados.ultima_msg_cliente || c.dados.ultimo_contato)}</td>
        <td className="some">{c.proximoContato ? new Date(c.proximoContato + 'T12:00').toLocaleDateString('pt-BR') : <span className="nota">sem data</span>}</td></tr>)}
    </tbody></table></div></div>}
    {r.length > n && <div style={{ textAlign: 'center', marginTop: 16 }}><button className="btn sec" onClick={() => setN(n + PAGINA)}>Mostrar mais</button></div>}
  </>;
}

function Numeros({ l, abrir }) {
  const x = useMemo(() => numeros(l), [l]), an = useMemo(() => porAnuncio(l), [l]), ob = useMemo(() => porObjecao(l), [l]);
  return <div className="grid sdr-num">
    <div className="card"><h2>Do anúncio ao fechamento</h2><div className="barras">{x.funil.map(([t, n], i) => <div key={t}><span>{t}</span><i><b style={{ width: Math.max(1, n / x.total * 100) + '%' }} /></i><strong>{n}</strong><small>{i ? pct(n, x.total) : ''}</small></div>)}</div>
      <p className="nota" style={{ margin: '14px 0 0' }}>A porcentagem é sobre todos os que chegaram.</p></div>
    <div className="card"><h2>O que mais trava a venda</h2><div className="barras cliq">{ob.map(([t, n]) => <button key={t} onClick={() => abrir({ obj: t })}><span>{t}</span><i><b style={{ width: n / ob[0][1] * 100 + '%' }} /></i><strong>{n}</strong><small /></button>)}</div>
      <p className="nota" style={{ margin: '14px 0 0' }}>Toque em uma objeção para ver quem falou. Na ficha de cada um tem a resposta pronta.</p></div>
    <div className="card"><h2>Resultado por origem</h2><div className="rolagem"><table className="tabela"><thead><tr><th>Origem</th><th>Contatos</th><th>Responderam</th><th>Cotação</th><th>Negociando</th></tr></thead><tbody>{an.map(a => <tr key={a.k}><td>{/^\d+$/.test(a.k) ? `Anúncio …${a.k.slice(-6)}` : a.k}</td><td>{a.n}</td><td>{a.resp} <span className="nota">{pct(a.resp, a.n)}</span></td><td>{a.cot} <span className="nota">{pct(a.cot, a.n)}</span></td><td>{a.neg}</td></tr>)}</tbody></table></div></div>
  </div>;
}

export default function Page() {
  const eu = useAcesso(), adm = ehAdmin(eu), arq = useRef();
  const [l, setL] = useState(null), [erro, setErro] = useState(''), [aba, setAba] = useState('fila'), [f, setF] = useState(VAZIO), [imp, setImp] = useState(false);
  // ao voltar da ficha, a tela continua na mesma aba e com os mesmos filtros
  useEffect(() => { const g = guarda.ler(); if (g.aba) setAba(g.aba); if (g.f) setF({ ...VAZIO, ...g.f }); listarContatosSdr().then(setL).catch(e => setErro(e.message)); }, []);
  const troca = (a, nf = f) => { setAba(a); setF(nf); guarda.por({ aba: a, f: nf }); };
  async function feito(c, k) {
    try { const n = await mudarContatoSdr(c.id, x => registrar(x, k, { quem: eu.nome || '' })); setL(v => v.map(x => x.id === c.id ? n : x)); setErro(''); avisar(`${nomeDe(c)}: ${resultadoNome(k)}.${n.proximoContato ? ` Próximo retorno em ${new Date(n.proximoContato + 'T12:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}.` : ''}`); }
    catch (e) { setErro('Não consegui registrar: ' + e.message); }
  }
  async function importa(file) {
    if (!file) return; setImp(true); setErro('');
    try { const lidos = lerArquivo(await file.text()), n = await importarContatosSdr(lidos); setL(await listarContatosSdr()); avisar(n ? `${n} contatos importados.` : 'Esses contatos já estavam aqui. Nada mudou.'); } catch (e) { setErro(e.message); }
    setImp(false); if (arq.current) arq.current.value = '';
  }
  if (!l) return erro ? <p className="erro">{erro}</p> : <Carregando />;
  const botao = adm && <><button className={l.length ? 'btn sec' : 'btn'} disabled={imp} onClick={() => arq.current.click()}><Upload size={17} />{imp ? 'Importando…' : 'Importar contatos'}</button><input ref={arq} type="file" accept=".json,application/json" hidden onChange={e => importa(e.target.files[0])} /></>;
  const aviso = sdrSoAqui() && <p className="aviso am">Versão de teste: os contatos desta tela ficam só neste aparelho e não entram no sistema oficial.</p>;
  if (!l.length) return <><Titulo sub="Quem chegou pelo anúncio e pelo formulário, com a etapa de cada um e quem chamar primeiro.">SDR</Titulo>{aviso}{erro && <p className="erro">{erro}</p>}
    <Vazio icone={Users} titulo="Nenhum contato ainda" texto={adm ? 'Escolha o arquivo contatos-para-o-sistema.json para carregar a lista.' : 'O administrador ainda não importou a lista.'} acao={botao} /></>;
  const x = numeros(l), fila = filaDoDia(l), quentes = l.filter(c => c.temperatura === 'Quente' && !['fechado', 'perdido'].includes(c.etapa)).length;
  return <>
    <Titulo sub="Quem chegou pelo anúncio e pelo formulário, com a etapa de cada um e quem chamar primeiro. Nenhuma mensagem sai sozinha daqui." acoes={botao}>SDR</Titulo>
    {aviso}{erro && <p className="erro">{erro}</p>}
    <div className="kpis">
      <Kpi icone={CalendarClock} tom="amarelo" valor={fila.marcados.length + fila.novos.length} rotulo="Para chamar" nota={fila.marcados.length ? `${fila.marcados.length} com retorno para hoje` : 'nenhum retorno marcado para hoje'} />
      <Kpi icone={Flame} tom="vermelho" valor={quentes} rotulo="Quentes" nota={`de ${x.total} contatos`} />
      <Kpi icone={FileText} valor={x.funil[2][1]} rotulo="Receberam cotação" nota={`${pct(x.funil[2][1], x.total)} dos contatos`} />
      <Kpi icone={Wallet} tom="verde" valor={brl(x.aberto)} rotulo="Mensalidades em aberto" nota={`menor opção de ${x.abertoN} cotações`} />
    </div>
    <div className={`card sdr-etapas${aba === 'fila' ? ' na-fila' : ''}`} style={{ marginBottom: 20 }}><div className="funil" aria-hidden="true">{ETAPAS_SDR.map(([k]) => [k, l.filter(c => c.etapa === k).length]).filter(e => e[1]).map(([k, n]) => <i key={k} style={{ flexGrow: n, background: corEtapa(k) }} />)}</div>
      <div className="leg sdr-leg">{ETAPAS_SDR.map(([k]) => <button key={k} onClick={() => troca('contatos', { ...VAZIO, etapa: k })}><i style={{ background: corEtapa(k) }} />{etapaNome(k)} <b>{l.filter(c => c.etapa === k).length}</b></button>)}</div></div>
    <div style={{ marginBottom: 18 }}><Seg rotulo="O que ver" valor={aba} onChange={a => troca(a)} itens={[['fila', 'Fila de hoje', fila.marcados.length + fila.novos.length], ['contatos', 'Todos', l.length], ['numeros', 'Números']]} /></div>
    {aba === 'fila' && <Fila l={l} feito={feito} />}
    {aba === 'contatos' && <Contatos l={l} f={f} setF={nf => troca('contatos', nf)} />}
    {aba === 'numeros' && <Numeros l={l} abrir={p => troca('contatos', { ...VAZIO, ...p })} />}
  </>;
}
