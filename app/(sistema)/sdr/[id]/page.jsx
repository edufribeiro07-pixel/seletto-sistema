'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ChevronLeft, Copy, FilePlus2, Save, Trash2 } from 'lucide-react';
import { useAcesso, ehAdmin } from '@/components/Moldura';
import { Iniciais, Carregando, Vazio } from '@/components/ui';
import { Temp, Mensagem, Resultados, useMensagem, copiar } from '@/components/Sdr';
import { lerContatoSdr, mudarContatoSdr, excluirContatoSdr } from '@/lib/dados';
import { ETAPAS_SDR, TEMPERATURAS, nomeDe, telTxt, haQuanto, porQue, registrar, mudarEtapa, resultadoNome, recebeuCotacao } from '@/lib/sdr';
import { RESPOSTAS } from '@/lib/sdr-respostas';
import { avisar, confirmar } from '@/lib/avisos';
import { brl, dataBR } from '@/lib/format';

const paraForm = f => ({ nome: f.nome || '', cnpj: f.cnpj || '', vidas: f.vidas || '', idades: (f.idades || []).join(', '), plano_atual: f.plano_atual || '', hospitais: (f.hospitais || []).join(', ') });
const quando = iso => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

function Respostas({ temas, voce }) {
  const outros = Object.keys(RESPOSTAS).filter(t => !temas.includes(t));
  const bloco = t => <div key={t} className="resp"><h3>{t}</h3>{(RESPOSTAS[t] || []).map(([q, r]) => <div key={q} className="r"><p><b>{q}.</b> {r}</p><button className="btn sec pq" onClick={() => copiar(r)} aria-label={`Copiar resposta: ${q}`}><Copy size={14} />Copiar</button></div>)}</div>;
  return <div className="card"><h2>{temas.length ? 'O que travou e como responder' : 'Respostas para objeções'}</h2>{temas.map(bloco)}
    <details className="mais"><summary className="nota">{temas.length ? 'Ver respostas para outras objeções' : 'Ver todas'}</summary>{outros.map(bloco)}</details></div>;
}

export default function Page() {
  const { id } = useParams(), r = useRouter(), eu = useAcesso();
  const [c, setC] = useState(undefined), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false), [form, setForm] = useState(null), [nota, setNota] = useState(''), [data, setData] = useState(''), [texto, setTexto] = useMensagem(c);
  useEffect(() => { lerContatoSdr(id).then(x => { setC(x); if (x) setForm(paraForm(x.ficha)); }).catch(e => setErro(e.message)); }, [id]);
  if (c === undefined) return erro ? <p className="erro">{erro}</p> : <Carregando kpis={0} />;
  if (!c) return <Vazio titulo="Contato não encontrado" texto="Ele pode ter sido excluído." acao={<Link className="btn" href="/sdr">Voltar ao SDR</Link>} />;
  const quem = eu.nome || '';
  async function muda(fn, ok) { setOcupado(true); try { const n = await mudarContatoSdr(id, fn); setC(n); setErro(''); if (ok) avisar(ok); return true; } catch (e) { setErro('Não consegui salvar: ' + e.message); return false; } finally { setOcupado(false); } }
  const resultado = async (k, motivo) => { if (await muda(x => registrar(x, k, { nota, data, quem, motivo }), `${resultadoNome(k)}. Registrado.`)) { setNota(''); setData(''); setTexto(null); } };
  const salvaFicha = e => { e.preventDefault(); muda(x => ({ ...x, ficha: { ...x.ficha, nome: form.nome.trim(), cnpj: form.cnpj.replace(/\D/g, ''), vidas: Number(form.vidas) || null, idades: form.idades.split(/\D+/).filter(Boolean).map(Number), plano_atual: form.plano_atual.trim(), hospitais: form.hospitais.split(',').map(h => h.trim()).filter(Boolean) } }), 'Ficha salva.'); };
  const campo = (k, t, p = {}) => <div><label htmlFor={'f' + k}>{t}</label><input id={'f' + k} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} {...p} /></div>;
  async function excluir() { if (!await confirmar({ titulo: `Excluir ${nomeDe(c)}?`, texto: 'O contato e as anotações saem do SDR de vez. Isso não pode ser desfeito.', acao: 'Excluir' })) return; try { await excluirContatoSdr(id); r.push('/sdr'); } catch (e) { setErro(e.message); } }
  const d = c.dados, linhas = [['Origem', d.anuncio ? `${d.origem} …${String(d.anuncio).slice(-6)}` : d.origem], ['Primeiro contato', dataBR(d.primeiro_contato)], ['Última mensagem do cliente', d.ultima_msg_cliente ? `${dataBR(d.ultima_msg_cliente)}, ${haQuanto(d.ultima_msg_cliente)}` : 'nunca respondeu'], ['Cotação', recebeuCotacao(c) ? `Recebeu${d.data_cotacao ? ' em ' + dataBR(d.data_cotacao) : ''}` : d.recebeu_cotacao === 'Conferir' ? 'Conferir se foi enviada' : 'Não encontrada'], ['Menor valor cotado', d.menor_valor_cotado ? brl(d.menor_valor_cotado) : ''], ['Operadoras cotadas', d.planos_cotados?.join(', ')], ['Próximo retorno', c.proximoContato ? new Date(c.proximoContato + 'T12:00').toLocaleDateString('pt-BR') : 'sem data']].filter(x => x[1]);
  return <>
    <Link className="volta-l" href="/sdr"><ChevronLeft size={16} />SDR</Link>
    <div className="entre"><div className="quem"><Iniciais nome={nomeDe(c)} g /><span><h1 style={{ margin: 0 }}>{nomeDe(c)}</h1><small>{telTxt(c.telefone)} · <Temp t={c.temperatura} /></small></span></div>
      <div className="acoes">{d.cotacao_id && <Link className="btn sec" href={`/cotacao/${d.cotacao_id}`}>Ver cotação</Link>}<Link className="btn sec" href={`/nova?sdr=${c.id}`}><FilePlus2 size={17} />Fazer cotação</Link></div></div>
    {erro && <p className="erro">{erro}</p>}
    <div className="sdr-ficha"><div className="grid">
      <div className="card"><h2>Próxima conversa</h2><p className="sdr-pq">{porQue(c)}</p>{d.ultima_fala && <p className="sdr-fala">“{d.ultima_fala}”</p>}
        {c.etapa === 'perdido' ? <p className="aviso">Este contato disse que não tem interesse. Melhor não chamar.</p> : <Mensagem c={c} texto={texto} setTexto={setTexto} />}
        <hr className="linha" /><p className="rot">O que aconteceu?</p>
        <div className="campos"><div className="larga"><label htmlFor="no">Anotação (opcional)</label><input id="no" value={nota} onChange={e => setNota(e.target.value)} placeholder="Ex.: esposa vai decidir na sexta" /></div><div><label htmlFor="da">Chamar de novo em (opcional)</label><input id="da" type="date" value={data} onChange={e => setData(e.target.value)} /></div></div>
        <div style={{ marginTop: 14 }}><Resultados onEscolher={resultado} ocupado={ocupado} /></div>
        <p className="nota" style={{ margin: '12px 0 0' }}>Sem data, o sistema marca o próximo retorno sozinho. {(nota.trim() || data) && <button className="link" disabled={ocupado} onClick={() => resultado('nota')}>Salvar só a anotação</button>}</p></div>
      <Respostas temas={d.objecoes || []} />
    </div><div className="grid">
      <div className="card"><h2>Situação</h2><div className="campos"><div><label htmlFor="et">Etapa</label><select id="et" value={c.etapa} disabled={ocupado} onChange={e => { const v = e.target.value; setTexto(null); muda(x => mudarEtapa(x, v, quem), 'Etapa atualizada.'); }}>{ETAPAS_SDR.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
        <div><label htmlFor="te">Temperatura</label><select id="te" value={c.temperatura} disabled={ocupado} onChange={e => { const v = e.target.value; muda(x => ({ ...x, temperatura: v })); }}>{TEMPERATURAS.map(t => <option key={t}>{t}</option>)}</select></div></div>
        <dl className="sdr-dl">{linhas.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}</dl></div>
      <form className="card" onSubmit={salvaFicha}><h2>Ficha</h2><div className="campos">{campo('nome', 'Nome')}{campo('cnpj', 'CNPJ ou MEI', { inputMode: 'numeric' })}{campo('vidas', 'Quantas pessoas', { inputMode: 'numeric' })}{campo('idades', 'Idades', { placeholder: '38, 41, 6' })}{campo('plano_atual', 'Plano atual')}{campo('hospitais', 'Hospitais')}</div><button className="btn sec" style={{ marginTop: 14 }} disabled={ocupado}><Save size={16} />Salvar ficha</button></form>
      <div className="card"><h2>Histórico</h2>{c.historico.length ? <ol className="sdr-hist">{[...c.historico].reverse().map((h, i) => <li key={i}><b>{resultadoNome(h.tipo)}</b>{h.nota && <span>{h.nota}</span>}<small>{quando(h.em)}{h.quem && ` · ${h.quem}`}</small></li>)}</ol> : <p className="nota" style={{ margin: 0 }}>Nada registrado por aqui ainda.</p>}</div>
      {ehAdmin(eu) && <div><button className="link nota" onClick={excluir}><Trash2 size={14} style={{ verticalAlign: -2, marginRight: 6 }} />Excluir este contato</button></div>}
    </div></div>
  </>;
}
