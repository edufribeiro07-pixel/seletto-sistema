// Monta as páginas A4 do PDF da Seletto: estima a altura de cada bloco e distribui nas páginas.
import { brl, faixaTxt, dataBR, lista } from './format.js';
import { COPART_CURTO } from './opcoes.js';
import { numeroTxt } from './dados.js';
import { logoDe } from './operadoras.js';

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

export function montarPaginas(c, modo) {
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
  }

  if (modo === 'r') addRede(add, os, c.destaque, true);

  // distribui nas páginas
  const pags = [{ grande: true, titulo: cab[0], sub: cab[1], meta, blocos: [], usado: 0 }];
  for (const b of B) {
    let p = pags[pags.length - 1];
    const cap = p.grande ? CAP_1 : CAP_N;
    if (p.usado + b.h > cap && p.blocos.length) { p = { grande: false, blocos: [], usado: 0 }; pags.push(p); }
    p.blocos.push(b.el); p.usado += b.h;
  }
  return pags;
}

function addRede(add, os, destaque, comAvisoTitulo) {
  const cards = os.filter(o => o.rede.length);
  if (!cards.length) return;
  const nac = os.some(o => o.abrangencia === 'nacional');
  const nota = <div className="alert" style={{ margin: '0 0 4mm' }}><b>Rede apresentada:</b> principais hospitais de Salvador.{nac ? ' Os planos de abrangência nacional têm uma rede sólida em todo o Brasil.' : ''} Se precisar da rede de algum município específico, é só pedir que eu envio.</div>;
  chunk(cards, 2).forEach((par, i) => {
    const n = Math.max(...par.map(o => Math.min(o.rede.length, MAX_HOSP) + (o.rede.length > MAX_HOSP ? 1 : 0)));
    const dif = Math.max(...par.map(o => linhas(o.diferencial || '', 50)));
    add((i === 0 ? 30 : 0) + 24 + n * 4.7 + (dif ? dif * 4.2 + 4 : 0), <div key={'rede' + i}>
      {i === 0 && <><h2>Rede credenciada – principais hospitais</h2>{nota}</>}
      <div className="cards">{par.map(o => <div key={o.key} className={`card${o.key === destaque ? ' best' : ''}`}>
        <div className="opl" style={{ display: 'flex', alignItems: 'center', gap: '3mm' }}>{logoDe(o.operadora) && <Logo op={o.operadora} h="6.5mm" />}<span>{[logoDe(o.operadora) ? null : o.operadora, o.acomodacao, o.abrangencia && (o.abrangencia === 'nacional' ? 'Nacional' : 'Regional')].filter(Boolean).join(' · ')}</span></div>
        <h3>{logoDe(o.operadora) ? nomeProduto(o) : o.nome}</h3>
        <ul>{o.rede.slice(0, MAX_HOSP).map(h => <li key={h} className={h.startsWith('⭐') ? 'st' : ''}>{h}</li>)}{o.rede.length > MAX_HOSP && <li>e mais {o.rede.length - MAX_HOSP} {o.rede.length - MAX_HOSP === 1 ? 'prestador' : 'prestadores'}</li>}</ul>
        {o.diferencial && <div className="dif">{o.diferencial}</div>}
      </div>)}</div></div>);
  });
}

function addCopart(add, os) {
  const ms = new Set(os.flatMap(o => o.mods.map(m => m.tipo)));
  const it = [];
  if (ms.has('t') || ms.has('c')) it.push([ms.has('t') && !ms.has('c') ? 'Coparticipação total' : 'Com coparticipação', 'Mensalidade mais econômica, com cobrança nos procedimentos utilizados.']);
  if (ms.has('p')) it.push(['Coparticipação parcial', 'Mensalidade um pouco maior, com cobrança só nas terapias previstas no contrato.']);
  if (ms.has('s')) it.push(['Sem coparticipação', 'Mensalidade mais alta, sem cobrança pelos procedimentos cobertos.']);
  if (!it.length) return;
  const soAmil = os.every(o => o.operadora === 'Amil');
  add(40, <div key="cop"><h2>Entenda a coparticipação</h2><div className="cards">{it.map(([t, d]) => <div className={`card${it.length > 2 ? ' c3' : ''}`} key={t}><h3 style={{ fontSize: '10pt' }}>{t}</h3><div className="dif" style={{ border: 0, padding: 0, marginTop: '1mm' }}>{d}</div></div>)}</div>
    {soAmil && <p style={{ fontSize: '9pt', margin: '-1mm 0 0', color: '#55607f' }}>A Amil não tem modalidade sem coparticipação nesses produtos.</p>}</div>);
}
