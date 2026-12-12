'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Moldura from '@/components/Moldura';
import { listarCotacoes, atualizarCotacao, statusNome, numeroTxt } from '@/lib/dados';
import { mensagemRetorno } from '@/lib/mensagem';
import { linkWhats, whatsCliente } from '@/lib/contato';
import { brl } from '@/lib/format';
import { menorTotal } from '@/lib/opcoes';

const ABERTAS = ['enviada', 'negociacao', 'aguardando_cnpj'];
const DIA = 864e5;
// datas no fuso do navegador (em Salvador, depois das 21h o UTC já é o dia seguinte)
const isoLocal = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const hojeISO = () => isoLocal(new Date());
const maisDias = n => isoLocal(new Date(Date.now() + n * DIA));
const diasDesde = iso => Math.round((Date.parse(hojeISO()) - Date.parse(isoLocal(new Date(iso)))) / DIA);
const dataCurta = d => d ? new Date(d + 'T12:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
// cotação enviada sem data de retorno: sugere retorno 2 dias depois do último contato
const retornoDe = c => c.acomp?.proximoRetorno || (c.status === 'aguardando_cnpj' ? null : isoLocal(new Date(new Date(c.acomp?.ultimoContato || c.criadaEm).getTime() + 2 * DIA)));

function Linha({ c, muda }) {
  const [msg, setMsg] = useState(false), [nota, setNota] = useState('');
  const ult = c.acomp?.ultimoContato || c.criadaEm, dias = diasDesde(ult), ret = retornoDe(c), atrasado = ret && ret <= hojeISO();
  const texto = mensagemRetorno(c), tel = whatsCliente(c.perfil.telefone);
  const v = c.opcoes.filter(o => o.mods.length).map(menorTotal);
  const contato = () => { const h = [...(c.acomp?.historico || []), { em: new Date().toISOString(), nota: nota.trim() || 'Contato feito' }]; muda(c, { acomp: { ...c.acomp, ultimoContato: new Date().toISOString(), proximoRetorno: maisDias(c.status === 'aguardando_cnpj' ? 15 : 3), historico: h } }); setNota(''); };
  return <div className="linha-ac">
    <div><Link href={`/cotacao/${c.id}`}><b>{c.perfil.nome || c.perfil.empresa || 'Sem nome'}</b></Link><br /><span className="nota">{numeroTxt(c.numero)}{v.length ? ' · a partir de ' + brl(Math.min(...v)) : ''} · <span className={`pill s-${c.status}`}>{statusNome(c.status)}</span></span>
      {c.acomp?.historico?.length > 0 && <div className="nota">Último registro: {c.acomp.historico.at(-1).nota}</div>}</div>
    <div><span className={dias >= 3 ? 'atraso' : ''}>{dias === 0 ? 'hoje' : dias === 1 ? 'há 1 dia' : `há ${dias} dias`}</span><br /><span className="nota">último contato</span></div>
    <div><label className="sr" htmlFor={'r' + c.id}>Próximo retorno</label><input id={'r' + c.id} type="date" value={ret || ''} onChange={e => muda(c, { acomp: { ...c.acomp, proximoRetorno: e.target.value } })} style={atrasado ? { borderColor: 'var(--vermelho)' } : {}} /><span className="nota">{atrasado ? (ret === hojeISO() ? 'retornar hoje' : 'retorno atrasado') : 'próximo retorno'}</span></div>
    <div><label className="sr" htmlFor={'n' + c.id}>Anotação</label><input id={'n' + c.id} value={nota} onChange={e => setNota(e.target.value)} placeholder="Anotação do contato (opcional)" /></div>
    <div className="acoes"><button className="btn pq" onClick={contato}>Fiz contato</button><button className="btn sec pq" onClick={() => setMsg(!msg)}>Mensagem</button></div>
    {msg && <div style={{ gridColumn: '1/-1' }}><div className="wa">{texto}</div><div className="acoes" style={{ marginTop: 8 }}>
      <button className="btn pq" onClick={() => navigator.clipboard?.writeText(texto)}>Copiar</button>
      <a className="btn verde pq" href={tel ? linkWhats(tel, texto) : 'https://wa.me/?text=' + encodeURIComponent(texto)} target="_blank" rel="noreferrer">Abrir no WhatsApp</a></div></div>}
  </div>;
}

function Acompanhamento() {
  const [cots, setCots] = useState(null), [erro, setErro] = useState('');
  useEffect(() => { listarCotacoes().then(setCots).catch(e => setErro(e.message)); }, []);
  async function muda(c, patch) {
    setCots(cs => cs.map(x => x.id === c.id ? { ...x, ...patch } : x));
    try { await atualizarCotacao(c.id, patch); } catch (e) { setErro(e.message); }
  }
  if (!cots) return erro ? <p className="erro">{erro}</p> : <p className="nota">Carregando…</p>;
  const ab = cots.filter(c => ABERTAS.includes(c.status));
  const hoje = hojeISO();
  const g = [
    ['Retornar hoje ou atrasados', ab.filter(c => c.status !== 'aguardando_cnpj' && retornoDe(c) && retornoDe(c) <= hoje)],
    ['Próximos retornos', ab.filter(c => c.status !== 'aguardando_cnpj' && !(retornoDe(c) && retornoDe(c) <= hoje))],
    ['Aguardando CNPJ', ab.filter(c => c.status === 'aguardando_cnpj')],
  ].map(([t, l]) => [t, l.sort((a, b) => (retornoDe(a) || '9').localeCompare(retornoDe(b) || '9'))]);
  return <>
    <h1>Acompanhamento</h1>
    <p className="nota" style={{ marginTop: -6 }}>Cotações em aberto, de quem está há mais tempo sem resposta. Ao clicar em "Fiz contato", o próximo retorno fica para 3 dias depois (15 dias para quem aguarda CNPJ). Você pode mudar a data.</p>
    {erro && <p className="erro">{erro}</p>}
    <div className="kpis">{g.map(([t, l]) => <div key={t}><b>{l.length}</b><span>{t.toLowerCase()}</span></div>)}</div>
    {g.map(([t, l]) => <div className="grupo" key={t}><h2>{t}</h2>{l.length ? <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>{l.map(c => <Linha key={c.id} c={c} muda={muda} />)}</div> : <p className="vazio">Nada por aqui.</p>}</div>)}
  </>;
}
export default function Page() { return <Moldura><Acompanhamento /></Moldura>; }
