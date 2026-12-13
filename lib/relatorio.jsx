// Relatórios do financeiro em PDF (páginas A4 da Seletto): resumo, gráficos e tabelas
import { distribuir } from './pdf-layout.jsx';
import { brl } from './format.js';
import { logoDe } from './operadoras.js';
import { resumoContrato, reajusteDe, caixa, dataTxt, pctTxt, hojeISO, modalidadeNome, r2, resultadoMeses, mesNome } from './financeiro.js';
import { aReceber, comissoesVencidas, despesasVencidas, somaPorMes, somaPorOperadora, aniversariosPlanos, cotacoesNoPeriodo, resumoVendas, clienteCot, filtrarOperadora, nomeDe, PERIODOS_RECEBER, PERIODOS_ANIV, PERIODOS_VENDAS } from './relatorios-dados.js';
import { statusNome, numeroTxt } from './dados.js';
import { linkWhats, whatsCliente } from './contato.js';

// [chave, título, descrição, grupo, filtros que usa]
export const RELATORIOS = [
  ['receber', 'A receber', 'Comissões que ainda vão cair, por mês e operadora', 'Cobrança', ['periodo', 'op']],
  ['vencidos', 'Vencidos', 'Comissões atrasadas e despesas vencidas', 'Cobrança', ['op']],
  ['cliente', 'Ficha do cliente', 'Tudo de um cliente: plano, comissões e reajustes', 'Clientes', ['cliente']],
  ['clientes', 'Carteira de clientes', 'Todos os clientes, faturas, vigências e reajustes', 'Clientes', ['op']],
  ['aniversarios', 'Aniversário dos planos', 'Contratos que fazem aniversário (reajuste)', 'Clientes', ['aniv', 'op']],
  ['vendas', 'Vendas do comercial', 'Cotações enviadas, fechadas e perdidas', 'Comercial', ['vendas']],
  ['geral', 'Financeiro geral', 'Saldo, comissões, despesas e o que vem por aí', 'Financeiro', []],
  ['comissoes', 'Comissões', 'Todas as parcelas, por mês e por operadora', 'Financeiro', ['op']],
  ['despesas', 'Despesas', 'Contas pagas e a pagar, por categoria', 'Financeiro', []],
  ['retiradas', 'Lucro e retiradas', 'Resultado mês a mês e retiradas dos sócios', 'Financeiro', []],
];
export const GRUPOS = ['Cobrança', 'Clientes', 'Comercial', 'Financeiro'];
const COR = { rec: '#3b44d6', pend: '#0fa3b8' }; // validadas (cor e daltonismo) contra fundo branco
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesTxt = k => { const [a, m] = k.split('-'); return `${MESES[m - 1]}/${a.slice(2)}`; };
const curto = v => v >= 1000 ? 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : brl(v);

function Kpis({ itens }) {
  return <div className="rk">{itens.map(([v, t, d]) => <div key={t} className={d ? 'dest' : ''}><b>{v}</b><span>{t}</span></div>)}</div>;
}

// Barras empilhadas por mês: recebido x a receber
function GraficoMeses({ meses, fmt = curto }) {
  const W = 182, H = 62, top = 8, base = H - 8, max = Math.max(1, ...meses.map(m => m.rec + m.pend));
  const bw = Math.min(14, (W - 4) / meses.length - 3), passo = (W - 4) / meses.length;
  const y = v => (base - top) * v / max;
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '182mm', height: H + 'mm', display: 'block', fontFamily: 'PQ, sans-serif' }} role="img" aria-label="Comissões por mês">
    {[0.5, 1].map(f => <line key={f} x1="0" x2={W} y1={base - (base - top) * f} y2={base - (base - top) * f} stroke="#e6e9f5" strokeWidth=".25" />)}
    <line x1="0" x2={W} y1={base} y2={base} stroke="#b7c0ea" strokeWidth=".3" />
    {meses.map((m, i) => { const x = 2 + i * passo + (passo - bw) / 2, hr = y(m.rec), hp = y(m.pend), gap = hr && hp ? .5 : 0; return <g key={m.k}>
      {hr > 0 && <rect x={x} y={base - hr} width={bw} height={hr} rx="1" fill={COR.rec} />}
      {hp > 0 && <rect x={x} y={base - hr - gap - hp} width={bw} height={hp} rx="1" fill={COR.pend} />}
      {m.rec + m.pend > 0 && <text x={x + bw / 2} y={base - hr - hp - gap - 1.5} textAnchor="middle" fontSize="2.6" fontWeight="700" fill="#141a3a">{fmt(r2(m.rec + m.pend))}</text>}
      <text x={x + bw / 2} y={H - 3} textAnchor="middle" fontSize="2.7" fill={m.atual ? '#1b22a7' : '#55607f'} fontWeight={m.atual ? 700 : 500}>{mesTxt(m.k)}</text>
    </g>; })}
  </svg>;
}
const Legenda = () => <div className="rleg"><span><i style={{ background: COR.rec }} />Recebido</span><span><i style={{ background: COR.pend }} />A receber (previsão)</span></div>;

// Barras horizontais (uma série)
function Barras({ itens, cor = COR.rec, fmt = brl, semLogo = false }) {
  const max = Math.max(1, ...itens.map(i => i.v));
  return <div className="rbar">{itens.map(i => <div key={i.nome}>
    <span className="n">{!semLogo && logoDe(i.nome) ? <img src={logoDe(i.nome)} alt={i.nome} /> : i.nome}</span>
    <span className="b"><i style={{ width: Math.max(1, 100 * i.v / max) + '%', background: cor }} /></span>
    <span className="val">{fmt(i.v)}{i.sub ? <small>{i.sub}</small> : null}</span>
  </div>)}</div>;
}

// Tabela que quebra em várias páginas, repetindo o cabeçalho
function addTabela(add, chave, titulo, cols, linhas, rodape) {
  const ALT = 6.6, CAB = 9, TIT = 11;
  if (!linhas.length) { add(TIT + 12, <div key={chave}><h2>{titulo}</h2><p className="rvazio">Nada por aqui.</p></div>); return; }
  const partes = []; let i = 0, cap = Math.floor((120 - TIT - CAB) / ALT);
  while (i < linhas.length) { partes.push(linhas.slice(i, i + cap)); i += cap; cap = Math.floor((216 - CAB) / ALT); }
  partes.forEach((ps, pi) => {
    const fim = pi === partes.length - 1;
    add((pi === 0 ? TIT : 0) + CAB + ps.length * ALT + (fim && rodape ? ALT + 1 : 0) + 5, <div key={chave + pi}>
      {pi === 0 && <h2>{titulo}</h2>}
      <table className="rt"><colgroup>{cols.map(c => <col key={c[0]} style={{ width: c[1] + 'mm' }} />)}</colgroup>
        <thead><tr>{cols.map(c => <th key={c[0]} className={c[2] || ''}>{c[0]}{pi > 0 && c === cols[0] ? ' (cont.)' : ''}</th>)}</tr></thead>
        <tbody>{ps.map((l, k) => <tr key={k} className={l.cls || ''}>{l.c.map((v, j) => <td key={j} className={cols[j][2] || ''}>{v}</td>)}</tr>)}</tbody>
        {fim && rodape && <tfoot><tr>{rodape.map((v, j) => <td key={j} className={cols[j][2] || ''}>{v}</td>)}</tr></tfoot>}
      </table></div>);
  });
}

function porMes(contratos, hoje) {
  const m = new Map(), k0 = hoje.slice(0, 7);
  const ad = (k, campo, v) => { if (!k) return; const key = k.slice(0, 7); if (!m.has(key)) m.set(key, { k: key, rec: 0, pend: 0 }); m.get(key)[campo] += v; };
  for (const c of contratos) for (const p of resumoContrato(c).parcelas) p.paga ? ad(p.recebidoEm, 'rec', p.recebidoVal) : !c.cancelado && ad(p.previsao, 'pend', p.liquido);
  // atrasadas entram no mês atual
  for (const x of m.values()) if (x.k < k0 && x.pend) { ad(hoje, 'pend', x.pend); x.pend = 0; }
  return [...m.values()].filter(x => x.rec || x.pend).sort((a, b) => a.k.localeCompare(b.k)).slice(-12).map(x => ({ ...x, atual: x.k === k0 }));
}
function porOperadora(contratos) {
  const m = new Map();
  for (const c of contratos) { const r = resumoContrato(c), k = c.operadora || 'Sem operadora'; const o = m.get(k) || { nome: k, v: 0, n: 0, rec: 0, pend: 0, fat: 0 }; o.v += r.liquido; o.rec += r.recebido; o.pend += r.falta; o.n++; o.fat += c.cancelado ? 0 : Number(c.fatura) || 0; m.set(k, o); }
  return [...m.values()].sort((a, b) => b.v - a.v);
}

function addResultado(add, contratos, despesas, retiradas) {
  const ms = resultadoMeses(contratos, despesas, retiradas, 6);
  const t = k => r2(ms.reduce((a, m) => a + m[k], 0));
  addTabela(add, 'res', 'Lucro e retiradas (últimos 6 meses)', [['Mês', 36], ['Comissões recebidas', 32, 'r'], ['Despesas pagas', 28, 'r'], ['Lucro', 28, 'r'], ['Retiradas', 28, 'r'], ['Ficou na empresa', 30, 'r']],
    ms.map(m => ({ cls: m.sobra < 0 ? 'at' : '', c: [mesNome(m.mes), brl(m.recebido), brl(m.despesas), brl(m.lucro), brl(m.retiradas), brl(m.sobra)] })), ['Total', brl(t('recebido')), brl(t('despesas')), brl(t('lucro')), brl(t('retiradas')), brl(t('sobra'))]);
}

const planoTxt = c => [c.operadora, c.plano?.replace(new RegExp('^' + (c.operadora || '').split(' ')[0] + '\\s*', 'i'), '')].filter(Boolean).join(' · ');
const diasTxt = n => `${n} ${n === 1 ? 'dia' : 'dias'}`;
const tel = c => c.telefone ? <a key="t" href={linkWhats(whatsCliente(c.telefone))} style={{ color: '#1b22a7' }}>{c.telefone}</a> : '—';

// Relatórios da central (com filtros). Devolve a capa.
function novos(tipo, add, { contratos, despesas, cfg, cotacoes = [] }, o, hoje) {
  const cs = filtrarOperadora(contratos, o.op), opTxt = o.op ? ` Só ${o.op}.` : '';
  if (tipo === 'receber') {
    const l = aReceber(cs, o.periodo || 'tudo', hoje), at = l.filter(x => x.atraso), tot = r2(l.reduce((a, x) => a + x.p.liquido, 0));
    add(26, <Kpis key="k" itens={[[brl(tot), 'líquido a receber'], [String(l.length), l.length === 1 ? 'parcela' : 'parcelas'], [String(new Set(l.map(x => x.c.id)).size), 'clientes'], [brl(r2(at.reduce((a, x) => a + x.p.liquido, 0))), `já atrasado (${at.length})`, true]]} />);
    const ms = somaPorMes(l, hoje), ops = somaPorOperadora(l);
    const msD = ms.filter(m => m.k !== 'sem');
    if (msD.length > 1) add(14 + 62 + 8, <div key="gm"><h2>A receber por mês</h2><GraficoMeses meses={msD.slice(0, 12).map(m => ({ k: m.k, rec: 0, pend: m.v, atual: m.k === hoje.slice(0, 7) }))} /><p className="rnota">As parcelas atrasadas aparecem no mês atual. As previsões futuras são estimadas pela data de vigência.</p></div>);
    if (ops.length) add(14 + ops.length * 9.5, <div key="go"><h2>Por operadora</h2><Barras itens={ops.map(x => ({ nome: x.nome, v: x.v, sub: `${x.n} ${x.n === 1 ? 'parcela' : 'parcelas'}` }))} cor={COR.pend} /></div>);
    const porCli = [...l.reduce((m, x) => { const o = m.get(x.c.id) || { c: x.c, n: 0, v: 0, at: 0, prox: null }; o.n++; o.v = r2(o.v + x.p.liquido); if (x.atraso) o.at++; if (!o.prox || String(x.p.previsao) < o.prox) o.prox = x.p.previsao; m.set(x.c.id, o); return m; }, new Map()).values()].sort((a, b) => b.v - a.v);
    addTabela(add, 'tcl', 'Resumo por cliente', [['Cliente', 62], ['Operadora', 30], ['Parcelas', 18, 'c'], ['Próxima', 22, 'c'], ['Atrasadas', 20, 'c'], ['Total líquido', 30, 'r']],
      porCli.map(x => ({ cls: x.at ? 'at' : '', c: [x.c.empresa, x.c.operadora || '—', String(x.n), dataTxt(x.prox), x.at ? String(x.at) : '—', brl(x.v)] })), ['Total', '', String(l.length), '', String(at.length), brl(tot)]);
    addTabela(add, 'tr', 'Parcelas a receber', [['Cliente', 52], ['Parcela', 24], ['Operadora', 28], ['Previsão', 20, 'c'], ['Líquido', 26, 'r'], ['Status', 32, 'c']],
      l.map(({ c, p, atraso }) => ({ cls: atraso ? 'at' : '', c: [c.empresa, p.rotulo.replace(' parcela', ''), c.operadora || '—', dataTxt(p.previsao), brl(p.liquido), atraso ? <span key="s" className="rs at">Atrasada {diasTxt(atraso)}</span> : <span key="s" className="rs pe">A receber</span>] })),
      ['Total', '', '', '', brl(tot), '']);
    return { titulo: 'Comissões <em>a receber</em>', sub: `${nomeDe(PERIODOS_RECEBER, o.periodo || 'tudo')}: o que ainda vai cair na conta, já com imposto descontado.${opTxt}` };
  }
  if (tipo === 'vencidos') {
    const cv = comissoesVencidas(cs, hoje), dv = despesasVencidas(despesas, hoje), tc = r2(cv.reduce((a, x) => a + x.p.liquido, 0)), td = r2(dv.reduce((a, x) => a + (Number(x.d.valor) || 0), 0));
    add(26, <Kpis key="k" itens={[[brl(tc), 'comissões atrasadas'], [String(cv.length), cv.length === 1 ? 'parcela atrasada' : 'parcelas atrasadas'], [brl(td), 'despesas vencidas'], [String(dv.length), dv.length === 1 ? 'conta vencida' : 'contas vencidas', true]]} />);
    const opsV = somaPorOperadora(cv);
    if (opsV.length) add(14 + opsV.length * 9.5, <div key="go"><h2>Atrasos por operadora</h2><Barras itens={opsV.map(x => ({ nome: x.nome, v: x.v, sub: `${x.n} ${x.n === 1 ? 'parcela' : 'parcelas'}` }))} cor="#c2353b" /></div>);
    addTabela(add, 'tc', 'Comissões atrasadas (cobrar da operadora)', [['Cliente', 52], ['Parcela', 22], ['Operadora', 28], ['Previsão', 20, 'c'], ['Atraso', 22, 'c'], ['Líquido', 26, 'r']],
      cv.map(({ c, p, atraso }) => ({ cls: 'at', c: [c.empresa, p.rotulo.replace(' parcela', ''), c.operadora || '—', dataTxt(p.previsao), diasTxt(atraso), brl(p.liquido)] })), ['Total', '', '', '', '', brl(tc)]);
    addTabela(add, 'td', 'Despesas vencidas sem pagar', [['Despesa', 70], ['Categoria', 36], ['Vencimento', 26, 'c'], ['Atraso', 22, 'c'], ['Valor', 28, 'r']],
      dv.map(({ d, atraso }) => ({ cls: 'at', c: [d.descricao, d.categoria || '—', dataTxt(d.vencimento), diasTxt(atraso), brl(d.valor)] })), ['Total', '', '', '', brl(td)]);
    return { titulo: 'Relatório de <em>vencidos</em>', sub: `Comissões que já deviam ter caído e contas da Seletto que passaram do vencimento.${opTxt}` };
  }
  if (tipo === 'cliente') {
    const c = contratos.find(x => x.id === o.cliente);
    if (!c) { add(20, <p key="v" className="rvazio">Escolha um cliente.</p>); return { titulo: 'Ficha do <em>cliente</em>', sub: 'Escolha um cliente para ver o relatório.' }; }
    const r = resumoContrato(c), a = reajusteDe(c, hoje, cfg.avisoReajusteDias);
    add(26, <Kpis key="k" itens={[[brl(c.fatura), 'fatura mensal'], [String(c.vidas || '—'), 'vidas'], [brl(r.recebido), 'comissão recebida'], [brl(r.falta), 'comissão a receber'], [a ? dataTxt(a.data) : '—', 'próximo aniversário', true]]} />);
    const campos = [['Cliente', c.empresa], ['CNPJ ou CPF', c.cnpj], ['Abertura do CNPJ', c.aberturaCnpj && dataTxt(c.aberturaCnpj)], ['Responsável', c.responsavel], ['Nascimento do responsável', c.nascimento && dataTxt(c.nascimento)], ['Telefone', c.telefone], ['E-mail', c.email], ['Cidade', c.cidade], ['Endereço', c.endereco], ['Como chegou', [c.origem, c.indicadoPor && 'indicado por ' + c.indicadoPor].filter(Boolean).join(', ')], ['Modalidade', modalidadeNome(c.modalidade)], ['Operadora', c.operadora], ['Plano', c.plano], ['Acomodação', c.acomodacao], ['Coparticipação', c.copart], ['Nº da proposta ou contrato', c.proposta], ['Vencimento da fatura', c.diaVencimento && 'todo dia ' + c.diaVencimento], ['Vigência (1º pagamento)', dataTxt(c.vigencia)], ['Situação', r.situacao], ['Observações', c.obs]].filter(x => x[1]);
    addTabela(add, 'td', 'Dados do cliente', [['Campo', 50], ['Informação', 132]], campos.map(([k, v]) => ({ c: [k, k === 'Telefone' ? tel(c) : v] })));
    if ((c.beneficiarios || []).length) addTabela(add, 'tb', 'Beneficiários', [['Nome', 62], ['Parentesco', 28], ['Nascimento', 26, 'c'], ['CPF', 32, 'c'], ['Carteirinha', 34]],
      c.beneficiarios.map(b => ({ c: [b.nome || '—', b.parentesco || '—', b.nascimento ? dataTxt(b.nascimento) : '—', b.cpf || '—', b.carteirinha || '—'] })));
    addTabela(add, 'tp', 'Comissões', [['Parcela', 34], ['% da base', 20, 'c'], ['Bruto', 24, 'r'], ['Líquido', 24, 'r'], ['Data', 22, 'c'], ['Recebido', 26, 'r'], ['Status', 32, 'c']],
      r.parcelas.map(p => { const at = !p.paga && p.previsao && p.previsao < hoje; return { cls: at ? 'at' : '', c: [p.rotulo, p.pct == null ? 'fixo' : pctTxt(p.pct), brl(p.brutoCalc), brl(p.liquido), dataTxt(p.paga ? p.recebidoEm : p.previsao), p.paga ? brl(p.recebidoVal) : '—', p.paga ? <span key="s" className="rs ok">Recebida</span> : c.cancelado ? <span key="s" className="rs cz">Cancelada</span> : at ? <span key="s" className="rs at">Atrasada</span> : <span key="s" className="rs pe">A receber</span>] }; }),
      ['Total', '', brl(r.bruto), brl(r.liquido), '', brl(r.recebido), '']);
    if ((c.reajustes || []).length) addTabela(add, 'tj', 'Reajustes', [['Aniversário', 30], ['Data', 26, 'c'], ['Reajuste', 24, 'c'], ['Fatura antes', 34, 'r'], ['Nova fatura', 34, 'r'], ['Obs.', 34]],
      c.reajustes.map(x => ({ c: [`${x.ano}º`, dataTxt(x.data), pctTxt(x.pct), brl(x.faturaAntes), brl(x.novaFatura), x.obs || '—'] })));
    return { titulo: c.empresa.length > 28 ? c.empresa : `Ficha de <em>${c.empresa}</em>`, sub: [planoTxt(c), c.vidas && `${c.vidas} vidas`].filter(Boolean).join(' · ') || 'Dados do cliente, comissões e reajustes.' };
  }
  if (tipo === 'aniversarios') {
    const f = o.aniv || '30', l = aniversariosPlanos(cs, f, hoje), fat = r2(l.reduce((a, x) => a + (Number(x.c.fatura) || 0), 0));
    add(26, <Kpis key="k" itens={[[String(l.length), l.length === 1 ? 'plano faz aniversário' : 'planos fazem aniversário'], [String(l.reduce((a, x) => a + (Number(x.c.vidas) || 0), 0)), 'vidas'], [brl(fat), 'em faturas por mês'], [String(l.filter(x => !x.a.feito).length), 'sem reajuste registrado', true]]} />);
    addTabela(add, 'ta', 'Aniversários', [['Cliente', 46], ['Operadora / plano', 42], ['Vidas', 12, 'c'], ['Fatura', 24, 'r'], ['Aniversário', 22, 'c'], ['Faltam', 18, 'c'], ['Reajuste', 18, 'c']],
      l.map(({ c, a }) => ({ cls: !a.feito && a.falta <= 30 ? 'at' : '', c: [c.empresa, planoTxt(c), c.vidas || '—', brl(c.fatura), `${dataTxt(a.data)}`, a.falta > 0 ? diasTxt(a.falta) : a.falta === 0 ? 'hoje' : 'passou', a.feito ? <span key="s" className="rs ok">{pctTxt(a.feito.pct)}</span> : <span key="s" className="rs pe">{a.ano}º ano</span>] })),
      ['Total', '', String(l.reduce((a, x) => a + (Number(x.c.vidas) || 0), 0)), brl(fat), '', '', '']);
    add(12, <p key="n" className="rnota">No aniversário a operadora aplica o reajuste anual. Bom momento para falar com o cliente e mostrar outras opções.</p>);
    return { titulo: 'Aniversário dos <em>planos</em>', sub: `${nomeDe(PERIODOS_ANIV, f)}: contratos que completam mais um ano e terão reajuste.${opTxt}` };
  }
  if (tipo === 'vendas') {
    const p = o.vendas || 'mes', l = cotacoesNoPeriodo(cotacoes, p, hoje), rv = resumoVendas(l);
    add(26, <Kpis key="k" itens={[[String(rv.total), 'cotações'], [String(rv.fechadas), 'fechadas'], [String(rv.perdidas), 'perdidas'], [String(rv.abertas), 'em aberto'], [pctTxt(rv.taxa).replace(/,\d+%/, '%'), 'taxa de fechamento', true]]} />);
    const st = ['enviada', 'negociacao', 'aguardando_cnpj', 'fechada', 'perdida'].map(s => ({ nome: statusNome(s), v: l.filter(c => c.status === s).length })).filter(x => x.v);
    if (st.length) add(14 + st.length * 9.5, <div key="gs"><h2>Cotações por situação</h2><Barras itens={st} fmt={v => String(v)} semLogo /></div>);
    const pm = new Map(); for (const c of l) { const k = String(c.criadaEm).slice(0, 7); const x = pm.get(k) || { k, rec: 0, pend: 0 }; c.status === 'fechada' ? x.rec++ : x.pend++; pm.set(k, x); }
    const mesesV = [...pm.values()].sort((a, b) => a.k.localeCompare(b.k)).slice(-12);
    if (mesesV.length > 1) add(14 + 62 + 8, <div key="gvm"><h2>Cotações por mês</h2><div className="rleg"><span><i style={{ background: COR.rec }} />Fechadas</span><span><i style={{ background: COR.pend }} />Outras (em aberto ou perdidas)</span></div><GraficoMeses meses={mesesV.map(m => ({ ...m, atual: m.k === hoje.slice(0, 7) }))} fmt={v => String(v)} /></div>);
    const prod = new Map(); for (const c of l.filter(c => c.status === 'fechada')) { const k = c.produtoFechado || 'Sem produto'; const x = prod.get(k) || { nome: k, v: 0, n: 0 }; x.v = r2(x.v + (Number(c.valorFechado) || 0)); x.n++; prod.set(k, x); }
    if (prod.size) add(14 + prod.size * 9.5, <div key="gp"><h2>Vendas por produto</h2><Barras itens={[...prod.values()].sort((a, b) => b.v - a.v).map(x => ({ ...x, sub: `${x.n} ${x.n === 1 ? 'venda' : 'vendas'} · mensalidade` }))} semLogo /></div>);
    const mp = new Map(); for (const c of l.filter(c => c.status === 'perdida')) { const k = c.acomp?.motivoPerda || 'Sem motivo informado'; mp.set(k, (mp.get(k) || 0) + 1); }
    if (mp.size) add(14 + mp.size * 9.5, <div key="gmp"><h2>Por que perdemos</h2><Barras itens={[...mp].sort((a, b) => b[1] - a[1]).map(([nome, v]) => ({ nome, v }))} cor={COR.pend} fmt={v => String(v)} semLogo /></div>);
    if (rv.fechadas) add(12, <p key="vm" className="rnota">Mensalidade média por venda fechada: <b>{brl(r2(rv.valor / rv.fechadas))}</b>. Total em mensalidades fechadas: <b>{brl(rv.valor)}</b>.</p>);
    addTabela(add, 'tv', 'Cotações', [['Nº', 20], ['Data', 20, 'c'], ['Cliente', 62], ['Situação', 32, 'c'], ['Valor fechado', 48, 'r']],
      l.map(c => ({ cls: c.status === 'perdida' ? 'at' : '', c: [numeroTxt(c.numero), dataTxt(String(c.criadaEm).slice(0, 10)), clienteCot(c), <span key="s" className={'rs ' + (c.status === 'fechada' ? 'ok' : c.status === 'perdida' ? 'cz' : 'pe')}>{statusNome(c.status)}</span>, c.status === 'fechada' ? brl(c.valorFechado) : '—'] })),
      ['Total', '', '', '', brl(rv.valor)]);
    return { titulo: 'Vendas do <em>comercial</em>', sub: `${nomeDe(PERIODOS_VENDAS, p)}: cotações enviadas e o que virou venda.` };
  }
}
const NOVOS = ['receber', 'vencidos', 'cliente', 'aniversarios', 'vendas'];

export function montarRelatorio(tipo, dados, o = {}) {
  const B = [], add = (h, el) => B.push({ h, el }), hoje = hojeISO();
  if (NOVOS.includes(tipo)) { const capa = novos(tipo, add, dados, o, hoje); return distribuir(B, { ...capa, meta: [['Emitido em', dataTxt(hoje)], tipo === 'vendas' ? ['Cotações', String(cotacoesNoPeriodo(dados.cotacoes || [], o.vendas || 'mes', hoje).length)] : ['Clientes', String(dados.contratos.filter(c => !c.cancelado).length)], ['Seletto Seguros', 'Salvador · BA']] }, [170, 238]); }
  if (o.op && (tipo === 'clientes' || tipo === 'comissoes')) dados = { ...dados, contratos: filtrarOperadora(dados.contratos, o.op) };
  const { contratos, despesas, cfg, retiradas = [] } = dados;
  const cx = caixa(contratos, despesas, cfg, retiradas), ativos = contratos.filter(c => !c.cancelado);
  const parc = contratos.flatMap(c => resumoContrato(c).parcelas.map(p => ({ c, p })));
  const st = p => p.paga ? <span className="rs ok">Recebida</span> : p.previsao && p.previsao < hoje ? <span className="rs at">Atrasada</span> : <span className="rs pe">A receber</span>;
  let capa;

  if (tipo === 'geral' || tipo === 'comissoes') {
    const meses = porMes(contratos, hoje), ops = porOperadora(contratos);
    const bruto = r2(parc.reduce((a, x) => a + x.p.brutoCalc, 0)), imp = r2(parc.reduce((a, x) => a + x.p.impR, 0));
    add(26, <Kpis key="k" itens={tipo === 'geral'
      ? [[brl(cx.saldo), 'saldo em conta' + (cfg.saldo?.data ? ' em ' + dataTxt(cfg.saldo.data) : '')], [brl(cx.recebidas), 'comissões recebidas'], [brl(cx.aReceber), 'comissões a receber'], [brl(cx.aPagar), 'despesas a pagar'], [brl(cx.projetado), 'saldo projetado', true]]
      : [[brl(cx.recebidas), 'líquido recebido'], [brl(cx.aReceber), 'líquido a receber'], [brl(bruto), 'comissão bruta total'], [brl(imp), 'impostos'], [String(parc.filter(x => !x.p.paga && !x.c.cancelado).length), 'parcelas a receber', true]]} />);
    if (meses.length) add(14 + 62 + 8, <div key="gm"><h2>Comissões por mês</h2><Legenda /><GraficoMeses meses={meses} /><p className="rnota">Parcelas atrasadas aparecem no mês atual. As previsões futuras são estimadas pela data de vigência.</p></div>);
    if (ops.length) add(14 + ops.length * 9.5, <div key="go"><h2>Comissão líquida por operadora</h2><Barras itens={ops.map(o => ({ nome: o.nome, v: r2(o.v), sub: `${o.n} ${o.n === 1 ? 'cliente' : 'clientes'} · falta ${brl(r2(o.pend))}` }))} /></div>);
    const lin = (tipo === 'geral' ? parc.filter(x => !x.p.paga && !x.c.cancelado) : parc).sort((a, b) => String(a.p.paga ? a.p.recebidoEm : a.p.previsao).localeCompare(String(b.p.paga ? b.p.recebidoEm : b.p.previsao)));
    addTabela(add, 'tp', tipo === 'geral' ? 'Comissões a receber' : 'Todas as parcelas', [['Cliente', 50], ['Parcela', 22], ['Operadora', 26], ['Data', 20, 'c'], ['Bruto', 22, 'r'], ['Líquido', 22, 'r'], ['Status', 20, 'c']],
      lin.map(({ c, p }) => ({ cls: p.paga ? '' : p.previsao && p.previsao < hoje ? 'at' : '', c: [c.empresa, `${p.rotulo.replace(' parcela', '')} · ${p.pct == null ? 'fixo' : pctTxt(p.pct)}`, c.operadora, dataTxt(p.paga ? p.recebidoEm : p.previsao), brl(p.brutoCalc), brl(p.paga ? p.recebidoVal : p.liquido), st(p)] })),
      ['Total', '', '', '', brl(r2(lin.reduce((a, x) => a + x.p.brutoCalc, 0))), brl(r2(lin.reduce((a, x) => a + (x.p.paga ? x.p.recebidoVal : x.p.liquido), 0))), '']);
    if (tipo === 'geral') {
      const dp = despesas.filter(d => !d.pagoEm).sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));
      addTabela(add, 'td', 'Despesas a pagar', [['Despesa', 70], ['Categoria', 40], ['Vencimento', 32, 'c'], ['Valor', 40, 'r']], dp.map(d => ({ cls: d.vencimento && d.vencimento < hoje ? 'at' : '', c: [d.descricao, d.categoria || '—', dataTxt(d.vencimento), brl(d.valor)] })), ['Total', '', '', brl(cx.aPagar)]);
      const rj = ativos.map(c => ({ c, a: reajusteDe(c, hoje, 90) })).filter(x => x.a && x.a.falta <= 90 && !x.a.feito).sort((a, b) => a.a.falta - b.a.falta);
      addResultado(add, contratos, despesas, retiradas);
      if (rj.length) addTabela(add, 'tr', 'Reajustes nos próximos 90 dias', [['Cliente', 70], ['Operadora', 40], ['Aniversário', 36, 'c'], ['Faltam', 36, 'c']], rj.map(({ c, a }) => ({ cls: a.falta <= 30 ? 'at' : '', c: [c.empresa, c.operadora, dataTxt(a.data), a.falta >= 0 ? `${a.falta} dias` : 'passou'] })));
    }
    capa = tipo === 'geral' ? { titulo: 'Relatório <em>financeiro</em>', sub: 'Saldo, comissões e despesas da Seletto, com o que já entrou e o que está para entrar.' } : { titulo: 'Relatório de <em>comissões</em>', sub: 'Cada parcela de comissão: bruto, imposto, líquido e quando cai na conta.' };
  } else if (tipo === 'clientes') {
    const ops = porOperadora(ativos), vidas = ativos.reduce((a, c) => a + (Number(c.vidas) || 0), 0), fat = ativos.reduce((a, c) => a + (Number(c.fatura) || 0), 0);
    add(26, <Kpis key="k" itens={[[String(ativos.length), 'clientes ativos'], [String(vidas), 'vidas'], [brl(r2(fat)), 'em faturas por mês'], [brl(cx.recebidas), 'comissão recebida'], [brl(cx.aReceber), 'comissão a receber', true]]} />);
    if (ops.length) add(14 + ops.length * 9.5, <div key="go"><h2>Faturamento mensal por operadora</h2><Barras itens={ops.map(o => ({ nome: o.nome, v: r2(o.fat), sub: `${o.n} ${o.n === 1 ? 'cliente' : 'clientes'}` }))} /></div>);
    const l = [...contratos].sort((a, b) => a.empresa.localeCompare(b.empresa, 'pt-BR'));
    addTabela(add, 'tc', 'Carteira de clientes', [['Cliente', 52], ['Operadora / plano', 42], ['Vidas', 12, 'c'], ['Fatura', 24, 'r'], ['Vigência', 18, 'c'], ['Reajuste', 18, 'c'], ['Situação', 16, 'c']],
      l.map(c => { const r = resumoContrato(c), a = reajusteDe(c, hoje, cfg.avisoReajusteDias); return { cls: a?.alerta ? 'at' : '', c: [c.empresa, [c.operadora, c.plano?.replace(new RegExp('^' + (c.operadora || '').split(' ')[0] + '\\s*', 'i'), '')].filter(Boolean).join(' · '), c.vidas || '—', brl(c.fatura), dataTxt(c.vigencia), a ? dataTxt(a.data) : '—', <span key="s" className={'rs ' + (r.situacao === 'Quitada' ? 'ok' : r.situacao === 'Cancelado' ? 'cz' : 'pe')}>{r.situacao}</span>] }; }),
      ['Total', '', String(vidas), brl(r2(fat)), '', '', '']);
    capa = { titulo: 'Carteira de <em>clientes</em>', sub: 'Todos os contratos da Seletto, com fatura, vigência, próximo reajuste e situação da comissão.' };
  } else if (tipo === 'retiradas') {
    const ms = resultadoMeses(contratos, despesas, retiradas, 6), atual = ms.at(-1);
    const ano = hoje.slice(0, 4), noAno = retiradas.filter(x => String(x.data).startsWith(ano));
    add(26, <Kpis key="k" itens={[[brl(atual.lucro), 'lucro de ' + mesNome(atual.mes).split(' ')[0]], [brl(atual.retiradas), 'retirado no mês'], [brl(atual.sobra), 'ficou na empresa no mês'], [brl(r2(noAno.reduce((a, x) => a + (Number(x.valor) || 0), 0))), 'retirado em ' + ano, true]]} />);
    const soc = new Map(); for (const x of noAno) soc.set(x.socio || 'Sem nome', (soc.get(x.socio || 'Sem nome') || 0) + (Number(x.valor) || 0));
    if (soc.size) add(14 + soc.size * 9.5, <div key="gs"><h2>Retiradas por sócio em {ano}</h2><Barras itens={[...soc].map(([nome, v]) => ({ nome, v: r2(v) })).sort((a, b) => b.v - a.v)} /></div>);
    addResultado(add, contratos, despesas, retiradas);
    const l = [...retiradas].sort((a, b) => String(b.data).localeCompare(String(a.data)));
    addTabela(add, 'tl', 'Retiradas lançadas', [['Sócio', 44], ['Data', 24, 'c'], ['Forma', 28, 'c'], ['Observação', 54], ['Valor', 32, 'r']], l.map(x => ({ c: [x.socio, dataTxt(x.data), x.forma || '—', x.obs || '—', brl(x.valor)] })), ['Total', '', '', '', brl(r2(l.reduce((a, x) => a + (Number(x.valor) || 0), 0)))]);
    capa = { titulo: 'Lucro e <em>retiradas</em>', sub: 'O resultado de cada mês (comissões menos despesas) e o que os sócios retiraram.' };
  } else {
    const cat = new Map(); for (const d of despesas) { const k = d.categoria || 'Sem categoria'; cat.set(k, (cat.get(k) || 0) + (Number(d.valor) || 0)); }
    const pagas = r2(despesas.filter(d => d.pagoEm).reduce((a, d) => a + (Number(d.valor) || 0), 0));
    add(26, <Kpis key="k" itens={[[brl(cx.aPagar), 'a pagar'], [brl(pagas), 'já pagas'], [brl(r2(cx.aPagar + pagas)), 'total lançado'], [String(despesas.filter(d => !d.pagoEm && d.vencimento && d.vencimento < hoje).length), 'vencidas', true]]} />);
    if (cat.size) add(14 + cat.size * 9.5, <div key="gc"><h2>Despesas por categoria</h2><Barras itens={[...cat].map(([nome, v]) => ({ nome, v: r2(v) })).sort((a, b) => b.v - a.v)} cor={COR.pend} /></div>);
    const l = [...despesas].sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));
    addTabela(add, 'td', 'Lançamentos', [['Despesa', 62], ['Categoria', 34], ['Vencimento', 26, 'c'], ['Valor', 32, 'r'], ['Status', 28, 'c']],
      l.map(d => ({ cls: !d.pagoEm && d.vencimento && d.vencimento < hoje ? 'at' : '', c: [d.descricao, d.categoria || '—', dataTxt(d.vencimento), brl(d.valor), d.pagoEm ? <span key="s" className="rs ok">Paga {dataTxt(d.pagoEm).slice(0, 5)}</span> : <span key="s" className="rs pe">A pagar</span>] })),
      ['Total', '', '', brl(r2(cx.aPagar + pagas)), '']);
    capa = { titulo: 'Relatório de <em>despesas</em>', sub: 'Contas da Seletto: o que já foi pago e o que vence nos próximos dias.' };
  }
  return distribuir(B, { ...capa, meta: [['Emitido em', dataTxt(hoje)], ['Clientes', String(ativos.length)], ['Seletto Seguros', 'Salvador · BA']] }, [170, 238]);
}
