'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAcesso, ehAdmin } from '@/components/Moldura';
import Perfil from '@/components/Perfil';
import Opcoes from '@/components/Opcoes';
import { lerCotacao, atualizarCotacao, excluirCotacao, listarContratos, STATUS, MOTIVOS_PERDA, numeroTxt } from '@/lib/dados';
import { avisar, confirmar } from '@/lib/avisos';
import { gerarMensagem, CFG_PADRAO, PERFIL_PADRAO } from '@/lib/mensagem';
import { hospitaisDe, menorTotal, opcaoDaVenda } from '@/lib/opcoes';
import { linkWhats, whatsCliente } from '@/lib/contato';
import { brl, dataBR } from '@/lib/format';
import { linksDe } from '@/lib/links';
import { mensagemBoasVindas } from '@/lib/mensagem';
import { Copy, ChevronLeft, MessageCircle, FileText, ExternalLink, Trash2, Undo2, Scale } from 'lucide-react';
import { Iniciais, Carregando, Seg } from '@/components/ui';
import PaginasPdf from '@/components/PaginasPdf';
import BotaoPdf from '@/components/BotaoPdf';
import { montarPaginas } from '@/lib/pdf-layout.jsx';
import { usePdfCotacao } from '@/components/usePdfCotacao';

const S = (id, lab, v, set, o) => <div><label htmlFor={id}>{lab}</label><select id={id} value={v} onChange={e => set(e.target.value)}>{o.map(x => <option key={x[0]} value={x[0]}>{x[1]}</option>)}</select></div>;

function Cotacao() {
  const { id } = useParams(), r = useRouter();
  const [nPag, setNPag] = useState(1);
  const [c, setC] = useState(null), [erro, setErro] = useState(''), [salvo, setSalvo] = useState(''), [copiado, setCop] = useState(''), [modo, setModo] = useState('vr'), [pTab, setPTab] = useState(true), [pCar, setPCar] = useState(false), [texto, setTexto] = useState(null), [aba, setAba] = useState('wa');
  const pend = useRef({}), pdf = usePdfCotacao(c);
  const tm = useRef(), admin = ehAdmin(useAcesso()), [contrato, setContrato] = useState(null);
  useEffect(() => { if (admin) listarContratos().then(l => setContrato(l.find(x => x.cotacaoId === id) || null)).catch(() => {}); }, [admin, id]);
  useEffect(() => { lerCotacao(id).then(x => x ? setC({ ...x, perfil: { ...PERFIL_PADRAO, ...x.perfil }, cfg: { ...CFG_PADRAO, ...x.cfg } }) : setErro('Cotação não encontrada.')).catch(e => setErro(e.message)); }, [id]);
  function muda(patch) {
    // a mensagem editada à mão só é refeita quando a mudança altera o texto (telefone e situação não alteram)
    const novo = { ...c, ...patch }, gera = x => gerarMensagem({ opcoes: x.opcoes, perfil: x.perfil, cfg: x.cfg, destaque: x.destaque });
    if (texto != null && gera(novo) !== gera(c)) setTexto(null);
    setC(x => ({ ...x, ...patch })); setSalvo('Salvando…');
    clearTimeout(tm.current); pend.current = { ...pend.current, ...patch }; tm.current = setTimeout(() => { const p = pend.current; pend.current = {}; return atualizarCotacao(id, p).then(() => setSalvo('Salvo')).catch(e => { pend.current = { ...p, ...pend.current }; setSalvo('Erro ao salvar: ' + e.message); }); }, 600);
  }
  const msg = useMemo(() => c && gerarMensagem({ opcoes: c.opcoes, perfil: c.perfil, cfg: c.cfg, destaque: c.destaque }), [c]);
  if (erro) return <p className="erro">{erro}</p>;
  if (!c) return <Carregando kpis={0} />;
  const final = texto ?? msg, cfg = c.cfg, uc = (k, v) => muda({ cfg: { ...cfg, [k]: v } }), temValores = c.opcoes.some(o => o.mods.length);
  const tel = whatsCliente(c.perfil.telefone);
  async function copiar() { try { await navigator.clipboard.writeText(final); setCop('Mensagem copiada.'); avisar('Mensagem copiada. É só colar no WhatsApp.'); } catch { setCop('Não consegui copiar. Selecione o texto e copie.'); } setTimeout(() => setCop(''), 3000); }
  const linkMsg = tel ? linkWhats(tel, final) : 'https://wa.me/?text=' + encodeURIComponent(final), modoPdf = temValores ? modo : 'r', nOps = c.opcoes.filter(o => o.incluir !== false).length;
  const paginas = aba === 'pdf' ? montarPaginas(c, modoPdf, { tabelaCopart: pTab, tabelaCarencia: pCar }) : [];
  return <>
    <Link className="volta-l" href="/"><ChevronLeft size={16} />Cotações</Link>
    <div className="cabec"><div className="entre">
      <div style={{ display: 'flex', gap: 15, alignItems: 'center' }}><Iniciais nome={c.perfil.nome || c.perfil.empresa} g /><div><h1>{c.perfil.nome || c.perfil.empresa || 'Cliente'}</h1>
        <p className="nota">{numeroTxt(c.numero)} · {dataBR(c.criadaEm)}{c.koter?.cotacao && <> · Koter nº {c.koter.cotacao}</>}<span role="status">{salvo && ' · ' + salvo}</span></p></div></div>
      <div className="flex">
        {temValores && <Link className="btn sec pq" href={`/estudo?cot=${id}`}><Scale size={15} />Estudo de coparticipação</Link>}
        <label className="sr" htmlFor="sts">Situação</label>
        <select id="sts" className={`sit s-${c.status}`} value={c.status} onChange={e => { const s = e.target.value, p = { status: s }; if (s === 'fechada' && !c.valorFechado) { const o = opcaoDaVenda(c); if (o) { p.valorFechado = menorTotal(o); p.produtoFechado = o.nome; } } muda(p); }}>{STATUS.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select>
      </div>
    </div></div>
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

    <div className="oficina com-fixo">
      <div className="grid">
        {aba === 'wa' ? <div className="card"><h2>Ajustar a mensagem</h2>
          <div className="campos">
            {S('tp', 'Tipo', cfg.tipo, v => uc('tipo', v), [['cot', 'Cotação completa'], ['valores', 'Só valores'], ['rede', 'Só rede credenciada']])}
            {S('ab', 'Abertura', cfg.abre, v => uc('abre', v), [['aguardar', 'Obrigado por aguardar'], ['comb', 'Conforme combinamos'], ['atraso', 'Desculpa pela demora'], ['follow', 'Cliente não respondeu'], ['nova', 'Nova simulação de vidas']])}
            {S('fc', 'Fechamento', cfg.fecha, v => uc('fecha', v), [['conte', 'Conte comigo'], ['avancar', 'Perguntar qual opção e avançar'], ['disp', 'Fico à disposição']])}
            {S('ft', 'Formato', cfg.fmt, v => uc('fmt', v), [['wa', 'WhatsApp (negrito)'], ['simples', 'Texto simples']])}
          </div>
          <p className="rot" style={{ marginTop: 18 }}>Incluir na mensagem</p>
          <div className="chips">{[['cop', 'Coparticipação'], ['abr', 'Abrangência'], ['acom', 'Enfermaria x apartamento'], ['resumo', 'Resumo das opções'], ['dest', 'Meu destaque']].map(([k, t]) => <button key={k} type="button" className={`chip${cfg[k] ? ' on' : ''}`} aria-pressed={!!cfg[k]} onClick={() => uc(k, !cfg[k])}>{t}</button>)}</div>
        </div> : <div className="card"><h2>Ajustar o PDF</h2>
          <Seg cheio rotulo="O que vai no PDF" valor={modoPdf} onChange={setModo} itens={[['vr', 'Valores e rede'], ['vf', 'Por faixa etária'], ['r', 'Só rede']].filter(x => temValores || x[0] === 'r')} />
          <p className="rot" style={{ marginTop: 18 }}>Incluir no PDF</p>
          <div className="chips">
            {temValores && modoPdf !== 'r' && <button type="button" className={`chip${pTab ? ' on' : ''}`} aria-pressed={pTab} onClick={() => setPTab(!pTab)}>Tabela de coparticipação</button>}
            <button type="button" className={`chip${pCar ? ' on' : ''}`} aria-pressed={pCar} onClick={() => setPCar(!pCar)}>Carências</button>
          </div>
          <p className="nota" style={{ margin: '16px 0 0' }}>Quer mandar só as tabelas, sem o nome do cliente? <Link href="/tabelas">Abrir Tabelas</Link></p>
        </div>}
        <details className="dobra" open><summary>Opções da cotação<small>{nOps} {nOps === 1 ? 'incluída' : 'incluídas'}</small></summary><div><Opcoes opcoes={c.opcoes} set={o => muda({ opcoes: o })} destaque={c.destaque} setDestaque={d => muda({ destaque: d })} /></div></details>
        <details className="dobra" open><summary>Cliente<small>{c.perfil.empresa}</small></summary><div><Perfil perfil={c.perfil} set={p => muda({ perfil: p })} hospitais={hospitaisDe(c.opcoes)} /></div></details>
        <div><button className="btn perigo pq" onClick={async () => { if (await confirmar({ titulo: 'Excluir esta cotação?', texto: 'Isso não pode ser desfeito.', acao: 'Excluir' })) { await excluirCotacao(id); r.replace('/'); } }}><Trash2 size={15} />Excluir cotação</button></div>
      </div>
      <div className="previa"><div className="card">
        <div className="topo-pv"><Seg rotulo="Prévia" valor={aba} onChange={setAba} itens={[['wa', <><MessageCircle size={16} />WhatsApp</>], ['pdf', <><FileText size={16} />PDF</>]]} />
          {aba === 'wa' ? texto != null && <button className="btn sec pq" onClick={() => setTexto(null)}><Undo2 size={15} />Desfazer edições</button> : <Link className="btn sec pq" href={`/cotacao/${id}/pdf?modo=${modoPdf}&tab=${pTab ? 1 : 0}${pCar ? '&car=1' : ''}`} target="_blank"><ExternalLink size={15} />Tela cheia</Link>}</div>
        {aba === 'wa' ? <>
          <div className="zap"><label className="sr" htmlFor="tx">Mensagem</label><textarea id="tx" className="balao" value={final} onChange={e => setTexto(e.target.value)} /></div>
          <div className="pe-pv"><button className="btn so-desk" onClick={copiar}><Copy size={17} />Copiar mensagem</button>
            <a className="btn verde so-desk" href={linkMsg} target="_blank" rel="noreferrer">Abrir no WhatsApp</a>
            <span className="nota">Dá para editar o texto aí em cima. Mudar uma opção gera a mensagem de novo.</span></div>
        </> : <>
          <div className="papel">{nOps ? <PaginasPdf aoContar={setNPag} paginas={paginas} wa={pdf.wa} consultor={pdf.consultor} /> : <p className="nota">Inclua pelo menos uma opção para ver o PDF.</p>}</div>
          <div className="pe-pv">{nOps > 0 && pdf.pronto && <BotaoPdf nome={pdf.nome} chave={JSON.stringify([modoPdf, pTab, pCar, c.opcoes, c.perfil, c.destaque])} />}<span className="nota">{nPag} {nPag === 1 ? 'página' : 'páginas'}. O arquivo sai igual à prévia.</span></div>
        </>}
      </div></div>
    </div>
    {aba === 'wa' && <div className="fixo-mob nao-imprime">
      <button className="btn" onClick={copiar}>{copiado ? (copiado.startsWith('Mensagem') ? 'Copiada ✓' : 'Copie no texto') : 'Copiar'}</button>
      <a className="btn verde" href={linkMsg} target="_blank" rel="noreferrer">WhatsApp</a>
    </div>}
  </>;
}
export default function Page() { return <Cotacao />; }
