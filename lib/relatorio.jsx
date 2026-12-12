// Relatórios do financeiro em PDF (páginas A4 da Seletto): resumo, gráficos e tabelas
import { distribuir } from './pdf-layout.jsx';
import { brl } from './format.js';
import { logoDe } from './operadoras.js';
import { resumoContrato, reajusteDe, caixa, dataTxt, pctTxt, hojeISO, modalidadeNome, r2, resultadoMeses, mesNome } from './financeiro.js';

export const RELATORIOS = [
  ['geral', 'Financeiro geral', 'Saldo, comissões, despesas e o que vem por aí'],
  ['comissoes', 'Comissões', 'Todas as parcelas, por mês e por operadora'],
  ['clientes', 'Clientes', 'Carteira, faturas, vigências e reajustes'],
  ['despesas', 'Despesas', 'Contas pagas e a pagar, por categoria'],
  ['retiradas', 'Lucro e retiradas', 'Resultado mês a mês e retiradas dos sócios'],
];
const COR = { rec: '#3b44d6', pend: '#0fa3b8' }; // validadas (cor e daltonismo) contra fundo branco
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesTxt = k => { const [a, m] = k.split('-'); return `${MESES[m - 1]}/${a.slice(2)}`; };
const curto = v => v >= 1000 ? 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : brl(v);

function Kpis({ itens }) {
  return <div className="rk">{itens.map(([v, t, d]) => <div key={t} className={d ? 'dest' : ''}><b>{v}</b><span>{t}</span></div>)}</div>;
}

// Barras empilhadas por mês: recebido x a receber
function GraficoMeses({ meses }) {
  const W = 182, H = 62, top = 8, base = H - 8, max = Math.max(1, ...meses.map(m => m.rec + m.pend));
  const bw = Math.min(14, (W - 4) / meses.length - 3), passo = (W - 4) / meses.length;
  const y = v => (base - top) * v / max;
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '182mm', height: H + 'mm', display: 'block', fontFamily: 'PQ, sans-serif' }} role="img" aria-label="Comissões por mês">
    {[0.5, 1].map(f => <line key={f} x1="0" x2={W} y1={base - (base - top) * f} y2={base - (base - top) * f} stroke="#e6e9f5" strokeWidth=".25" />)}
    <line x1="0" x2={W} y1={base} y2={base} stroke="#b7c0ea" strokeWidth=".3" />
    {meses.map((m, i) => { const x = 2 + i * passo + (passo - bw) / 2, hr = y(m.rec), hp = y(m.pend), gap = hr && hp ? .5 : 0; return <g key={m.k}>
      {hr > 0 && <rect x={x} y={base - hr} width={bw} height={hr} rx="1" fill={COR.rec} />}
      {hp > 0 && <rect x={x} y={base - hr - gap - hp} width={bw} height={hp} rx="1" fill={COR.pend} />}
      {m.rec + m.pend > 0 && <text x={x + bw / 2} y={base - hr - hp - gap - 1.5} textAnchor="middle" fontSize="2.6" fontWeight="700" fill="#141a3a">{curto(r2(m.rec + m.pend))}</text>}
      <text x={x + bw / 2} y={H - 3} textAnchor="middle" fontSize="2.7" fill={m.atual ? '#1b22a7' : '#55607f'} fontWeight={m.atual ? 700 : 500}>{mesTxt(m.k)}</text>
    </g>; })}
  </svg>;
}
const Legenda = () => <div className="rleg"><span><i style={{ background: COR.rec }} />Recebido</span><span><i style={{ background: COR.pend }} />A receber (previsão)</span></div>;

// Barras horizontais (uma série)
function Barras({ itens, cor = COR.rec, fmt = brl }) {
  const max = Math.max(1, ...itens.map(i => i.v));
  return <div className="rbar">{itens.map(i => <div key={i.nome}>
    <span className="n">{logoDe(i.nome) ? <img src={logoDe(i.nome)} alt={i.nome} /> : i.nome}</span>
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

export function montarRelatorio(tipo, { contratos, despesas, cfg, retiradas = [] }) {
  const B = [], add = (h, el) => B.push({ h, el }), hoje = hojeISO();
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
