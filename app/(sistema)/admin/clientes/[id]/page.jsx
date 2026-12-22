'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Pct, Dinheiro, SITUACAO_CLS } from '@/components/fin';
import { Titulo, Carregando, Iniciais, Kpi } from '@/components/ui';
import { HandCoins, Hourglass, CalendarClock, Wallet, ChevronLeft } from 'lucide-react';
import { lerContrato, salvarContrato, excluirContrato, lerConfigFin, lerCotacao } from '@/lib/dados';
import { avisar, avisarErro, confirmar } from '@/lib/avisos';
import { vidasDe } from '@/lib/mensagem';
import { brl } from '@/lib/format';
import { linkWhats, whatsCliente } from '@/lib/contato';
import { ORIGENS, PARENTESCOS, ACOMODACOES, COPARTS, ETAPAS, BENEF_VAZIO, idade } from '@/lib/ficha';
import { CONFIG_PADRAO, MODALIDADES, OPERADORAS_FIN, regraDe, gerarParcelas, resumoContrato, reajusteDe, dataTxt, pctTxt, hojeISO, addMeses, r2 } from '@/lib/financeiro';

const VAZIO = { empresa: '', cnpj: '', responsavel: '', telefone: '', email: '', nascimento: '', cidade: '', endereco: '', origem: '', indicadoPor: '', aberturaCnpj: '', proposta: '', acomodacao: '', copart: '', diaVencimento: null, beneficiarios: [], etapas: {}, modalidade: 'pme', operadora: '', plano: '', vidas: null, fatura: null, base: null, imposto: null, vigencia: '', parcelas: [], reajustes: [], obs: '', cancelado: false };

function Contrato() {
  const { id } = useParams(), q = useSearchParams(), r = useRouter(), novo = id === 'novo';
  const [verR, setVerR] = useState(false), [c, setC] = useState(null), [cfg, setCfg] = useState(CONFIG_PADRAO), [salvo, setSalvo] = useState(''), [erro, setErro] = useState(''), [reaj, setReaj] = useState({ pct: null, novaFatura: null, obs: '' });
  const t = useRef(null), pronto = useRef(false);
  useEffect(() => { (async () => {
    try {
      const k = { ...CONFIG_PADRAO, ...(await lerConfigFin() || {}) }; setCfg(k);
      if (!novo) { const x = await lerContrato(id); if (!x) return setErro('Cliente não encontrado.'); setC(x); return; }
      let n = { ...VAZIO, imposto: k.imposto };
      const cot = q.get('cot') && await lerCotacao(q.get('cot'));
      if (cot) {
        const o = cot.opcoes.find(o => o.nome === cot.produtoFechado) || cot.opcoes.find(o => o.key === cot.destaque);
        n = { ...n, empresa: cot.perfil.empresa || cot.perfil.nome || '', responsavel: cot.perfil.nome || '', telefone: cot.perfil.telefone || '', operadora: o?.operadora || '', plano: cot.produtoFechado || o?.nome || '', acomodacao: /apart/i.test(o?.acomodacao || '') ? 'Apartamento' : /enferm/i.test(o?.acomodacao || '') ? 'Enfermaria' : '', fatura: cot.valorFechado ?? null, vidas: vidasDe(cot.opcoes).total || null, cotacaoId: cot.id };
      }
      setC(n);
    } catch (e) { setErro(e.message); }
  })(); }, [id]); // eslint-disable-line
  useEffect(() => {
    if (!c || novo) return;
    if (!pronto.current) { pronto.current = true; return; }
    clearTimeout(t.current); setSalvo('Salvando…');
    t.current = setTimeout(() => salvarContrato(c).then(() => setSalvo('Salvo')).catch(e => setSalvo('Erro ao salvar: ' + e.message)), 600);
  }, [c, novo]);
  if (erro) return <div className="erro">{erro}</div>;
  if (!c) return <Carregando />;
  const muda = p => setC(x => ({ ...x, ...p }));
  const mudaP = (i, p) => setC(x => ({ ...x, parcelas: x.parcelas.map((y, j) => j === i ? { ...y, ...p } : y) }));
  const res = resumoContrato(c), aniv = reajusteDe(c, hojeISO(), cfg.avisoReajusteDias), regra = regraDe(cfg, c.modalidade, c.operadora);
  const refazer = async () => { if (c.parcelas.some(p => p.recebidoEm) && !await confirmar({ titulo: 'Refazer todas as parcelas?', texto: 'Já tem parcela recebida. Refazer apaga os recebimentos registrados neste cliente.', acao: 'Refazer' })) return; muda({ parcelas: gerarParcelas(regra, c.vigencia) }); };
  async function criar() {
    if (!c.empresa.trim()) return avisarErro('Preencha o nome da empresa ou do cliente.');
    try { const n = await salvarContrato({ ...c, parcelas: c.parcelas.length ? c.parcelas : gerarParcelas(regra, c.vigencia) }); r.replace(`/admin/clientes/${n.id}`); } catch (e) { avisarErro('Não consegui salvar: ' + e.message); }
  }
  const mudaB = (i, p) => setC(x => ({ ...x, beneficiarios: x.beneficiarios.map((y, j) => j === i ? { ...y, ...p } : y) }));
  const benef = c.beneficiarios || [], tel = whatsCliente(c.telefone);
  const Sel = (k, rot, ops) => <div><label htmlFor={k}>{rot}</label><select id={k} value={c[k] || ''} onChange={e => muda({ [k]: e.target.value })}><option value="">—</option>{ops.map(o => <option key={o}>{o}</option>)}</select></div>;
  const F = (k, rot, tipo = 'text', extra = {}) => <div><label htmlFor={k}>{rot}</label><input id={k} type={tipo} value={c[k] ?? ''} onChange={e => muda({ [k]: tipo === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value })} {...extra} /></div>;
  return <>
    <Link className="volta-l" href="/admin/clientes"><ChevronLeft size={16} />Clientes</Link>
    <div className="cabec"><div className="entre"><div style={{ display: 'flex', gap: 15, alignItems: 'center' }}>{!novo && <Iniciais nome={c.empresa} g />}<div><h1>{novo ? 'Novo cliente' : c.empresa || 'Sem nome'}</h1>
      {!novo && <p className="nota"><span className={`pill ${SITUACAO_CLS[res.situacao] || ''}`} style={{ marginRight: 8 }}>{res.situacao}</span>{[c.plano || c.operadora, c.vidas && `${c.vidas} vidas`].filter(Boolean).join(' · ')} <span role="status">{salvo && '· ' + salvo}</span></p>}</div></div>
      <div className="acoes">{c.cotacaoId && <Link className="btn sec pq" href={`/cotacao/${c.cotacaoId}`}>Cotação de origem</Link>}{!novo && <Link className="btn sec pq" href={`/admin/relatorio?r=cliente&c=${c.id}`}>Relatório</Link>}{!novo && <Link className="btn pq" href={`/nova?cliente=${c.id}`}>Nova cotação</Link>}</div></div></div>

    {!novo && <div className="kpis">
      <Kpi icone={Wallet} valor={brl(res.liquido)} rotulo="Comissão líquida total" nota={pctTxt(res.totalPct) + ' da base'} />
      <Kpi icone={HandCoins} tom="verde" valor={brl(res.recebido)} rotulo="Já recebido" />
      <Kpi icone={Hourglass} tom="ciano" valor={brl(res.falta)} rotulo="Falta receber" />
      <Kpi icone={CalendarClock} tom="amarelo" valor={aniv ? dataTxt(aniv.data) : '—'} rotulo="Próximo reajuste" nota="aniversário do contrato" />
    </div>}

    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="card"><h2>Cliente</h2><div className="campos">
        {F('empresa', 'Empresa ou cliente')}{F('cnpj', 'CNPJ ou CPF', 'text', { inputMode: 'numeric' })}
        {c.modalidade === 'pme' && F('aberturaCnpj', 'Abertura do CNPJ', 'date')}
        {F('responsavel', 'Responsável')}{F('nascimento', 'Nascimento do responsável', 'date')}
        <div><label htmlFor="telefone">WhatsApp</label><div className="tel-wa"><input id="telefone" type="tel" inputMode="tel" value={c.telefone || ''} onChange={e => muda({ telefone: e.target.value })} placeholder="(71) 99999-9999" />{tel && <a className="btn verde pq" href={linkWhats(tel)} target="_blank" rel="noreferrer" aria-label="Abrir conversa no WhatsApp">WhatsApp</a>}</div></div>
        {F('email', 'E-mail', 'email')}{F('cidade', 'Cidade')}
        <div style={{ gridColumn: '1/-1' }}>{F('endereco', 'Endereço (opcional)')}</div>
        {Sel('origem', 'Como chegou', ORIGENS)}{(c.origem === 'Indicação' || c.indicadoPor) && F('indicadoPor', 'Indicado por')}
      </div></div>
      <div className="card"><h2>Contrato</h2><div className="campos">
        <div><label htmlFor="md">Modalidade</label><select id="md" value={c.modalidade} onChange={e => muda({ modalidade: e.target.value })}>{MODALIDADES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
        <div><label htmlFor="op">Operadora ou administradora</label><input id="op" list="ops" value={c.operadora} onChange={e => muda({ operadora: e.target.value })} /><datalist id="ops">{OPERADORAS_FIN.map(o => <option key={o} value={o} />)}</datalist></div>
        {F('plano', 'Plano')}{Sel('acomodacao', 'Acomodação', ACOMODACOES)}{Sel('copart', 'Coparticipação', COPARTS)}
        {F('vidas', 'Vidas', 'number', { min: 1, placeholder: benef.length ? String(benef.length) : '' })}{F('proposta', 'Nº da proposta ou contrato')}
        {F('diaVencimento', 'Dia do vencimento da fatura', 'number', { min: 1, max: 31 })}
        <div><label htmlFor="ft">Valor da fatura (mensal)</label><Dinheiro id="ft" value={c.fatura} onChange={v => muda({ fatura: v })} /></div>
        <div><label htmlFor="vg">Vigência (1º pagamento)</label><input id="vg" type="date" value={c.vigencia || ''} onChange={e => muda({ vigencia: e.target.value })} /></div>
        <div><label htmlFor="bs">Base da comissão</label><Dinheiro id="bs" value={c.base} onChange={v => muda({ base: v })} placeholder={c.fatura != null ? Number(c.fatura).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) + ' (a fatura)' : 'igual à fatura'} /></div>
        <div><label htmlFor="im">Imposto</label><Pct id="im" value={c.imposto} onChange={v => muda({ imposto: v })} placeholder={pctTxt(cfg.imposto)} /></div>
      </div></div>
    </div>

    <div className="card" style={{ marginTop: 16 }}>
      <div className="entre" style={{ marginBottom: 10 }}><h2 style={{ margin: 0 }}>Beneficiários {benef.length > 0 && <span className="nota">({benef.length})</span>}</h2><button className="btn sec pq" onClick={() => muda({ beneficiarios: [...benef, { ...BENEF_VAZIO(), parentesco: benef.length ? 'Cônjuge' : 'Titular', nome: benef.length ? '' : c.responsavel || '', nascimento: benef.length ? '' : c.nascimento || '' }] })}>+ Beneficiário</button></div>
      {!benef.length ? <p className="nota" style={{ margin: 0 }}>Cadastre as vidas do plano. Com as datas de nascimento, o sistema mostra os aniversariantes do mês e já preenche as idades na próxima cotação.</p> : <div className="benef">{benef.map((b, i) => <div key={i} className="b">
        <div><label htmlFor={'bn' + i}>Nome</label><input id={'bn' + i} value={b.nome} onChange={e => mudaB(i, { nome: e.target.value })} /></div>
        <div><label htmlFor={'bp' + i}>Parentesco</label><select id={'bp' + i} value={b.parentesco} onChange={e => mudaB(i, { parentesco: e.target.value })}>{PARENTESCOS.map(o => <option key={o}>{o}</option>)}</select></div>
        <div><label htmlFor={'bd' + i}>Nascimento{idade(b.nascimento) != null ? ` (${idade(b.nascimento)} anos)` : ''}</label><input id={'bd' + i} type="date" value={b.nascimento} onChange={e => mudaB(i, { nascimento: e.target.value })} /></div>
        <div><label htmlFor={'bc' + i}>CPF</label><input id={'bc' + i} inputMode="numeric" value={b.cpf} onChange={e => mudaB(i, { cpf: e.target.value })} /></div>
        <div><label htmlFor={'bk' + i}>Carteirinha</label><input id={'bk' + i} value={b.carteirinha} onChange={e => mudaB(i, { carteirinha: e.target.value })} /></div>
        <button className="btn perigo pq" aria-label={'Remover ' + (b.nome || 'beneficiário')} onClick={async () => await confirmar({ titulo: 'Remover este beneficiário?', acao: 'Remover' }) && muda({ beneficiarios: benef.filter((_, j) => j !== i) })}>×</button>
      </div>)}</div>}
    </div>

    <div className="card" style={{ marginTop: 16 }}><h2>Implantação</h2>
      <div className="etapas">{ETAPAS.map(([k, t]) => { const on = !!c.etapas?.[k]; return <button key={k} className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => muda({ etapas: { ...(c.etapas || {}), [k]: on ? null : hojeISO() } })}>{t}{on && <span className="nota" style={{ fontWeight: 500 }}>{dataTxt(c.etapas[k])}</span>}</button>; })}</div>
      <p className="nota" style={{ marginBottom: 0 }}>Marque cada passo quando acontecer. A data fica registrada.</p>
    </div>

    {novo ? <div className="card" style={{ marginTop: 16 }}>
      <p className="nota" style={{ marginTop: 0 }}>{regra ? `As parcelas da comissão serão criadas pela regra de ${regra.operadora === '*' ? 'todas as operadoras' : regra.operadora} nessa modalidade: ${regra.parcelas.map(p => typeof p === 'number' ? pctTxt(p) : p.pct != null ? pctTxt(p.pct) : p.rotulo).join(' + ')}. Depois você pode mudar tudo.` : 'Não há regra para essa operadora e modalidade. Depois de criar, adicione as parcelas à mão (ou crie a regra em Configurações).'}</p>
      <button className="btn" onClick={criar}>Criar cliente</button></div> : <>

    <div className="card" style={{ marginTop: 16 }}>
      <div className="entre" style={{ marginBottom: 10 }}><h2 style={{ margin: 0 }}>Comissão</h2>
        <div className="acoes"><button className="btn sec pq" onClick={refazer} disabled={!regra}>Refazer pela regra</button><button className="btn sec pq" onClick={() => muda({ parcelas: [...c.parcelas, { n: c.parcelas.length + 1, rotulo: `${c.parcelas.length + 1}ª parcela`, pct: null, bruto: 0, previsao: addMeses(c.vigencia, c.parcelas.length), recebidoEm: null, recebido: null, imposto: null, obs: '' }] })}>+ Parcela</button></div></div>
      {!res.parcelas.length && <div className="vazio">Sem parcelas. Use "Refazer pela regra" ou "+ Parcela".</div>}
      <div className="parc">{res.parcelas.map((p, i) => <div key={i} className={`p${p.paga ? ' ok' : ''}`}>
        <div className="topo-p"><input aria-label="Nome da parcela" value={p.rotulo} onChange={e => mudaP(i, { rotulo: e.target.value })} style={{ fontWeight: 650, maxWidth: 260 }} />
          {p.paga ? <span><span className="pill s-fechada">Recebida em {dataTxt(p.recebidoEm)}</span> <button className="btn sec pq" onClick={async () => await confirmar({ titulo: `Cancelar o recebimento de ${brl(p.recebidoVal)}?`, texto: 'A parcela volta para "a receber" e o valor sai do saldo em conta.', acao: 'Cancelar recebimento' }) && mudaP(i, { recebidoEm: null, recebido: null })}>Cancelar recebimento</button></span> : <button className="btn verde pq" onClick={() => mudaP(i, { recebidoEm: hojeISO(), recebido: p.liquido })}>Recebi</button>}</div>
        <div className="nums"><div>Bruto<b>{brl(p.brutoCalc)}</b></div><div>Imposto ({pctTxt(p.impPct)})<b>{brl(p.impR)}</b></div><div>Líquido previsto<b>{brl(p.liquido)}</b></div><div>{p.paga ? 'Recebido' : 'Previsão'}<b>{p.paga ? brl(p.recebidoVal) : dataTxt(p.previsao)}</b></div></div>
        <details><summary className="nota" style={{ cursor: 'pointer' }}>Editar esta parcela</summary><div className="campos" style={{ marginTop: 10 }}>
          <div><label htmlFor={'pp' + i}>% da base</label><Pct id={'pp' + i} value={p.pct} onChange={v => mudaP(i, { pct: v, bruto: v == null ? (p.bruto ?? 0) : null })} placeholder="valor fixo" /></div>
          <div><label htmlFor={'pb' + i}>Bruto fixo (opcional)</label><Dinheiro id={'pb' + i} value={p.bruto} onChange={v => mudaP(i, { bruto: v })} placeholder="calculado pela %" /></div>
          <div><label htmlFor={'pi' + i}>Imposto desta parcela</label><Pct id={'pi' + i} value={p.imposto} onChange={v => mudaP(i, { imposto: v })} placeholder={pctTxt(c.imposto ?? cfg.imposto)} /></div>
          <div><label htmlFor={'pv' + i}>Previsão</label><input id={'pv' + i} type="date" value={p.previsao || ''} onChange={e => mudaP(i, { previsao: e.target.value })} /></div>
          <div><label htmlFor={'pr' + i}>Recebido em</label><input id={'pr' + i} type="date" value={p.recebidoEm || ''} onChange={e => mudaP(i, { recebidoEm: e.target.value || null, recebido: e.target.value ? (p.recebido ?? p.liquido) : null })} /></div>
          <div><label htmlFor={'pl' + i}>Líquido recebido</label><Dinheiro id={'pl' + i} value={p.recebido} onChange={v => mudaP(i, { recebido: v })} placeholder={brl(p.liquido).replace('R$ ', '')} /></div>
          <div style={{ gridColumn: '1/-1' }}><label htmlFor={'po' + i}>Observação</label><input id={'po' + i} value={p.obs || ''} onChange={e => mudaP(i, { obs: e.target.value })} /></div>
        </div><div className="acoes" style={{ marginTop: 10 }}>{p.paga && <button className="btn sec pq" onClick={() => mudaP(i, { recebidoEm: null, recebido: null })}>Desfazer recebimento</button>}<button className="btn perigo pq" onClick={async () => await confirmar({ titulo: 'Remover esta parcela?', acao: 'Remover' }) && muda({ parcelas: c.parcelas.filter((_, j) => j !== i) })}>Remover parcela</button></div></details>
      </div>)}</div>
    </div>

    <div className="card" style={{ marginTop: 16 }} id="reajuste"><h2>Reajuste anual</h2>
      {!c.vigencia ? <p className="nota">Preencha a vigência para calcular o aniversário do contrato.</p> : <>
        {aniv && <div className={aniv.alerta ? 'alerta-r' : 'aviso'} style={{ marginBottom: 12 }}>
          <b>{aniv.ano}º aniversário em {dataTxt(aniv.data)}</b> · {aniv.feito ? `reajuste registrado: ${pctTxt(aniv.feito.pct)}` : aniv.falta >= 0 ? `faltam ${aniv.falta} dias` : `passou há ${-aniv.falta} dias`}
          {!aniv.feito && <p className="nota" style={{ margin: '6px 0 0' }}>Quando a operadora informar o reajuste, registre abaixo e faça uma nova cotação para mostrar outras opções ao cliente.</p>}</div>}
        {aniv && !aniv.feito && !aniv.alerta && !verR && <button className="link" onClick={() => setVerR(true)}>Registrar o reajuste agora</button>}
        {aniv && !aniv.feito && (aniv.alerta || verR) && <div className="campos">
          <div><label htmlFor="rp">Reajuste</label><Pct id="rp" value={reaj.pct} onChange={v => setReaj({ ...reaj, pct: v })} /></div>
          <div><label htmlFor="rf">Nova fatura</label><Dinheiro id="rf" value={reaj.novaFatura ?? (reaj.pct != null && c.fatura ? r2(c.fatura * (1 + reaj.pct)) : null)} onChange={v => setReaj({ ...reaj, novaFatura: v })} /></div>
          <div><label htmlFor="ro">Observação</label><input id="ro" value={reaj.obs} onChange={e => setReaj({ ...reaj, obs: e.target.value })} placeholder="Ex.: cliente vai avaliar outras opções" /></div>
        </div>}
        <div className="acoes" style={{ marginTop: 10 }}>
          {aniv && !aniv.feito && (aniv.alerta || verR) && <button className="btn pq" disabled={reaj.pct == null} onClick={() => { const nf = reaj.novaFatura ?? (c.fatura ? r2(c.fatura * (1 + reaj.pct)) : null); muda({ reajustes: [...(c.reajustes || []), { ano: aniv.ano, data: aniv.data, pct: reaj.pct, faturaAntes: c.fatura, novaFatura: nf, obs: reaj.obs }], fatura: nf ?? c.fatura }); setReaj({ pct: null, novaFatura: null, obs: '' }); }}>Registrar reajuste</button>}
          <Link className="btn sec pq" href={`/nova?cliente=${c.id}`}>Nova cotação para este cliente</Link></div>
        {(c.reajustes || []).length > 0 && <table className="tabela" style={{ marginTop: 14 }}><thead><tr><th>Ano</th><th>Data</th><th>Reajuste</th><th>Fatura</th><th></th></tr></thead><tbody>
          {c.reajustes.map((x, i) => <tr key={i}><td>{x.ano}º</td><td>{dataTxt(x.data)}</td><td>{pctTxt(x.pct)}</td><td>{brl(x.faturaAntes)} → {brl(x.novaFatura)}{x.obs && <><br /><span className="nota">{x.obs}</span></>}</td><td><button className="btn perigo pq" onClick={async () => await confirmar({ titulo: 'Apagar este reajuste?', acao: 'Apagar' }) && muda({ reajustes: c.reajustes.filter((_, j) => j !== i) })}>Apagar</button></td></tr>)}
        </tbody></table>}
      </>}
    </div>

    <div className="card" style={{ marginTop: 16 }}><h2>Observações</h2><textarea aria-label="Observações" rows={3} value={c.obs || ''} onChange={e => muda({ obs: e.target.value })} /></div>
    <div className="acoes" style={{ marginTop: 20 }}>
      <button className="btn sec pq" onClick={() => muda({ cancelado: !c.cancelado })}>{c.cancelado ? 'Reativar contrato' : 'Marcar como cancelado'}</button>
      <button className="btn perigo pq" onClick={async () => { if (await confirmar({ titulo: 'Excluir este cliente?', texto: 'Todas as comissões dele também são apagadas. Isso não pode ser desfeito.', acao: 'Excluir' })) { await excluirContrato(c.id); r.replace('/admin/clientes'); } }}>Excluir cliente</button>
    </div></>}
  </>;
}
export default function Page() { return <Suspense><Contrato /></Suspense>; }
