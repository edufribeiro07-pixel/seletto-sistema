'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Users, FileText, Handshake, MessageCircle, Upload, CalendarClock, Check, Search } from 'lucide-react';
import { useAcesso, ehAdmin } from '@/components/Moldura';
import { Titulo, Iniciais, Carregando, Vazio, Seg } from '@/components/ui';
import { Etapa, Temp, Mensagem, Resultados, useMensagem, corEtapa } from '@/components/Sdr';
import { listarContatosSdr, mudarContatoSdr, importarContatosSdr, sdrSoAqui } from '@/lib/dados';
import { ETAPAS_SDR, TEMPERATURAS, etapaNome, nomeDe, telTxt, haQuanto, filaDoDia, porQue, registrar, resultadoNome, numeros, atividade, porMotivo, faladosEm, META_PADRAO, porAnuncio, porObjecao, filtrar, recebeuCotacao, lerArquivo } from '@/lib/sdr';
import { avisar } from '@/lib/avisos';
import { brl } from '@/lib/format';

const PAGINA = 40;
const VAZIO = { busca: '', etapa: '', temp: '', cot: '', obj: '' };
const pct = (a, b) => { const p = b ? a / b * 100 : 0; return p > 0 && p < 1 ? '<1%' : Math.round(p) + '%'; };
const guarda = { ler: () => { try { return JSON.parse(sessionStorage.getItem('seletto:sdr-tela')) || {}; } catch { return {}; } }, por: v => { try { sessionStorage.setItem('seletto:sdr-tela', JSON.stringify(v)); } catch {} } };

function Cartao({ c, feito }) {
  const [aberto, setAberto] = useState(false), [ocupado, setOcupado] = useState(false), [texto, setTexto] = useMensagem(c);
  const escolhe = async (k, motivo) => { setOcupado(true); await feito(c, k, motivo); setOcupado(false); };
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

// cartão de ação: o número e, ao tocar, a lista de quem está ali
const Acao = ({ icone: I, tom, valor, rotulo, nota, onClick }) => <button type="button" className="kpi acao" onClick={onClick}><span className={`ic t-${tom}`} aria-hidden="true"><I size={18} strokeWidth={2.2} /></span><span className="rk">{rotulo}</span><b>{valor}</b><small>{nota}</small></button>;

function Fila({ fila, falados, meta, setMeta, feito, maisGente }) {
  const { marcados, novos, espera } = fila, tudo = !marcados.length && !novos.length;
  return <>
    <div className="card sdr-meta"><div><b>{falados} de {meta}</b> <span className="nota">{falados === 1 ? 'pessoa chamada hoje' : 'pessoas chamadas hoje'}</span></div>
      <div className="sdr-barra" role="progressbar" aria-label="Meta do dia" aria-valuemin={0} aria-valuemax={meta} aria-valuenow={Math.min(falados, meta)}><i style={{ width: Math.min(100, falados / meta * 100) + '%' }} /></div>
      <div className="sdr-qtd"><label htmlFor="mt">Meta por dia</label><select id="mt" value={meta} onChange={e => setMeta(Number(e.target.value))}>{[10, 20, 30, 50].map(n => <option key={n}>{n}</option>)}</select></div></div>
    {marcados.length > 0 && <section className="grupo"><h2>Retornos de hoje <span className="nota">{marcados.length}</span></h2><div className="sdr-lista">{marcados.map(c => <Cartao key={c.id} c={c} feito={feito} />)}</div></section>}
    {novos.length > 0 && <section className="grupo"><h2>Chamar agora <span className="nota">{novos.length}, começando por quem tem mais chance</span></h2><div className="sdr-lista">{novos.map(c => <Cartao key={c.id} c={c} feito={feito} />)}</div></section>}
    {tudo && <div className="grupo"><Vazio icone={Check} titulo={falados >= meta ? 'Meta do dia batida' : 'Fila zerada'} texto={espera ? 'Os próximos entram amanhã. Se quiser, chame mais gente hoje.' : 'Ninguém para chamar agora. Os próximos retornos aparecem aqui no dia certo.'} acao={espera > 0 && <button className="btn" onClick={maisGente}>Chamar mais 10</button>} /></div>}
    {!tudo && espera > 0 && <p className="nota" style={{ textAlign: 'center', marginTop: 18 }}>Mais {espera} na espera. Entram na fila nos próximos dias.</p>}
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
  const x = useMemo(() => numeros(l), [l]), at = useMemo(() => atividade(l), [l]), mo = useMemo(() => porMotivo(l), [l]), an = useMemo(() => porAnuncio(l), [l]), ob = useMemo(() => porObjecao(l), [l]);
  return <div className="grid sdr-num">
    <div className="card"><h2>Do anúncio ao fechamento</h2><div className="barras">{x.funil.map(([t, n], i) => <div key={t}><span>{t}</span><i><b style={{ width: Math.max(1, n / x.total * 100) + '%' }} /></i><strong>{n}</strong><small>{i ? pct(n, x.funil[i - 1][1]) : ''}</small></div>)}</div>
      <p className="aviso" style={{ margin: '16px 0 0' }}><b>Onde mais se perde:</b> {x.vaza.n} pessoas pararam entre “{x.vaza.de.toLowerCase()}” e “{x.vaza.para.toLowerCase()}”.</p>
      <p className="nota" style={{ margin: '10px 0 0' }}>A porcentagem é sobre o passo anterior.</p></div>
    <div className="card"><h2>Trabalho dos últimos 7 dias</h2>{at.feitos ? <div className="sdr-ativ">{[['Contatos feitos', at.feitos], ['Tiveram resposta', `${at.respondeu} (${pct(at.respondeu, at.feitos)})`], ['Cotações enviadas', at.cotacao], ['Fechamentos', at.fechado]].map(([t, v]) => <div key={t}><span>{t}</span><b>{v}</b></div>)}</div> : <p className="nota" style={{ margin: 0 }}>Começa a contar quando você marcar o que aconteceu em cada contato.</p>}</div>
    {mo.length > 0 && <div className="card"><h2>Por que não quiseram</h2><div className="barras">{mo.map(([t, n]) => <div key={t}><span>{t}</span><i><b style={{ width: n / mo[0][1] * 100 + '%' }} /></i><strong>{n}</strong><small /></div>)}</div></div>}
    <div className="card"><h2>O que mais trava a venda</h2><div className="barras cliq">{ob.map(([t, n]) => <button key={t} onClick={() => abrir({ obj: t })}><span>{t}</span><i><b style={{ width: n / ob[0][1] * 100 + '%' }} /></i><strong>{n}</strong><small /></button>)}</div>
      <p className="nota" style={{ margin: '14px 0 0' }}>Toque em uma objeção para ver quem falou. Na ficha de cada um tem a resposta pronta.</p></div>
    <div className="card"><h2>Resultado por origem</h2><div className="rolagem"><table className="tabela"><thead><tr><th>Origem</th><th>Contatos</th><th>Responderam</th><th>Cotação</th><th>Negociando</th></tr></thead><tbody>{an.map(a => <tr key={a.k}><td>{/^\d+$/.test(a.k) ? `Anúncio …${a.k.slice(-6)}` : a.k}</td><td>{a.n}</td><td>{a.resp} <span className="nota">{pct(a.resp, a.n)}</span></td><td>{a.cot} <span className="nota">{pct(a.cot, a.n)}</span></td><td>{a.neg}</td></tr>)}</tbody></table></div></div>
  </div>;
}

export default function Page() {
  const eu = useAcesso(), adm = ehAdmin(eu), arq = useRef();
  const [l, setL] = useState(null), [erro, setErro] = useState(''), [aba, setAba] = useState('fila'), [f, setF] = useState(VAZIO), [imp, setImp] = useState(false), [meta, setMetaE] = useState(META_PADRAO), [extra, setExtra] = useState(0);
  // ao voltar da ficha, a tela continua na mesma aba e com os mesmos filtros
  useEffect(() => { const g = guarda.ler(); if (g.aba) setAba(g.aba); if (g.f) setF({ ...VAZIO, ...g.f }); try { setMetaE(Number(localStorage.getItem('seletto:sdr-meta')) || META_PADRAO); } catch {} listarContatosSdr().then(setL).catch(e => setErro(e.message)); }, []);
  const setMeta = n => { setMetaE(n); setExtra(0); try { localStorage.setItem('seletto:sdr-meta', n); } catch {} };
  const troca = (a, nf = f) => { setAba(a); setF(nf); guarda.por({ aba: a, f: nf }); };
  async function feito(c, k, motivo) {
    try { const n = await mudarContatoSdr(c.id, x => registrar(x, k, { motivo, quem: eu.nome || '' })); setL(v => v.map(x => x.id === c.id ? n : x)); setErro(''); avisar(`${nomeDe(c)}: ${resultadoNome(k)}.${n.proximoContato ? ` Próximo retorno em ${new Date(n.proximoContato + 'T12:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}.` : ''}`); }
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
  const fila = filaDoDia(l, new Date(), meta + extra), falados = faladosEm(l), naFila = fila.marcados.length + fila.novos.length;
  const qtd = k => l.filter(c => c.etapa === k).length, ver = etapa => troca('contatos', { ...VAZIO, etapa });
  return <>
    <Titulo sub="Quem chegou pelo anúncio e pelo formulário, com a etapa de cada um e quem chamar primeiro. Nenhuma mensagem sai sozinha daqui." acoes={botao}>SDR</Titulo>
    {aviso}{erro && <p className="erro">{erro}</p>}
    <div className="kpis">
      <Acao icone={CalendarClock} tom="azul" valor={naFila} rotulo="Falar hoje" nota={fila.marcados.length ? `${fila.marcados.length} com retorno marcado` : 'nenhum retorno marcado'} onClick={() => troca('fila')} />
      <Acao icone={FileText} tom="vermelho" valor={qtd('pronto')} rotulo="Esperando cotação" nota="passaram os dados, sem cotação registrada" onClick={() => ver('pronto')} />
      <Acao icone={MessageCircle} tom="amarelo" valor={qtd('cotacao')} rotulo="Cotação sem resposta" nota="receberam e sumiram" onClick={() => ver('cotacao')} />
      <Acao icone={Handshake} tom="verde" valor={qtd('negociacao')} rotulo="Em negociação" nota="conversaram depois da cotação" onClick={() => ver('negociacao')} />
    </div>
    <div className={`card sdr-etapas${aba === 'fila' ? ' na-fila' : ''}`} style={{ marginBottom: 20 }}><div className="funil" aria-hidden="true">{ETAPAS_SDR.map(([k]) => [k, l.filter(c => c.etapa === k).length]).filter(e => e[1]).map(([k, n]) => <i key={k} style={{ flexGrow: n, background: corEtapa(k) }} />)}</div>
      <div className="leg sdr-leg">{ETAPAS_SDR.map(([k]) => <button key={k} onClick={() => troca('contatos', { ...VAZIO, etapa: k })}><i style={{ background: corEtapa(k) }} />{etapaNome(k)} <b>{l.filter(c => c.etapa === k).length}</b></button>)}</div></div>
    <div style={{ marginBottom: 18 }}><Seg rotulo="O que ver" valor={aba} onChange={a => troca(a)} itens={[['fila', 'Fila de hoje', naFila], ['contatos', 'Todos', l.length], ['numeros', 'Números']]} /></div>
    {aba === 'fila' && <Fila fila={fila} falados={falados} meta={meta} setMeta={setMeta} feito={feito} maisGente={() => setExtra(Math.max(0, falados - meta) + 10)} />}
    {aba === 'contatos' && <Contatos l={l} f={f} setF={nf => troca('contatos', nf)} />}
    {aba === 'numeros' && <Numeros l={l} abrir={p => troca('contatos', { ...VAZIO, ...p })} />}
  </>;
}
