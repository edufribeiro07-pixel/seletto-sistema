// Monta as páginas A4 do PDF da Seletto: estima a altura de cada bloco e distribui nas páginas.
import { brl, faixaTxt, dataBR, lista } from './format.js';
import { COPART_CURTO } from './opcoes.js';
import { numeroTxt } from './dados.js';
import { logoDe } from './operadoras.js';
import { copartDe, carenciaDe, TABELAS_COPART, TABELAS_CARENCIA } from './coparticipacao.js';
import { linksDe } from './links.js';

const Logo = ({ op, h = '7mm' }) => logoDe(op) ? <img className="lg" src={logoDe(op)} alt={op} style={{ height: h }} /> : <b style={{ color: '#1b22a7' }}>{op}</b>;
import { idadesDe, vidasDe, temCrianca } from './mensagem.js';

const CAP_1 = 158, CAP_N = 226; // mm úteis: primeira página (cabeçalho grande) e demais
const MAX_HOSP = 11;
const linhas = (txt, porLinha = 105) => Math.max(1, Math.ceil(String(txt).length / porLinha));
const chunk = (a, n) => a.reduce((r, x, i) => (i % n ? r[r.length - 1].push(x) : r.push([x]), r), []);

const SR = 'Hospital São Rafael';

// nome do produto embaixo da logo: na Amil o nome já leva a marca (Amil Prata); nas outras, tira a operadora
export const nomeProduto = o => o.operadora === 'Amil' || !o.nome.startsWith(o.operadora + ' ') ? o.nome : o.nome.slice(o.operadora.length + 1);

// cabeçalho no padrão do Koter: logo, produto, acomodação e coparticipação
function cabecalho(g) {
  return <thead>
    <tr className="lgs"><th></th>{g.map((x, k) => <th key={k}><Logo op={x.o.operadora} h="8mm" /></th>)}</tr>
    <tr className="prod"><td className="l">Produto</td>{g.map((x, k) => <td key={k}><b>{nomeProduto(x.o)}</b></td>)}</tr>
    <tr><td className="l">Acomodação</td>{g.map((x, k) => <td key={k}>{x.o.acomodacao || '—'}</td>)}</tr>
    <tr><td className="l">Coparticipação</td>{g.map((x, k) => <td key={k}>{COPART_CURTO[x.m.tipo]}</td>)}</tr>
  </thead>;
}

export function montarPaginas(c, modo, { tabelaCopart = true, tabelaCarencia = false } = {}) {
  const os = c.opcoes.filter(o => o.incluir !== false);
  const pf = c.perfil || {};
  const V = vidasDe(os), idades = idadesDe(pf.idades);
  const vidasTxt = V.total ? `${V.total} ${V.total === 1 ? 'vida' : 'vidas'}${idades.length ? ' · ' + lista(idades.map(String)) + ' anos' : ''}` : null;
  const meta = [['Preparada para', pf.empresa || pf.nome || 'Cliente'], ...(vidasTxt ? [['Vidas', vidasTxt]] : []), ['Data', dataBR(c.criadaEm)], ['Cotação nº', numeroTxt(c.numero)]];
  const cab = {
    vr: ['Sua cotação de <em>plano de saúde</em>', 'A gente analisa e busca a opção mais justa para a sua realidade. Compare as opções abaixo com calma.'],
    vf: ['Valores por <em>faixa etária</em>', 'Veja o valor de cada faixa etária e o total mensal de cada opção.'],
    r: ['Rede <em>credenciada</em>', 'Os principais hospitais de Salvador em cada opção, para você comparar a estrutura de cada plano.'],
  }[modo] || [];
  const B = [];
  const add = (h, el) => B.push({ h, el });

  // avisos
  const bloq = [...new Set(os.filter(o => o.cnpjMinMeses >= 6).map(o => o.operadora))];
  if (modo !== 'r') {
    if (pf.cnpjNovo && bloq.length) { const t = `como o CNPJ ainda não completou seis meses de abertura, ${lista(bloq)} ${bloq.length > 1 ? 'aparecem' : 'aparece'} como valores de referência. A contratação depende de nova análise quando a empresa estiver apta.`; add(8 + linhas(t) * 4.6, <div className="alert" key="cnpj"><b>Observação sobre o CNPJ:</b> {t}</div>); }
    if (pf.outroCnpj) add(14, <div className="alert" key="outro"><b>Observação importante:</b> esta simulação usou outro CNPJ. Os valores podem mudar quando utilizarmos o CNPJ definitivo.</div>);
    if (pf.aprox) add(14, <div className="alert" key="aprox"><b>Valores aproximados:</b> calculados com base nas condições do CNPJ informado. A confirmação depende da análise da operadora.</div>);
  }

  const dest = os.find(o => o.key === c.destaque);

  if (modo === 'vr') {
    // uma coluna por plano e modalidade, como no Koter: logo, produto, acomodação, coparticipação e valor
    const cols = os.filter(o => o.mods.length).flatMap(o => o.mods.map(m => ({ o, m })));
    chunk(cols, 5).forEach((g, gi) => {
      const temDest = g.some(x => x.o.key === c.destaque);
      add((gi === 0 ? 10 : 0) + 14 + 6 * 7.4 + (temDest ? 7 : 0) + 8, <div key={'cmp' + gi}>{gi === 0 && <h2>Comparativo das opções</h2>}<table className="kt" style={g.length < 3 ? { width: `${40 + g.length * 50}mm` } : undefined}>{cabecalho(g)}<tbody>
        <tr><td className="l">Abrangência</td>{g.map((x, k) => <td key={k}>{x.o.abrangencia ? (x.o.abrangencia === 'nacional' ? 'Nacional' : 'Regional') : '—'}</td>)}</tr>
        <tr className="tot"><td className="l">Mensalidade</td>{g.map((x, k) => <td key={k}><span className="v">{brl(x.m.total)}</span></td>)}</tr>
        {temDest && <tr><td className="l"></td>{g.map((x, k) => <td key={k}>{x.o.key === c.destaque && <span className="tag">Meu destaque</span>}</td>)}</tr>}
      </tbody></table></div>);
    });
    if (dest) { const t = `Eu daria uma atenção especial ao ${dest.nome}${dest.curto ? `, principalmente por ${dest.curto}` : ''}${temCrianca(pf, os) && dest.rede.some(h => h.includes(SR)) ? ', considerando as crianças da família' : ''}.`; add(14 + linhas(t, 95) * 5, <div key="dest"><h2>Meu destaque para vocês</h2><p style={{ margin: '0 0 5mm' }}>Eu daria uma atenção especial ao <b>{dest.nome}</b>{t.slice(('Eu daria uma atenção especial ao ' + dest.nome).length)}</p></div>); }
    addRede(add, os, c.destaque, true);
    addCopart(add, os);
    if (tabelaCopart) addTabelasCopart(add, os);
    if (tabelaCarencia) addCarencias(add, os);
  }

  if (modo === 'vf') {
    const cols = os.filter(o => o.mods.length).flatMap(o => o.mods.map(m => ({ o, m })));
    const faixas = cols[0]?.m.faixas || [];
    chunk(cols, 5).forEach((g, gi) => {
      add((gi === 0 ? 10 : 0) + 12 + 3 * 6.8 + (faixas.length + 1) * 6.8 + 8, <div key={'fx' + gi}>{gi === 0 && <h2>Valores por faixa etária</h2>}<table className="kt" style={g.length < 3 ? { width: `${40 + g.length * 50}mm` } : undefined}>{cabecalho(g)}<tbody>
        {faixas.map((f, i) => <tr key={i}><td className="l" style={{ whiteSpace: 'nowrap' }}>{faixaTxt(f.faixa)} <span style={{ fontWeight: 500 }}>({f.vidas || 1})</span></td>{g.map((x, k) => <td key={k}>{brl(x.m.faixas[i]?.valor)}{f.vidas > 1 ? ' cada' : ''}</td>)}</tr>)}
        <tr className="tot"><td className="l">Total mensal</td>{g.map((x, k) => <td key={k}><span className="v">{brl(x.m.total)}</span></td>)}</tr>
      </tbody></table></div>);
    });
    if (new Set(os.map(o => o.acomodacao)).size > 1) add(18, <div className="alert" key="acom"><b>Enfermaria ou apartamento?</b> Enfermaria é a opção mais econômica, com acomodação coletiva em caso de internação. Apartamento oferece acomodação individual, com mais privacidade e conforto.</div>);
    // uma rede por produto (enfermaria e apartamento têm a mesma rede)
    const porProduto = [...new Map(os.map(o => [o.nome, o])).values()];
    addRede(add, porProduto, null, false);
    addCopart(add, os);
    if (tabelaCopart) addTabelasCopart(add, os);
    if (tabelaCarencia) addCarencias(add, os);
  }

  if (modo === 'r') { addRede(add, os, c.destaque, true); if (tabelaCarencia) addCarencias(add, os); }

  return distribuir(B, { titulo: cab[0], sub: cab[1], meta });
}

// distribui os blocos nas páginas A4
export function distribuir(B, capa, caps = [CAP_1, CAP_N]) {
  const pags = [{ grande: true, ...capa, blocos: [], usado: 0 }];
  for (const b of B) {
    let p = pags[pags.length - 1];
    const cap = p.grande ? caps[0] : caps[1];
    if (p.usado + b.h > cap && p.blocos.length) { p = { grande: false, blocos: [], usado: 0 }; pags.push(p); }
    p.blocos.push(b.el); p.usado += b.h;
  }
  return pags;
}

function addRede(add, os, destaque, comAvisoTitulo) {
  const cards = os.filter(o => o.rede.length);
  if (!cards.length) return;
  const nac = os.some(o => o.abrangencia === 'nacional');
  const nota = <div className="alert" style={{ margin: '0 0 4mm' }}><b>Rede apresentada:</b> principais hospitais de Salvador.{nac ? ' Os planos de abrangência nacional têm uma rede sólida em todo o Brasil.' : ''} Se precisar da rede de algum município específico, é só pedir que eu envio, ou toque em "Ver a rede credenciada completa" em cada plano.</div>;
  chunk(cards, 2).forEach((par, i) => {
    const n = Math.max(...par.map(o => o.rede.slice(0, MAX_HOSP).reduce((a, h) => a + linhas(h, 52), 0) + (o.rede.length > MAX_HOSP ? 1 : 0)));
    const dif = Math.max(...par.map(o => linhas(o.diferencial || '', 50)));
    add((i === 0 ? 36 : 0) + 33 + n * 4.7 + (dif ? dif * 4.2 + 4 : 0), <div key={'rede' + i}>
      {i === 0 && <><h2>Rede credenciada – principais hospitais</h2>{nota}</>}
      <div className="cards">{par.map(o => <div key={o.key} className={`card${o.key === destaque ? ' best' : ''}`}>
        <div className="opl" style={{ display: 'flex', alignItems: 'center', gap: '3mm' }}>{logoDe(o.operadora) && <Logo op={o.operadora} h="6.5mm" />}<span>{[logoDe(o.operadora) ? null : o.operadora, o.acomodacao, o.abrangencia && (o.abrangencia === 'nacional' ? 'Nacional' : 'Regional')].filter(Boolean).join(' · ')}</span></div>
        <h3>{logoDe(o.operadora) ? nomeProduto(o) : o.nome}</h3>
        <ul>{o.rede.slice(0, MAX_HOSP).map(h => <li key={h} className={h.startsWith('⭐') ? 'st' : ''}>{h}</li>)}{o.rede.length > MAX_HOSP && <li>e mais {o.rede.length - MAX_HOSP} {o.rede.length - MAX_HOSP === 1 ? 'prestador' : 'prestadores'}</li>}</ul>
        {o.diferencial && <div className="dif">{o.diferencial}</div>}
        {linksDe(o.operadora)?.rede && <a className="rc" href={linksDe(o.operadora).rede}>Ver a rede credenciada completa ›</a>}
      </div>)}</div></div>);
  });
}

// No PDF a explicação é completa; na mensagem de WhatsApp continua curta
const COPART_PDF = {
  t: ['Coparticipação total', 'A opção de melhor custo-benefício. A mensalidade é mais acessível e, quando você usa o plano, paga uma parte do valor de consultas, exames e procedimentos, conforme a tabela de cada operadora. Se quiser, eu envio a tabela de coparticipação da operadora escolhida.', 'quem usa o plano de forma pontual e quer investir menos por mês.'],
  p: ['Coparticipação parcial', 'Consultas, exames, pronto-socorro e internações não têm cobrança adicional: a coparticipação fica restrita às terapias previstas em contrato, como psicologia, fisioterapia, fonoaudiologia e terapia ocupacional.', 'quem quer usar o plano no dia a dia sem custos extras com consultas e exames.'],
  s: ['Sem coparticipação', 'Mais previsibilidade de gastos. Você paga apenas a mensalidade, sem nenhuma cobrança adicional ao usar o plano dentro da cobertura contratada, e planeja o orçamento com tranquilidade.', 'quem usa o plano com frequência, faz tratamentos contínuos ou prefere saber exatamente quanto vai gastar.'],
};

function addCopart(add, os) {
  const ms = new Set(os.flatMap(o => o.mods.map(m => m.tipo === 'c' ? 't' : m.tipo)));
  const it = ['t', 'p', 's'].filter(k => ms.has(k));
  if (!it.length) return;
  const soAmil = os.every(o => o.operadora === 'Amil');
  add(22 + it.length * 28 + (soAmil ? 8 : 0), <div key="cop"><h2>Entenda a coparticipação</h2>
    <p style={{ margin: '-1mm 0 3mm', fontSize: '9.5pt', color: '#33405f' }}>São três modalidades. A cobertura e a rede são as mesmas em todas: o que muda é como o custo se divide entre a mensalidade e o uso do plano.</p>
    <div className="copart">{it.map(k => { const [t, d, q] = COPART_PDF[k]; const opsP = k === 'p' ? [...new Set(os.filter(o => o.mods.some(m => m.tipo === 'p')).map(o => o.operadora))] : []; return <div key={k}><h3>{t}{opsP.length ? ` (${lista(opsP)})` : ''}</h3><p>{d}</p><p className="q"><b>Ideal para</b> {q}</p></div>; })}</div>
    {soAmil && <p style={{ fontSize: '9pt', margin: '2mm 0 0', color: '#55607f' }}>A Amil não tem modalidade sem coparticipação nesses produtos: a escolha é entre a total e a parcial.</p>}</div>);
}

// Tabela grande (coparticipação ou carências): quebra em várias páginas, repetindo o cabeçalho
const LARG = 182, COL_ITEM = 58;
function addTabela(add, chave, titulo, t, cols, semNotas = false, cap1 = 214) {
  const n = cols.length, pequeno = n > 5;
  const larg = n < 3 ? 62 + n * 52 : LARG;
  const wc = (larg - COL_ITEM) / n, cpl = Math.max(6, Math.floor(wc / (pequeno ? 1.75 : 2.05)));
  const altLinha = (item, vals) => 3.8 + Math.max(linhas(item, 30), ...vals.map(v => linhas(v, cpl))) * (pequeno ? 3.6 : 4.3);
  const cab = 14 + Math.max(...cols.map(i => linhas(t.colunas[i].nome ?? t.colunas[i], cpl))) * 4.4 + 4;
  const notas = semNotas ? 4 : t.notas.reduce((a, x) => a + linhas(x, 120) * 4.4, 0) + 6;
  const linhasT = t.itens.map(([item, v]) => ({ item, v: cols.map(i => v[i]), h: altLinha(item, cols.map(i => v[i])) }));
  // divide as linhas em partes que caibam numa página
  const partes = [[]]; let h = 12 + cab;
  linhasT.forEach((l, k) => { const ult = k === linhasT.length - 1; if (h + l.h + (ult ? notas : 0) > (partes.length === 1 ? cap1 : 214) && partes.at(-1).length) { partes.push([]); h = cab; } partes.at(-1).push(l); h += l.h; });
  const logo = logoDe(t.operadora) ? <img className="lg" src={logoDe(t.operadora)} alt={t.operadora} style={{ height: '7mm' }} /> : <b>{t.operadora}</b>;
  partes.forEach((ps, pi) => {
    const fim = pi === partes.length - 1;
    add((pi === 0 && titulo ? 12 : 0) + cab + ps.reduce((a, l) => a + l.h, 0) + (fim ? notas : 4), <div key={chave + pi}>
      {pi === 0 && titulo && <h2>{titulo}</h2>}
      <table className="kt" style={{ ...(n < 3 ? { width: `${larg}mm` } : {}), ...(pequeno ? { fontSize: '8pt' } : {}) }}><thead>
        <tr className="lgs"><th style={{ textAlign: 'left' }}><span style={{ color: '#55607f', fontSize: '8.5pt' }}>{t.titulo}{pi > 0 ? ' (continuação)' : ''}</span></th><th colSpan={n}>{logo}</th></tr>
        <tr className="prod"><td className="l">Item</td>{cols.map(i => <td key={i}><b>{t.colunas[i].nome ?? t.colunas[i]}</b></td>)}</tr>
      </thead><tbody>
        {ps.map(l => <tr key={l.item}><td className="l" style={{ width: COL_ITEM + 'mm' }}>{l.item}</td>{l.v.map((x, i) => <td key={i}>{x}</td>)}</tr>)}
      </tbody></table>
      {fim && !semNotas && <ul style={{ margin: '-3mm 0 5mm', paddingLeft: '4mm', fontSize: '8.5pt', color: '#55607f' }}>{t.notas.map(x => <li key={x}>{x}</li>)}</ul>}
    </div>);
  });
}

// Coparticipação: só as colunas da modalidade e dos produtos cotados
function addTabelasCopart(add, os) {
  const usadas = new Map();
  for (const o of os) for (const m of o.mods) {
    if (m.tipo === 's') continue;
    const r = copartDe(o, m.tipo, m.faixas.reduce((a, f) => a + (f.vidas || 1), 0));
    if (!r) continue;
    if (!usadas.has(r.tabela)) usadas.set(r.tabela, new Set());
    usadas.get(r.tabela).add(r.col);
  }
  for (const [t, set] of usadas) addTabela(add, 'tc' + t.operadora, 'Tabela de coparticipação', t, [...set].sort((a, b) => a - b));
}

// Carências de cada operadora da cotação (opcional no PDF)
function addCarencias(add, os) {
  const ts = [...new Set(os.map(o => carenciaDe(o.operadora)).filter(Boolean))];
  for (const t of ts) addTabela(add, 'car' + t.operadora, 'Carências', t, t.colunas.map((_, i) => i));
}

// Material avulso, sem cliente: tabelas de coparticipação e/ou carências de uma ou de todas as operadoras
export function montarTabelas({ conteudo = 'ambos', operadora = '' }) {
  const B = [], add = (h, el) => B.push({ h, el });
  const filtra = l => l.filter(t => !operadora || t.operadora === operadora);
  const cop = conteudo !== 'car' ? filtra(TABELAS_COPART) : [], car = conteudo !== 'cop' ? filtra(TABELAS_CARENCIA) : [];
  const ops = [...new Set([...cop, ...car].map(t => t.operadora))];
  // a primeira tabela começa na capa, que tem menos espaço
  const cap = () => B.length ? 214 : CAP_1 - 35;
  for (const op of ops) {
    const tc = cop.find(t => t.operadora === op), tk = car.find(t => t.operadora === op);
    if (tc) {
      // colunas da mesma modalidade juntas, no máximo 5 por tabela
      const grupos = [];
      tc.colunas.forEach((c, i) => { const g = grupos.at(-1); if (g && g.tipo === c.tipo && g.cols.length < 5) g.cols.push(i); else grupos.push({ tipo: c.tipo, cols: [i] }); });
      grupos.forEach((g, gi) => addTabela(add, `tc${op}${gi}`, gi === 0 ? 'Coparticipação' : '', tc, g.cols, gi < grupos.length - 1, cap()));
    }
    if (tk) addTabela(add, 'car' + op, 'Carências', tk, tk.colunas.map((_, i) => i), false, cap());
  }
  const tit = { cop: 'Tabela de <em>coparticipação</em>', car: 'Tabela de <em>carências</em>', ambos: 'Coparticipação <em>e carências</em>' }[conteudo];
  const sub = { car: 'Prazos de carência de cada operadora, para você planejar o uso do plano desde o primeiro dia.', cop: 'Quanto se paga ao usar o plano em cada operadora, com os limites por procedimento.', ambos: 'Quanto se paga ao usar o plano e os prazos de carência de cada operadora.' }[conteudo];
  return distribuir(B, { titulo: tit, sub, meta: [['Operadora' + (ops.length > 1 ? 's' : ''), operadora || 'Todas'], ['Atualizado em', new Date().toLocaleDateString('pt-BR')]] });
}
