'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { listarCotacoes, atualizarCotacao, statusNome, numeroTxt } from '@/lib/dados';
import { mensagemRetorno } from '@/lib/mensagem';
import { linkWhats, whatsCliente } from '@/lib/contato';
import { brl } from '@/lib/format';
import { menorTotal, incluidas } from '@/lib/opcoes';
import { avisar } from '@/lib/avisos';
import { BellRing, CalendarDays, FileClock, Check, MessageCircle } from 'lucide-react';
import { Titulo, Kpi, Iniciais, Carregando, Vazio } from '@/components/ui';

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

function Linha({ c, muda, nota, setNota }) {
  const [msg, setMsg] = useState(false);
  const ult = c.acomp?.ultimoContato || c.criadaEm, dias = diasDesde(ult), ret = retornoDe(c), atrasado = ret && ret <= hojeISO();
  const texto = mensagemRetorno(c), tel = whatsCliente(c.perfil.telefone);
  const v = incluidas(c.opcoes).filter(o => o.mods.length).map(menorTotal);
  const contato = () => { const escolhida = c.acomp?.retornoEscolhido && c.acomp.proximoRetorno > hojeISO(); const h = [...(c.acomp?.historico || []), { em: new Date().toISOString(), nota: nota.trim() || 'Contato feito' }]; muda(c, { acomp: { ...c.acomp, ultimoContato: new Date().toISOString(), proximoRetorno: escolhida ? c.acomp.proximoRetorno : maisDias(c.status === 'aguardando_cnpj' ? 15 : 3), retornoEscolhido: false, historico: h } }); setNota(''); avisar(escolhida ? `Contato registrado. O retorno ficou para ${dataCurta(c.acomp.proximoRetorno)}, como você marcou.` : 'Contato registrado. Próximo retorno já marcado.'); };
  return <div className="linha-ac">
    <div><Link className="quem" href={`/cotacao/${c.id}`}><Iniciais nome={c.perfil.nome || c.perfil.empresa} /><span><b>{c.perfil.nome || c.perfil.empresa || 'Sem nome'} <span className={`pill s-${c.status}`} style={{ marginLeft: 4 }}>{statusNome(c.status)}</span></b><small>{numeroTxt(c.numero)}{v.length ? ' · a partir de ' + brl(Math.min(...v)) : ''}</small></span></Link>
      {c.acomp?.historico?.length > 0 && <div className="nota" style={{ marginTop: 6 }}>Último registro: {c.acomp.historico.at(-1).nota}</div>}</div>
    <div><span className={dias >= 3 ? 'atraso' : ''}>{dias === 0 ? 'hoje' : dias === 1 ? 'há 1 dia' : `há ${dias} dias`}</span><br /><span className="nota">último contato</span></div>
    <div><label className="sr" htmlFor={'r' + c.id}>Próximo retorno</label><input id={'r' + c.id} type="date" value={ret || ''} onChange={e => muda(c, { acomp: { ...c.acomp, proximoRetorno: e.target.value, retornoEscolhido: !!e.target.value } })} style={atrasado ? { borderColor: 'var(--vermelho)' } : {}} /><span className="nota">{atrasado ? (ret === hojeISO() ? 'retornar hoje' : 'retorno atrasado') : 'próximo retorno'}</span></div>
    <div><label className="sr" htmlFor={'n' + c.id}>Anotação</label><input id={'n' + c.id} value={nota} onChange={e => setNota(e.target.value)} placeholder="Anotação do contato (opcional)" /></div>
    <div className="acoes"><button className="btn pq" onClick={contato}><Check size={16} />Fiz contato</button><button className="btn sec pq" aria-expanded={msg} onClick={() => setMsg(!msg)}><MessageCircle size={16} />Mensagem</button></div>
    {msg && <div style={{ gridColumn: '1/-1' }}><div className="wa">{texto}</div><div className="acoes" style={{ marginTop: 8 }}>
      <button className="btn pq" onClick={() => { navigator.clipboard?.writeText(texto); avisar('Mensagem copiada.'); }}>Copiar</button>
      <a className="btn verde pq" href={tel ? linkWhats(tel, texto) : 'https://wa.me/?text=' + encodeURIComponent(texto)} target="_blank" rel="noreferrer">Abrir no WhatsApp</a></div></div>}
  </div>;
}

function Acompanhamento() {
  const [cots, setCots] = useState(null), [erro, setErro] = useState(''), [notas, setNotas] = useState({});
  useEffect(() => { listarCotacoes().then(setCots).catch(e => setErro(e.message)); }, []);
  async function muda(c, patch) {
    setCots(cs => cs.map(x => x.id === c.id ? { ...x, ...patch } : x));
    try { await atualizarCotacao(c.id, patch); } catch (e) { setErro(e.message); }
  }
  if (!cots) return erro ? <p className="erro">{erro}</p> : <Carregando kpis={3} />;
  const ab = cots.filter(c => ABERTAS.includes(c.status));
  const hoje = hojeISO();
  const venceu = c => { const r = retornoDe(c); return !!r && r <= hoje; };
  const g = [
    ['Retornar hoje ou atrasados', ab.filter(venceu)],
    ['Próximos retornos', ab.filter(c => c.status !== 'aguardando_cnpj' && !venceu(c))],
    ['Aguardando CNPJ', ab.filter(c => c.status === 'aguardando_cnpj' && !venceu(c))],
  ].map(([t, l]) => [t, l.sort((a, b) => (retornoDe(a) || '9').localeCompare(retornoDe(b) || '9'))]);
  return <>
    <Titulo sub={'Cotações em aberto, de quem está há mais tempo sem resposta. Ao clicar em "Fiz contato", o próximo retorno fica para 3 dias depois (15 dias para quem aguarda CNPJ). Se você escolher uma data antes, vale a sua.'}>Acompanhamento</Titulo>
    {erro && <p className="erro">{erro}</p>}
    <div className="kpis">{g.map(([t, l], i) => <Kpi key={t} icone={[BellRing, CalendarDays, FileClock][i]} tom={['amarelo', 'azul', 'cinza'][i]} valor={l.length} rotulo={t} />)}</div>
    {g.map(([t, l]) => <div className="grupo" key={t}><h2>{t}</h2>{l.length ? <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>{l.map(c => <Linha key={c.id} c={c} muda={muda} nota={notas[c.id] || ''} setNota={v => setNotas(n => ({ ...n, [c.id]: v }))} />)}</div> : <Vazio icone={Check} titulo="Nada por aqui" />}</div>)}
  </>;
}
export default function Page() { return <Acompanhamento />; }
