'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Moldura, { useAcesso, ehAdmin } from '@/components/Moldura';
import Perfil from '@/components/Perfil';
import Opcoes from '@/components/Opcoes';
import { lerCotacao, atualizarCotacao, excluirCotacao, listarContratos, STATUS, MOTIVOS_PERDA, numeroTxt } from '@/lib/dados';
import { gerarMensagem, CFG_PADRAO, PERFIL_PADRAO } from '@/lib/mensagem';
import { hospitaisDe, menorTotal } from '@/lib/opcoes';
import { linkWhats, whatsCliente } from '@/lib/contato';
import { brl, dataBR } from '@/lib/format';
import { linksDe } from '@/lib/links';
import { mensagemBoasVindas } from '@/lib/mensagem';

const S = (id, lab, v, set, o) => <div><label htmlFor={id}>{lab}</label><select id={id} value={v} onChange={e => set(e.target.value)}>{o.map(x => <option key={x[0]} value={x[0]}>{x[1]}</option>)}</select></div>;

function Cotacao() {
  const { id } = useParams(), r = useRouter();
  const [c, setC] = useState(null), [erro, setErro] = useState(''), [salvo, setSalvo] = useState(''), [copiado, setCop] = useState(''), [modo, setModo] = useState('vr'), [pTab, setPTab] = useState(true), [pCar, setPCar] = useState(false), [texto, setTexto] = useState(null);
  const tm = useRef(), admin = ehAdmin(useAcesso()), [contrato, setContrato] = useState(null);
  useEffect(() => { if (admin) listarContratos().then(l => setContrato(l.find(x => x.cotacaoId === id) || null)).catch(() => {}); }, [admin, id]);
  useEffect(() => { lerCotacao(id).then(x => x ? setC({ ...x, perfil: { ...PERFIL_PADRAO, ...x.perfil }, cfg: { ...CFG_PADRAO, ...x.cfg } }) : setErro('Cotação não encontrada.')).catch(e => setErro(e.message)); }, [id]);
  function muda(patch) {
    setC(x => ({ ...x, ...patch })); setTexto(null); setSalvo('Salvando…');
    clearTimeout(tm.current); tm.current = setTimeout(() => atualizarCotacao(id, patch).then(() => setSalvo('Salvo')).catch(e => setSalvo('Erro ao salvar: ' + e.message)), 600);
  }
  const msg = useMemo(() => c && gerarMensagem({ opcoes: c.opcoes, perfil: c.perfil, cfg: c.cfg, destaque: c.destaque }), [c]);
  if (erro) return <p className="erro">{erro}</p>;
  if (!c) return <p className="nota">Carregando…</p>;
  const final = texto ?? msg, cfg = c.cfg, uc = (k, v) => muda({ cfg: { ...cfg, [k]: v } }), temValores = c.opcoes.some(o => o.mods.length);
  const tel = whatsCliente(c.perfil.telefone);
  async function copiar() { try { await navigator.clipboard.writeText(final); setCop('Mensagem copiada.'); } catch { setCop('Não consegui copiar. Selecione o texto e copie.'); } setTimeout(() => setCop(''), 3000); }
  const ck = (k, t) => <label><input type="checkbox" checked={!!cfg[k]} onChange={e => uc(k, e.target.checked)} />{t}</label>;
  return <>
    <div className="entre">
      <div><h1 style={{ marginBottom: 2 }}>{numeroTxt(c.numero)} · {c.perfil.nome || c.perfil.empresa || 'Cliente'}</h1>
        <span className="nota">Criada em {dataBR(c.criadaEm)}{c.koter?.cotacao && <> · Koter nº {c.koter.cotacao}</>} · {salvo}</span></div>
      <div className="flex">
        <label className="sr" htmlFor="sts">Situação</label>
        <select id="sts" value={c.status} onChange={e => { const s = e.target.value, p = { status: s }; if (s === 'fechada' && !c.valorFechado) { const o = c.opcoes.find(o => o.key === c.destaque) || c.opcoes.find(o => o.mods.length); if (o) { p.valorFechado = menorTotal(o); p.produtoFechado = o.nome; } } muda(p); }} style={{ width: 'auto' }}>{STATUS.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select>
      </div>
    </div>
    {c.status === 'perdida' && <div className="card" style={{ marginBottom: 16 }}><div className="campos">
      <div><label htmlFor="mp">Por que perdemos?</label><select id="mp" value={c.acomp?.motivoPerda || ''} onChange={e => muda({ acomp: { ...c.acomp, motivoPerda: e.target.value } })}><option value="">Escolha o motivo…</option>{MOTIVOS_PERDA.map(m => <option key={m}>{m}</option>)}</select></div>
      <div><label htmlFor="mo">Detalhe (opcional)</label><input id="mo" value={c.acomp?.obsPerda || ''} onChange={e => muda({ acomp: { ...c.acomp, obsPerda: e.target.value } })} placeholder="Ex.: achou caro, vai esperar o reajuste" /></div>
    </div><p className="nota" style={{ marginBottom: 0 }}>O motivo entra no relatório de vendas e mostra onde dá para melhorar.</p></div>}
    {c.status === 'fechada' && <div className="card" style={{ marginBottom: 16 }}><div className="campos">
      <div><label htmlFor="pf">Plano fechado</label><select id="pf" value={c.produtoFechado || ''} onChange={e => { const o = c.opcoes.find(o => o.nome === e.target.value); muda({ produtoFechado: e.target.value, valorFechado: o?.mods.length ? menorTotal(o) : c.valorFechado }); }}><option value="">—</option>{c.opcoes.map(o => <option key={o.key} value={o.nome}>{o.nome}{o.acomodacao ? ' – ' + o.acomodacao : ''}</option>)}</select></div>
      <div><label htmlFor="vf">Mensalidade fechada (R$)</label><input id="vf" type="number" step="0.01" min="0" value={c.valorFechado ?? ''} onChange={e => muda({ valorFechado: e.target.value === '' ? null : Number(e.target.value) })} /><span className="nota">{brl(c.valorFechado)}</span></div>
    </div>
      {admin && <div className="acoes" style={{ marginTop: 12 }}>{contrato ? <Link className="btn sec pq" href={`/admin/clientes/${contrato.id}`}>Ver a ficha de {contrato.empresa} no financeiro</Link> : <Link className="btn sec pq" href={`/admin/clientes/novo?cot=${c.id}`}>Cadastrar no financeiro (ficha, comissões e reajuste)</Link>}</div>}
      {(() => { const o = c.opcoes.find(o => o.nome === c.produtoFechado); const l = o && linksDe(o.operadora); if (!l?.posVenda) return null; const t = mensagemBoasVindas({ perfil: c.perfil, plano: o.nome, link: l.posVenda }); return <div style={{ marginTop: 14 }}>
        <label>Mensagem de boas-vindas, com a página de pós-venda da {o.operadora}</label><div className="wa">{t}</div>
        <div className="acoes" style={{ marginTop: 8 }}><button className="btn pq" onClick={() => navigator.clipboard?.writeText(t)}>Copiar</button><a className="btn verde pq" href={tel ? linkWhats(tel, t) : 'https://wa.me/?text=' + encodeURIComponent(t)} target="_blank" rel="noreferrer">Abrir no WhatsApp</a></div></div>; })()}
    </div>}

    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="grid">
        <div className="card"><h2>Cliente</h2><Perfil perfil={c.perfil} set={p => muda({ perfil: p })} hospitais={hospitaisDe(c.opcoes)} /></div>
        <div className="card"><h2>Mensagem</h2>
          <div className="campos">
            {S('tp', 'Tipo', cfg.tipo, v => uc('tipo', v), [['cot', 'Cotação completa'], ['valores', 'Só valores'], ['rede', 'Só rede credenciada']])}
            {S('ab', 'Abertura', cfg.abre, v => uc('abre', v), [['aguardar', 'Obrigado por aguardar'], ['comb', 'Conforme combinamos'], ['atraso', 'Desculpa pela demora'], ['follow', 'Cliente não respondeu'], ['nova', 'Nova simulação de vidas']])}
            {S('fc', 'Fechamento', cfg.fecha, v => uc('fecha', v), [['conte', 'Conte comigo'], ['avancar', 'Perguntar qual opção e avançar'], ['disp', 'Fico à disposição']])}
            {S('ft', 'Formato', cfg.fmt, v => uc('fmt', v), [['wa', 'WhatsApp (negrito e divisórias)'], ['simples', 'Texto simples']])}
          </div>
          <div className="marcas">{ck('cop', 'Coparticipação')}{ck('abr', 'Abrangência')}{ck('acom', 'Enfermaria x apartamento')}{ck('resumo', 'Resumo das opções')}{ck('dest', 'Meu destaque')}</div>
        </div>
        <div className="card"><h2>PDF da Seletto</h2>
          <div className="campos">{S('pm', 'O que vai no PDF', modo, setModo, [['vr', 'Valores e rede credenciada'], ['vf', 'Só valores por faixa etária'], ['r', 'Só rede credenciada']].filter(x => temValores || x[0] === 'r'))}</div>
          <div className="chips" style={{ marginTop: 12 }}>
            {temValores && modo !== 'r' && <button className={`chip${pTab ? ' on' : ''}`} aria-pressed={pTab} onClick={() => setPTab(!pTab)}>Tabela de coparticipação</button>}
            <button className={`chip${pCar ? ' on' : ''}`} aria-pressed={pCar} onClick={() => setPCar(!pCar)}>Carências</button>
          </div>
          <div className="acoes" style={{ marginTop: 12 }}><Link className="btn" href={`/cotacao/${id}/pdf?modo=${temValores ? modo : 'r'}&tab=${pTab ? 1 : 0}${pCar ? '&car=1' : ''}`} target="_blank">Abrir o PDF</Link><Link className="btn sec" href="/tabelas" target="_blank">Só as tabelas, sem cliente</Link></div>
          <p className="nota">O PDF abre em outra aba. Lá, clique em "Baixar PDF".</p>
        </div>
      </div>
      <div className="card" style={{ position: 'sticky', top: 12 }}>
        <div className="entre" style={{ marginBottom: 10 }}><h2 style={{ margin: 0 }}>Prévia</h2>{texto != null && <button className="btn sec pq" onClick={() => setTexto(null)}>Desfazer edições</button>}</div>
        <label className="sr" htmlFor="tx">Mensagem</label>
        <textarea id="tx" className="wa" style={{ width: '100%', minHeight: 520, fontFamily: 'inherit' }} value={final} onChange={e => setTexto(e.target.value)} />
        <div className="acoes" style={{ marginTop: 12 }}>
          <button className="btn" onClick={copiar}>Copiar mensagem</button>
          <a className="btn verde" href={tel ? linkWhats(tel, final) : 'https://wa.me/?text=' + encodeURIComponent(final)} target="_blank" rel="noreferrer">Abrir no WhatsApp</a>
          <span className="nota" role="status">{copiado}</span>
        </div>
        <p className="nota">Você pode editar o texto aqui antes de copiar. Se mudar alguma opção ao lado, a mensagem é gerada de novo.</p>
      </div>
    </div>

    <h2 style={{ marginTop: 26 }}>Opções da cotação</h2>
    <Opcoes opcoes={c.opcoes} set={o => muda({ opcoes: o })} destaque={c.destaque} setDestaque={d => muda({ destaque: d })} />
    <div className="acoes" style={{ marginTop: 30 }}><button className="btn perigo pq" onClick={async () => { if (confirm('Excluir esta cotação?')) { await excluirCotacao(id); r.replace('/'); } }}>Excluir cotação</button></div>
    <div className="fixo-mob nao-imprime">
      <button className="btn" onClick={copiar}>{copiado ? (copiado.startsWith('Mensagem') ? 'Copiada ✓' : 'Copie no texto') : 'Copiar'}</button>
      <a className="btn verde" href={tel ? linkWhats(tel, final) : 'https://wa.me/?text=' + encodeURIComponent(final)} target="_blank" rel="noreferrer">WhatsApp</a>
    </div>
  </>;
}
export default function Page() { return <Moldura><Cotacao /></Moldura>; }
