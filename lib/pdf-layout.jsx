// Monta as páginas A4 do PDF da Seletto: estima a altura de cada bloco e distribui nas páginas (a tela confere com a altura real em PaginasPdf).
import { brl, faixaTxt, dataBR, lista } from './format.js';
import { COPART_CURTO, redeUnica, menorTotal } from './opcoes.js';
import { numeroTxt } from './dados.js';
import { logoDe } from './operadoras.js';
import { copartDe, carenciaDe, TABELAS_COPART, TABELAS_CARENCIA } from './coparticipacao.js';
import { linksDe } from './links.js';
import { idadesDe, vidasDe, temCrianca } from './mensagem.js';

export const Logo = ({ op, h = '7mm' }) => logoDe(op) ? <img className="lg" src={logoDe(op)} alt={op} style={{ height: h }} /> : <b style={{ color: '#1b22a7' }}>{op}</b>;

const CAP_1 = 184, CAP_N = 246; // mm úteis: primeira página (cabeçalho grande) e demais
const MAX_HOSP = 11;
// 'c' só existe em cotações antigas e vale o mesmo que 't'
const tp = m => m.tipo === 'c' ? 't' : m.tipo;
const oQueE = o => [o.acomodacao, o.abrangencia && (o.abrangencia === 'nacional' ? 'Nacional' : 'Regional')].filter(Boolean).join(' · ');
const COPART_COL = { t: 'Coparticipação total', p: 'Coparticipação parcial', s: 'Sem coparticipação' };
// marcas de caneta, como no site da Seletto
export const Circulo = () => <svg className="caneta" viewBox="0 0 200 70" width="200" height="70" preserveAspectRatio="none" fill="none" stroke="#17b9cc" strokeWidth="2.6" strokeLinecap="round"><path d="M150 9C104 1 36 4 14 24c-20 19 14 38 78 40 62 2 106-12 102-33C190 12 132 3 70 9" /></svg>;
const Traco = () => <svg className="traco" viewBox="0 0 200 12" width="200" height="12" preserveAspectRatio="none" fill="none" stroke="#17b9cc" strokeWidth="4" strokeLinecap="round"><path d="M3 8C50 2 130 2 197 6" /></svg>;
export const Tit = ({ children }) => <h2><span>{children}<Traco /></span></h2>;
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
  const nome = pf.empresa || pf.nome || 'Sua cotação';
  const capa = { foto: true, nome, oque: { vr: 'Cotação de plano de saúde', vf: 'Valores por faixa etária', r: 'Rede credenciada' }[modo], linha: [vidasTxt, dataBR(c.criadaEm)].filter(Boolean).join('  ·  '), numero: numeroTxt(c.numero) };
  const B = [];
  const add = (h, el) => B.push({ h, el });

  // avisos
  const bloq = [...new Set(os.filter(o => o.cnpjMinMeses >= 6).map(o => o.operadora))];
  const avisos = () => {
    if (pf.cnpjNovo && bloq.length) { const t = `como o CNPJ ainda não completou seis meses de abertura, ${lista(bloq)} ${bloq.length > 1 ? 'aparecem' : 'aparece'} como valores de referência. A contratação depende de nova análise quando a empresa estiver apta.`; add(8 + linhas(t) * 4.6, <div className="alert" key="cnpj"><b>Observação sobre o CNPJ:</b> {t}</div>); }
    if (pf.outroCnpj) add(14, <div className="alert" key="outro"><b>Observação importante:</b> esta simulação usou outro CNPJ. Os valores podem mudar quando utilizarmos o CNPJ definitivo.</div>);
    if (pf.aprox) add(14, <div className="alert" key="aprox"><b>Valores aproximados:</b> calculados com base nas condições do CNPJ informado. A confirmação depende da análise da operadora.</div>);
  };

  const dest = os.find(o => o.key === c.destaque);

  // o destaque encosta na foto da capa; os avisos vêm logo depois dele
  capa.sobe = modo === 'vr' && !!dest;
  if (modo === 'vf' || (modo === 'vr' && !dest)) avisos();
  if (modo === 'vr') {
    if (dest) {
      const t = `Eu daria uma atenção especial ao ${dest.nome}${dest.curto ? `, principalmente por ${dest.curto}` : ''}${temCrianca(pf, os) && dest.rede.some(h => h.includes(SR)) ? ', considerando as crianças da família' : ''}.`;
      const min = dest.mods.length ? menorTotal(dest) : null;
      add(48, <div className="dq" key="dest"><div className="tx"><span className="tag">Meu destaque para {V.total === 1 ? 'você' : 'vocês'}</span>
        <h3>{logoDe(dest.operadora) && <Logo op={dest.operadora} h="8mm" />}<span>{nomeProduto(dest)}<small>{oQueE(dest)}</small></span></h3><p>{t}</p></div>
        {min != null && <div className="pr"><span>{dest.mods.length > 1 ? 'a partir de' : COPART_CURTO[dest.mods[0].tipo]}</span><b>{brl(min)}<Circulo /></b><span>por mês{V.total ? `, ${V.total} ${V.total === 1 ? 'vida' : 'vidas'}` : ''}</span></div>}</div>);
      avisos();
    }
    // uma linha por plano e uma coluna por modalidade de coparticipação
    const comValor = os.filter(o => o.mods.length), tipos = ['t', 'p', 's'].filter(k => comValor.some(o => o.mods.some(m => tp(m) === k)));
    // com um plano e um preço só, o destaque já mostra tudo
    const soUm = dest && comValor.length === 1 && dest.mods.length === 1;
    if (!soUm) chunk(comValor, 10).forEach((g, gi) => add((gi === 0 ? 11 : 0) + 9 + g.length * 15.5 + 7, <div key={'cmp' + gi}>{gi === 0 && <Tit>Compare as opções</Tit>}
      <table className="cmp"><thead><tr><th>Plano</th>{tipos.map(k => <th key={k}>{COPART_COL[k]}</th>)}</tr></thead><tbody>
        {g.map(o => <tr key={o.key} className={o.key === c.destaque ? 'on' : ''}><td><div className="pl"><span className="lgc"><Logo op={o.operadora} h="6.5mm" /></span><span><b>{nomeProduto(o)}</b><small>{oQueE(o)}</small></span></div></td>
          {tipos.map(k => { const ms = o.mods.filter(m => tp(m) === k); return <td key={k}>{ms.length ? ms.map((m, z) => <b className="v" key={z}>{brl(m.total)}</b>) : <span className="nd">—</span>}</td>; })}</tr>)}
      </tbody></table></div>));
    addRede(add, os, c.destaque);
    addCopart(add, os);
    addPassos(add); // o convite vem antes das tabelas, que são consulta
    if (tabelaCopart) addTabelasCopart(add, os);
    if (tabelaCarencia) addCarencias(add, os);
  }

  if (modo === 'vf') {
    const cols = os.filter(o => o.mods.length).flatMap(o => o.mods.map(m => ({ o, m })));
    const faixas = cols[0]?.m.faixas || [];
    chunk(cols, 5).forEach((g, gi) => {
      add((gi === 0 ? 10 : 0) + 12 + 3 * 6.8 + (faixas.length + 1) * 6.8 + 8, <div key={'fx' + gi}>{gi === 0 && <Tit>Quanto fica por idade</Tit>}<table className="kt" style={g.length < 3 ? { width: `${40 + g.length * 50}mm` } : undefined}>{cabecalho(g)}<tbody>
        {faixas.map((f, i) => <tr key={i}><td className="l" style={{ whiteSpace: 'nowrap' }}>{faixaTxt(f.faixa)} <span style={{ fontWeight: 500 }}>({f.vidas || 1})</span></td>{g.map((x, k) => <td key={k}>{brl(x.m.faixas[i]?.valor)}{f.vidas > 1 ? ' cada' : ''}</td>)}</tr>)}
        <tr className="tot"><td className="l">Total mensal</td>{g.map((x, k) => <td key={k}><span className="v">{brl(x.m.total)}</span></td>)}</tr>
      </tbody></table></div>);
    });
    if (new Set(os.map(o => o.acomodacao)).size > 1) add(18, <div className="alert" key="acom"><b>Enfermaria ou apartamento?</b> Enfermaria é a opção mais econômica, com acomodação coletiva em caso de internação. Apartamento oferece acomodação individual, com mais privacidade e conforto.</div>);
    // uma rede por produto (enfermaria e apartamento têm a mesma rede)
    const porProduto = redeUnica(os);
    addRede(add, porProduto, null);
    addCopart(add, os);
    addPassos(add); // o convite vem antes das tabelas, que são consulta
    if (tabelaCopart) addTabelasCopart(add, os);
    if (tabelaCarencia) addCarencias(add, os);
  }

  if (modo === 'r') { addRede(add, os, c.destaque); addPassos(add); if (tabelaCarencia) addCarencias(add, os); }

  return distribuir(B, { ...capa, ref: [pf.empresa || pf.nome, numeroTxt(c.numero)].filter(Boolean).join(' · ') });
}

// distribui os blocos nas páginas A4
export function distribuir(B, capa, caps = [CAP_1, CAP_N]) {
  const pags = [{ grande: true, ...capa, blocos: [], usado: 0 }];
  for (const b of B) {
    let p = pags[pags.length - 1];
    const cap = p.grande ? caps[0] : caps[1];
    if (p.usado + b.h > cap && p.blocos.length) { p = { grande: false, ref: capa.ref, blocos: [], usado: 0 }; pags.push(p); }
    p.blocos.push(b.el); p.usado += b.h;
  }
  return pags;
}

const Hosp = ({ h }) => { const [n, obs] = h.replace(/^⭐\s*/, '').split(/\s+—\s+/); return <li className={h.startsWith('⭐') ? 'st' : ''}>{n}{obs && <em>{obs}</em>}</li>; };
function addRede(add, os, destaque) {
  const cards = os.filter(o => o.rede.length);
  if (!cards.length) return;
  const nac = os.some(o => o.abrangencia === 'nacional');
  const nota = <p className="lead">Principais hospitais de Salvador em cada opção.{nac ? ' Os planos de abrangência nacional têm uma rede sólida em todo o Brasil.' : ''} Se precisar da rede de algum município específico, é só pedir que eu envio.</p>;
  cards.forEach((o, i) => {
    const l = o.rede.slice(0, MAX_HOSP), resto = o.rede.length - l.length, tem = logoDe(o.operadora), site = linksDe(o.operadora)?.rede;
    add((i === 0 ? 24 : 0) + 22 + Math.ceil(l.length / 2) * 6.5, <div key={'rede' + i}>
      {i === 0 && <><Tit>Rede credenciada</Tit>{nota}</>}
      <div className={`plano${o.key === destaque ? ' best' : ''}${i === cards.length - 1 ? ' ult' : ''}${i && cards[i - 1].key === destaque ? ' limpo' : ''}`}>
        <div className="qual">{tem && <Logo op={o.operadora} h="8mm" />}<b>{tem ? nomeProduto(o) : o.nome}</b><small>{[tem ? null : o.operadora, oQueE(o)].filter(Boolean).join(' · ')}</small>
          {o.key === destaque && <span className="tag">Meu destaque</span>}</div>
        <div className="hosp"><ul>{l.map(h => <Hosp key={h} h={h} />)}{resto > 0 && <li className="mais">e mais {resto} {resto === 1 ? 'prestador' : 'prestadores'}</li>}</ul>
          {(o.diferencial || site) && <p>{o.diferencial} {site && <a href={site}>Ver a rede completa ›</a>}</p>}</div>
      </div></div>);
  });
}

// Fecha a cotação dizendo o que acontece depois (o botão leva ao WhatsApp de quem fez a cotação)
export function addPassos(add, titulo = 'Gostou de alguma opção?') {
  add(72, <div key="passos" className="fim"><div className="foto" /><div className="tx"><h2>{titulo}</h2>
    <ol><li><i>1</i><span><b>Me diga qual fez mais sentido.</b> Tiro todas as dúvidas antes de você decidir.</span></li><li><i>2</i><span><b>Envie os documentos.</b> Eu preparo a proposta e acompanho a análise da operadora.</span></li><li><i>3</i><span><b>Comece a usar.</b> Acompanho até as carteirinhas chegarem, e continuo por perto depois.</span></li></ol>
    <a className="cta" data-wa="1">Falar comigo no WhatsApp</a></div></div>);
}

// No PDF a explicação é completa; na mensagem de WhatsApp continua curta
// quanto pesa a mensalidade e quanto pesa o uso em cada modalidade (ilustrativo, sem valores)
const PESO = { t: [38, 'menor', 72, 'paga uma parte'], p: [66, 'intermediária', 26, 'só nas terapias'], s: [94, 'maior', 0, 'nada a mais'] };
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
  const porLinha = { 1: 118, 2: 54, 3: 34 }[it.length], maior = Math.max(...it.map(k => linhas(COPART_PDF[k][1], porLinha) + linhas('Ideal para ' + COPART_PDF[k][2], porLinha)));
  add(24 + 20 + maior * 4.5 + (soAmil ? 9 : 0), <div key="cop"><Tit>Entenda a coparticipação</Tit>
    <p className="lead">{it.length > 1 ? 'A cobertura e a rede são as mesmas em todas. O que muda é como o custo se divide entre a mensalidade e o uso do plano.' : 'Como o custo se divide entre a mensalidade e o uso do plano.'}</p>
    <div className="copart">{it.map(k => { const [t, d, q] = COPART_PDF[k]; const opsP = k === 'p' ? [...new Set(os.filter(o => o.mods.some(m => m.tipo === 'p')).map(o => o.operadora))] : []; return <div key={k}><h3>{t}</h3>{opsP.length > 0 && <small>{lista(opsP)}</small>}{it.length > 1 && <div className="peso"><span>Mensalidade <b>{PESO[k][1]}</b></span><i><u style={{ width: PESO[k][0] + '%' }} /></i><span>Quando usa <b>{PESO[k][3]}</b></span><i><u className="uso" style={{ width: PESO[k][2] + '%' }} /></i></div>}<p>{d}</p><p className="q"><b>Ideal para</b> {q}</p></div>; })}</div>
    {soAmil && <p className="rnota" style={{ margin: '2mm 0 5mm' }}>A Amil não tem modalidade sem coparticipação nesses produtos: a escolha é entre a total e a parcial.</p>}</div>);
}

// Tabela grande (coparticipação ou carências): pode ser quebrada entre páginas, repetindo o cabeçalho.
// A altura aqui é só um palpite; quem decide a quebra é PaginasPdf, medindo as linhas na tela.
const LARG = 182, COL_ITEM = 58;
function addTabela(add, chave, titulo, t, cols, semNotas = false) {
  add(40 + t.itens.length * 9, <Tabela key={chave} linhas={t.itens.length} titulo={titulo} t={t} cols={cols} semNotas={semNotas} />);
}
export function Tabela({ titulo, t, cols, semNotas, linhas, de = 0, ate = linhas }) {
  const n = cols.length, larg = n < 3 ? 62 + n * 52 : LARG;
  return <div>
    {de === 0 && titulo && <Tit>{titulo}</Tit>}
    <Tab t={t} cols={cols} de={de} linhasT={t.itens.slice(de, ate).map(([item, v]) => ({ item, v: cols.map(i => v[i]) }))} cont={de > 0} largura={n < 3 ? larg + 'mm' : '100%'} item={COL_ITEM + 'mm'} pequeno={n > 5} />
    {ate === linhas && !semNotas && <Notas t={t} />}
  </div>;
}
const Notas = ({ t }) => <ul className="notas">{t.notas.map(x => <li key={x}>{x}</li>)}</ul>;
const Tab = ({ t, cols, linhasT, cont, largura, item, pequeno, de = 0 }) => <><div className="tt">{logoDe(t.operadora) ? <img src={logoDe(t.operadora)} alt={t.operadora} /> : <b>{t.operadora}</b>}<span>{t.titulo}{cont ? ' (continuação)' : ''}</span></div>
  <table className={`kt${pequeno ? ' mini' : ''}`} style={{ width: largura }}><colgroup><col style={{ width: item }} />{cols.map(i => <col key={i} />)}</colgroup><thead>
    <tr className="prod"><td className="l">Procedimento</td>{cols.map(i => <td key={i}><b>{t.colunas[i].nome ?? t.colunas[i]}</b></td>)}</tr>
  </thead><tbody>{linhasT.map((l, k) => <tr key={l.item} data-linha={de + k}><td className="l">{l.item}</td>{l.v.map((x, i) => <td key={i}>{/^isento$/i.test(String(x)) ? <span className="ok">Isento</span> : String(x).replace(/R\$ /g, 'R$\u00a0')}</td>)}</tr>)}</tbody></table></>;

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
  const ts = [...usadas].map(([t, set]) => [t, [...set].sort((a, b) => a - b)]), estreitas = ts.filter(x => x[1].length === 1), largas = ts.filter(x => x[1].length > 1);
  let i = 0; const tit = () => i++ === 0 ? 'Tabela de coparticipação' : '';
  for (const [t, cols] of largas) addTabela(add, 'tc' + t.operadora, tit(), t, cols);
  // tabelas de uma coluna só vão duas por página, lado a lado
  chunk(estreitas, 2).forEach(par => {
    if (par.length === 1) return addTabela(add, 'tc' + par[0][0].operadora, tit(), par[0][0], par[0][1]);
    const alt = ([t, [c0]]) => 34 + t.itens.reduce((a, [it, v]) => a + 3.8 + Math.max(linhas(it, 24), linhas(v[c0], 18)) * 4.9, 0) + t.notas.reduce((a, x) => a + linhas(x, 54) * 4.3, 0) + 6;
    const altura = Math.max(...par.map(alt));
    // logo depois da explicação só cabe um par baixo; os altos vão um embaixo do outro, que podem ser divididos
    if (i === 0 && altura > 170) return par.forEach(([t, cols]) => addTabela(add, 'tc' + t.operadora, tit(), t, cols));
    const tt = tit();
    add((tt ? 12 : 0) + altura, <div key={'par' + par[0][0].operadora}>{tt && <Tit>{tt}</Tit>}<div className="duas">{par.map(([t, [c0]]) => <div key={t.operadora}><Tab t={t} cols={[c0]} linhasT={t.itens.map(([item, v]) => ({ item, v: [v[c0]] }))} largura="100%" item="46mm" /><Notas t={t} /></div>)}</div></div>);
  });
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
  for (const op of ops) {
    const tc = cop.find(t => t.operadora === op), tk = car.find(t => t.operadora === op);
    if (tc) {
      // colunas da mesma modalidade juntas, no máximo 5 por tabela
      const grupos = [];
      tc.colunas.forEach((c, i) => { const g = grupos.at(-1); if (g && g.tipo === c.tipo && g.cols.length < 5) g.cols.push(i); else grupos.push({ tipo: c.tipo, cols: [i] }); });
      grupos.forEach((g, gi) => addTabela(add, `tc${op}${gi}`, gi === 0 ? 'Coparticipação' : '', tc, g.cols, gi < grupos.length - 1));
    }
    if (tk) addTabela(add, 'car' + op, 'Carências', tk, tk.colunas.map((_, i) => i));
  }
  const tit = { cop: 'Tabela de <em>coparticipação</em>', car: 'Tabela de <em>carências</em>', ambos: 'Coparticipação <em>e carências</em>' }[conteudo];
  const sub = { car: 'Prazos de carência de cada operadora, para você planejar o uso do plano desde o primeiro dia.', cop: 'Quanto se paga ao usar o plano em cada operadora, com os limites por procedimento.', ambos: 'Quanto se paga ao usar o plano e os prazos de carência de cada operadora.' }[conteudo];
  return distribuir(B, { titulo: tit, sub, meta: [['Operadora' + (ops.length > 1 ? 's' : ''), operadora || 'Todas'], ['Atualizado em', new Date().toLocaleDateString('pt-BR')]] });
}
