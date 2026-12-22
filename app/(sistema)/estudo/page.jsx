'use client';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, Plus, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import { useAcesso } from '@/components/Moldura';
import { Titulo, Seg, Carregando } from '@/components/ui';
import { Dinheiro } from '@/components/fin';
import PaginasPdf from '@/components/PaginasPdf';
import BotaoPdf from '@/components/BotaoPdf';
import { confirmar } from '@/lib/avisos';
import { atualizarCotacao, contatosEquipe, lerCotacao, listarCotacoes, listarProdutos, numeroTxt } from '@/lib/dados';
import { COPART_CURTO } from '@/lib/opcoes';
import { consultorDe, linkWhats } from '@/lib/contato';
import { nomeArquivo } from '@/lib/gerar-pdf';
import { brl } from '@/lib/format';
import { SERVICOS, TIPOS, USO_PADRAO, ESTUDO_VAZIO, MAX_CENARIOS, novoCenario, calcular, conclusaoFinal, cenariosDaCotacao, estudoDaCotacao } from '@/lib/estudo';
import { montarEstudo, DISC_ESTUDO } from '@/lib/estudo-pdf.jsx';

const LOCAL = 'seletto:estudo';
const inicial = () => ({ ...ESTUDO_VAZIO, cenarios: [novoCenario({ operadora: 'Amil', nome: 'Amil Prata', tipo: 't' }), novoCenario({ operadora: 'Amil', nome: 'Amil Prata', tipo: 'p' })] });

function Estudo() {
  const q = useSearchParams(), r = useRouter(), id = q.get('cot'), eu = useAcesso();
  const [e, setE] = useState(null), [cot, setCot] = useState(null), [cots, setCots] = useState([]), [prods, setProds] = useState([]), [eq, setEq] = useState(null), [erro, setErro] = useState(''), [salvo, setSalvo] = useState(''), [nPag, setNPag] = useState(1);
  const pend = useRef(null), tm = useRef();

  useEffect(() => { listarProdutos().then(l => setProds(l.filter(p => p.ativo !== false))).catch(() => {}); contatosEquipe().then(setEq).catch(() => setEq({})); listarCotacoes().then(setCots).catch(() => {}); }, []);
  // grava na cotação (dentro de cfg) ou, sem cotação, neste navegador
  const gravar = useRef(null);
  gravar.current = async () => {
    clearTimeout(tm.current); const p = pend.current; if (!p) return; pend.current = null;
    try {
      if (p.id) { const c = await lerCotacao(p.id); if (!c) throw new Error('cotação não encontrada'); await atualizarCotacao(p.id, { cfg: { ...c.cfg, estudo: p.e } }); }
      else localStorage.setItem(LOCAL, JSON.stringify(p.e));
      setSalvo('Salvo');
    } catch (x) { pend.current ??= p; setSalvo('Erro ao salvar: ' + x.message); }
  };
  useEffect(() => {
    let vivo = true; setErro(''); setSalvo(''); setE(null); setCot(null);
    if (id) lerCotacao(id).then(c => { if (!vivo) return; if (!c) return setErro('Cotação não encontrada.'); setCot(c); setE(c.cfg?.estudo ? { ...ESTUDO_VAZIO, ...c.cfg.estudo } : estudoDaCotacao(c)); }).catch(x => vivo && setErro(x.message));
    else { let g = null; try { g = JSON.parse(localStorage.getItem(LOCAL)); } catch {} setE(g?.cenarios ? { ...ESTUDO_VAZIO, ...g } : inicial()); }
    return () => { vivo = false; gravar.current(); };
  }, [id]);
  const muda = patch => { const n = { ...e, ...patch }; setE(n); pend.current = { id, e: n }; setSalvo('Salvando…'); clearTimeout(tm.current); tm.current = setTimeout(() => gravar.current(), 700); };

  const res = useMemo(() => e && calcular(e), [e]);
  const paginas = useMemo(() => e && res ? montarEstudo({ ...e, numero: cot ? numeroTxt(cot.numero) : '' }, res) : [], [e, res, cot]);
  if (erro) return <p className="erro">{erro}</p>;
  if (!e) return <Carregando kpis={0} />;

  const cen = (i, p) => muda({ cenarios: e.cenarios.map((c, j) => j === i ? { ...c, ...p } : c) });
  const custo = (g, s, v) => { const m = { ...(e.custos[g.chave] || {}) }; if (v == null || v === g.itens[s]?.valor) delete m[s]; else m[s] = v; muda({ custos: { ...e.custos, [g.chave]: m } }); };
  const daCot = cot ? cenariosDaCotacao(cot) : [], cheio = e.cenarios.length >= MAX_CENARIOS;
  const planos = [...prods, ...e.cenarios.filter(c => c.nome && !prods.some(p => p.nome === c.nome && p.operadora === c.operadora))];
  const operadoras = [...new Set(planos.map(p => p.operadora))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const adicionar = () => { const u = e.cenarios.at(-1) || { operadora: 'Amil', nome: 'Amil Prata', acomodacao: 'Enfermaria' }, usados = e.cenarios.filter(c => c.nome === u.nome && c.acomodacao === u.acomodacao).map(c => c.tipo); muda({ cenarios: [...e.cenarios, novoCenario({ operadora: u.operadora, nome: u.nome, produtoKoter: u.produtoKoter, acomodacao: u.acomodacao, tipo: ['t', 'p', 's'].find(t => !usados.includes(t)) || 't' })] }); };
  const alterna = c => { const tem = e.cenarios.some(x => x.id === c.id); muda({ cenarios: tem ? e.cenarios.filter(x => x.id !== c.id) : [...e.cenarios.filter(x => x.mensalidade > 0), c] }); };
  const k = consultorDe(eq?.[cot?.criadoPor] || eq?.[eu.id]), quem = e.cliente || res.plano;
  const wa = linkWhats(k.whatsapp, `Olá, ${k.nome.split(' ')[0]}! Vi o estudo de coparticipação${res.plano ? ` do ${res.plano}` : ''} e quero conversar sobre as opções.`);
  const pronto = res.opcoes.length > 0 && !res.pendencias.length, texto = conclusaoFinal(e, res), chave = JSON.stringify(e);
  const botao = pronto && eq && <BotaoPdf nome={nomeArquivo('Estudo de coparticipação', quem)} chave={chave} />;

  return <>
    {cot && <Link className="volta-l" href={`/cotacao/${cot.id}`}><ChevronLeft size={16} />Cotação de {cot.perfil?.nome || cot.perfil?.empresa || numeroTxt(cot.numero)}</Link>}
    <Titulo sub={<>Compare o custo do ano com coparticipação total, parcial ou sem, e envie o resultado em PDF.<span role="status">{salvo && ' ' + salvo + (salvo === 'Salvo' ? '.' : '')}</span></>}
      acoes={<button className="btn sec pq" onClick={async () => { if (await confirmar({ titulo: 'Recomeçar o estudo?', texto: 'As opções, o uso e os valores voltam ao início.', acao: 'Recomeçar' })) muda(cot ? estudoDaCotacao(cot) : inicial()); }}><RotateCcw size={15} />Recomeçar</button>}>Estudo de coparticipação</Titulo>
    <div className="oficina com-fixo estudo">
      <div className="grid">
        <div className="card"><h2>Cliente</h2><div className="campos">
          <div><label htmlFor="ec">Nome que vai no PDF</label><input id="ec" value={e.cliente} onChange={x => muda({ cliente: x.target.value })} placeholder="Ex.: Família Andrade" /></div>
          <div><label htmlFor="ev">Vidas no plano</label><input id="ev" type="number" min="1" value={e.vidas ?? ''} onChange={x => muda({ vidas: x.target.value === '' ? null : Math.max(1, parseInt(x.target.value) || 1) })} placeholder="Ex.: 3" /></div>
          <div><label htmlFor="eo">Cotação</label><select id="eo" value={id || ''} onChange={x => r.push(x.target.value ? `/estudo?cot=${x.target.value}` : '/estudo')}><option value="">Sem cotação, digitar os valores</option>{cots.filter(c => c.id === id || c.opcoes.some(o => o.mods?.length)).map(c => <option key={c.id} value={c.id}>{numeroTxt(c.numero)} · {c.perfil?.nome || c.perfil?.empresa || 'Cliente'}</option>)}</select></div>
        </div></div>

        <div className="card"><h2>Opções para comparar</h2>
          {daCot.length > 0 && <><p className="rot">Da cotação</p><div className="chips" style={{ marginBottom: 18 }}>{daCot.map(c => { const on = e.cenarios.some(x => x.id === c.id); return <button key={c.id} type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on} disabled={!on && cheio} onClick={() => alterna(c)}>{c.nome}{c.acomodacao ? ` ${c.acomodacao}` : ''}, {COPART_CURTO[c.tipo].toLowerCase()}</button>; })}</div></>}
          <div className="cens">{e.cenarios.map((c, i) => <fieldset key={c.id} className="cen"><legend className="sr">Opção {i + 1}</legend>
            <div className="cen-t"><b>Opção {i + 1}</b>{e.cenarios.length > 1 && <button type="button" className="link" aria-label={`Remover a opção ${i + 1}`} onClick={() => muda({ cenarios: e.cenarios.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>}</div>
            <div className="campos">
              <div><label htmlFor={'pl' + i}>Plano</label><select id={'pl' + i} value={c.nome ? c.operadora + '|' + c.nome : ''} onChange={x => { const [operadora, nome] = x.target.value.split('|'); cen(i, { operadora, nome, produtoKoter: undefined }); }}>{!c.nome && <option value="">Escolha…</option>}{operadoras.map(o => <optgroup key={o} label={o}>{[...new Set(planos.filter(p => p.operadora === o).map(p => p.nome))].map(n => <option key={n} value={o + '|' + n}>{n}</option>)}</optgroup>)}</select></div>
              <div><label htmlFor={'ac' + i}>Acomodação</label><select id={'ac' + i} value={c.acomodacao} onChange={x => cen(i, { acomodacao: x.target.value })}>{[...new Set(['Enfermaria', 'Apartamento', '', c.acomodacao])].map(a => <option key={a} value={a}>{a || 'Não informar'}</option>)}</select></div>
              <div><label htmlFor={'me' + i}>Mensalidade</label><Dinheiro id={'me' + i} value={c.mensalidade} onChange={v => cen(i, { mensalidade: v })} placeholder="0,00" /></div>
            </div>
            <div style={{ marginTop: 14 }}><p className="rot">Coparticipação</p><Seg rotulo={`Coparticipação da opção ${i + 1}`} valor={c.tipo} onChange={t => cen(i, { tipo: t })} itens={TIPOS} /></div>
          </fieldset>)}</div>
          {!cheio && <button type="button" className="btn sec pq" style={{ marginTop: 16 }} onClick={adicionar}><Plus size={15} />Adicionar opção</button>}
        </div>

        <div className="card"><h2>Uso do plano em 12 meses</h2>
          <p className="nota" style={{ marginTop: -6 }}>{res.grupos.length ? 'Os valores por uso vêm da tabela da operadora, sempre pelo máximo. Mude o que quiser. Para voltar ao valor da tabela, apague o campo.' : 'Preencha a mensalidade de uma opção com coparticipação para ver os valores por uso.'}</p>
          <div className="rolagem"><table className="tabela uso-t"><thead><tr><th>Serviço</th><th>Vezes no ano</th>{res.grupos.map(g => <th key={g.chave}>{g.nome}<br />{COPART_CURTO[g.tipo]}</th>)}</tr></thead>
            <tbody>{SERVICOS.filter(s => s.id !== 'terapiaEsp' || res.uso[s.id] > 0 || res.grupos.some(g => g.itens.terapiaEsp && !g.itens.terapiaEsp.fora)).map(s => <tr key={s.id} className={res.uso[s.id] > 0 ? '' : 'zero'}><td><label htmlFor={'q' + s.id}>{s.nome}</label></td>
              <td><input id={'q' + s.id} type="number" min="0" inputMode="numeric" value={e.uso[s.id] ?? ''} onChange={x => muda({ uso: { ...e.uso, [s.id]: x.target.value === '' ? 0 : Math.max(0, parseInt(x.target.value) || 0) } })} onFocus={x => x.target.select()} /></td>
              {res.grupos.map(g => { const c = g.custos[s.id]; return <td key={g.chave}><label className="sr" htmlFor={g.chave + s.id}>{s.nome}, valor por uso, {g.nome} {COPART_CURTO[g.tipo]}</label><Dinheiro id={g.chave + s.id} value={c.valor} onChange={v => custo(g, s.id, v)} placeholder="0,00" />
                <small>{c.mudou ? `Tabela: ${brl(c.tabela.valor)}` : c.tabela ? c.tabela.fora ? 'Fora da tabela' : c.tabela.valor === 0 ? 'Isento' : c.tabela.texto.replace(/ por .*/, '') : 'Digite o valor'}</small></td>; })}</tr>)}</tbody>
            {res.grupos.length > 0 && <tfoot><tr><td colSpan={2}>Coparticipação no ano</td>{res.grupos.map(g => <td key={g.chave}><b>{brl(g.total)}</b></td>)}</tr></tfoot>}</table></div>
          {res.grupos.some(g => !g.tabela) && <p className="aviso am" style={{ marginTop: 14 }}>{[...new Set(res.grupos.filter(g => !g.tabela).map(g => g.nome || 'Plano sem nome'))].join(', ')}: o sistema não tem tabela para esta coparticipação. Digite os valores por uso.</p>}
          <div className="acoes" style={{ marginTop: 14 }}><button type="button" className="btn sec pq" onClick={() => muda({ uso: { ...USO_PADRAO }, custos: {} })}><Undo2 size={15} />Voltar ao uso e aos valores padrão</button></div>
        </div>

        {res.opcoes.length > 0 && <div className="card"><h2>Conclusão</h2>
          <label className="sr" htmlFor="cc">Conclusão</label><textarea id="cc" rows={7} value={texto} onChange={x => muda({ conclusao: { base: res.conclusao, texto: x.target.value } })} />
          <div className="entre" style={{ margin: '10px 0 0' }}><span className="nota">Se os números mudarem, o texto é escrito de novo.</span>{texto !== res.conclusao && <button type="button" className="btn sec pq" onClick={() => muda({ conclusao: null })}><Undo2 size={15} />Desfazer edições</button>}</div>
        </div>}
      </div>

      <div className="previa"><div className="card">
        <div className="topo-pv">{res.opcoes.length ? <div className="res-pv">{res.opcoes.map(o => <div key={o.n}><small>{o.titulo}</small><b>{brl(o.total)}</b><small>no ano</small></div>)}</div> : <b>Prévia do PDF</b>}</div>
        {res.pendencias.length > 0 && <div className="aviso am pend-pv" role="status">{res.pendencias.map(p => <div key={p}>{p}</div>)}</div>}
        <div className="papel">{paginas.length ? <PaginasPdf aoContar={setNPag} paginas={paginas} wa={wa} disc={DISC_ESTUDO} consultor={k} /> : <p className="nota">Preencha a mensalidade para ver o estudo.</p>}</div>
        <div className="pe-pv"><span className="so-desk">{botao}</span><span className="nota">{pronto ? `${nPag} ${nPag === 1 ? 'página' : 'páginas'}. O arquivo sai igual à prévia.` : 'Complete o que falta para baixar o PDF.'}</span></div>
      </div></div>
    </div>
    {botao && <div className="fixo-mob nao-imprime">{botao}</div>}
  </>;
}
export default function Page() { return <Suspense><Estudo /></Suspense>; }
