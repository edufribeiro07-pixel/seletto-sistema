// Páginas do PDF do estudo de coparticipação. Os números vêm de calcular() em lib/estudo.js.
// Os gráficos são blocos de HTML (e não SVG com texto) para saírem iguais no arquivo gerado.
import { Stethoscope, TestTube, ScanLine, Syringe, BedDouble, HeartHandshake, Siren, Activity, Brain } from 'lucide-react';
import { brl, hoje, lista } from './format.js';
import { distribuir, addPassos, Tit, Logo, Circulo } from './pdf-layout.jsx';
import { logoDe } from './operadoras.js';
import { conclusaoFinal, de, maiusc, viradaTxt } from './estudo.js';

const ICONES = { consulta: Stethoscope, exame: TestTube, exameEsp: ScanLine, proc: Syringe, internacao: BedDouble, terapia: HeartHandshake, pronto: Siren, procEsp: Activity, terapiaEsp: Brain };
export const DISC_ESTUDO = 'Simulação com uso estimado. Os valores da coparticipação seguem a tabela de cada operadora e podem mudar. O que vale é o contrato e as condições do produto contratado.';
const N = ({ n }) => <i className="enum">{n}</i>;
const fixo = t => t.replace(/R\$ /g, 'R$\u00a0'); // não separa o R$ do valor
const milhar = v => (v / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const CENAS = [[0, 'Sem usar'], [.5, 'Metade do uso'], [1, 'Uso simulado'], [2, 'Dobro do uso']];

export function montarEstudo(e, r) {
  if (!r.opcoes.length) return [];
  const B = [], add = (h, el) => B.push({ h, el }), { opcoes: os, grupos, menor, maior } = r;
  const uma = os.length === 1, ops = [...new Set(os.map(o => o.operadora))], maxTotal = maior.total, comUso = grupos.some(g => g.total > 0);
  const vidas = r.vidas ? `${r.vidas} ${r.vidas === 1 ? 'vida' : 'vidas'}` : null;

  // resultado
  const empate = !uma && r.diferenca === 0;
  add(48, <div className="dq" key="res"><div className="tx"><span className="tag">Resultado da simulação</span>
    <h3>{ops.length === 1 && logoDe(ops[0]) && <Logo op={ops[0]} h="8mm" />}<span>{uma ? os[0].titulo : empate ? 'As opções empatam no ano' : `${maiusc(menor.frase)} tem o menor custo no ano`}</span></h3>
    <p>{uma ? `Somando as 12 mensalidades e o uso estimado, o ano fica em ${brl(menor.total)}.` : empate ? `Com o uso estimado, todas ficam em ${brl(menor.total)}.` : `Com o uso estimado, fica em ${brl(menor.total)}. O custo ${de(maior.frase)} fica em ${brl(maior.total)}.`}</p></div>
    <div className="pr"><span>{uma ? 'por mês, em média' : 'diferença no ano'}</span><b>{brl(uma ? menor.porMes : r.diferenca)}<Circulo /></b><span>{uma ? 'mensalidade e uso' : `${brl(r.diferenca / 12)} por mês`}</span></div></div>);

  // o ano inteiro: um bloco por opção, para dividir bem entre as páginas
  os.forEach((o, i) => add((i ? 0 : 24) + 25 + (i === os.length - 1 ? 8 : 0), <div key={'ano' + o.n}>{i === 0 && <><Tit>Quanto custa o ano inteiro</Tit>
    <p className="lead">São 12 mensalidades mais a coparticipação estimada pelo uso do plano{r.vidas > 1 ? `, somando as ${r.vidas} vidas` : ''}.</p>
    <div className="eleg"><span><i className="m" />Mensalidades</span><span><i className="u" />Coparticipação estimada</span></div></>}
    <div className={`el${i === os.length - 1 ? ' ult' : ''}${os.length > 3 ? ' junto' : ''}`}>
      <div className="eq">{!uma && <N n={o.n} />}<div>{ops.length > 1 && logoDe(o.operadora) && <Logo op={o.operadora} h="5.5mm" />}<b>{o.titulo}</b><small>{o.sub}</small></div></div>
      <div className="eb"><div className="ebar"><i className="m" style={{ width: o.anual / maxTotal * 100 + '%' }} />{o.copart > 0 && <i className="u" style={{ width: `calc(${o.copart / maxTotal * 100}% - .6mm)` }} />}</div>
        <div className="edet"><span>12 × {brl(o.mensalidade)}<b>{brl(o.anual)}</b></span><span>Coparticipação<b>{brl(o.copart)}</b></span></div></div>
      <div className="et"><b>{brl(o.total)}</b><small>média mensal {brl(o.porMes)}</small></div>
    </div></div>));

  // de onde vem a coparticipação
  if (comUso) {
    const maxItem = Math.max(...grupos.flatMap(g => r.linhas.map(s => g.custos[s.id].total || 0)), 1);
    const larg = grupos.length === 1 ? '58mm' : undefined;
    const cada = (c, s) => c.valor === 0 ? null : c.mudou || !c.tabela ? `estimado em ${brl(c.valor)} por ${s.um}` : c.tabela.texto.replace(/^(\d+%) \((até .*)\)$/, `$1, $2 por ${s.um}`);
    const sem = os.filter(o => !o.grupo);
    add(40 + r.linhas.length * 13.5, <div key="uso"><Tit>De onde vem a coparticipação</Tit>
      <p className="lead">Esta é a utilização que consideramos em 12 meses{r.vidas > 1 ? `, somando as ${r.vidas} vidas` : ''}, com o custo de cada serviço.</p>
      <table className="euso"><thead><tr><th>Serviço</th><th className="q">No ano</th>{grupos.map(g => <th key={g.chave} style={{ width: larg }}>{!uma && g.opcoes.map(i => <N key={i} n={os[i].n} />)}<span>{r.so === 'tipo' ? os[g.opcoes[0]].titulo : g.opcoes.length === 1 ? (r.plano ? os[g.opcoes[0]].titulo : g.nome) : 'Mesma coparticipação'}</span></th>)}</tr></thead>
        <tbody>{r.linhas.map(s => { const I = ICONES[s.id]; return <tr key={s.id}><td><div className="esv"><span className="eic"><I size={17} color="#1b22a7" strokeWidth={2} /></span>{s.nome}</div></td><td className="q">{r.uso[s.id]}</td>
          {grupos.map(g => { const c = g.custos[s.id]; return <td key={g.chave}>{c.valor === 0 ? c.tabela?.fora && !c.mudou ? <small>não consta na tabela</small> : <span className="ok">Isento</span> : c.valor == null ? <small>a confirmar</small> : <><b>{brl(c.total)}</b><div className="emini"><i style={{ width: Math.max(1.5, c.total / maxItem * 100) + '%' }} /></div><small>{cada(c, s)}</small></>}</td>; })}</tr>; })}</tbody>
        <tfoot><tr><td>Coparticipação no ano</td><td />{grupos.map(g => <td key={g.chave}><b>{brl(g.total)}</b></td>)}</tr></tfoot></table></div>);
    add(18, <div key="notas"><ul className="notas enotas">{sem.length > 0 && <li>{sem.map(o => o.titulo).join(', ')}: nenhuma cobrança pelo uso dentro da cobertura contratada.</li>}{notas(grupos, r).map(t => <li key={t}>{t}</li>)}</ul></div>);
  }

  // e se o uso for outro
  if (comUso) {
    const val = (o, f) => o.anual + o.copart * f, topo = Math.max(...os.map(o => val(o, 2)));
    add(100, <div key="cenas"><Tit>E se o uso for diferente?</Tit>
      <p className="lead">O mesmo ano em quatro níveis de uso. Valores em milhares de reais.</p>
      <div className="ecenas">{CENAS.map(([f, t]) => <div key={f} className={f === 1 ? 'on' : ''}><div className="ecols">{os.map(o => <div key={o.n} style={{ width: os.length > 2 ? '8.5mm' : '12mm' }}><b>{milhar(val(o, f))}</b>
          {o.copart * f > 0 && <i className="u" style={{ height: 32 * o.copart * f / topo + 'mm' }} />}<i className={`m${o.copart * f > 0 ? '' : ' so'}`} style={{ height: 32 * o.anual / topo + 'mm' }} />{!uma && <N n={o.n} />}</div>)}</div><span>{t}</span></div>)}</div>
      <div className="eleg sob"><span><i className="m" />Mensalidades</span><span><i className="u" />Coparticipação</span>{!uma && os.map(o => <span key={o.n}><N n={o.n} />{o.titulo}{r.so === 'misto' && o.sub ? <small>{o.sub}</small> : null}</span>)}</div></div>);
  }

  add(60, <div key="conc"><Tit>Conclusão</Tit>
    <div className="econc">{conclusaoFinal(e, r).split(/\n+/).filter(Boolean).map((p, i) => <p key={i}>{fixo(p)}</p>)}</div>
    {comUso && r.viradas.length > 0 && <div className="evir"><b>O que muda se o uso mudar</b>{r.viradas.map(v => <p key={v.b.n}>{fixo(viradaTxt(v))}</p>)}</div>}
    {comUso && <div className="alert"><b>Importante:</b> a coparticipação estimada não é uma cobrança fixa nem um valor obrigatório. É uma projeção. Usando menos o plano, o valor diminui. Usando mais, pode aumentar.</div>}</div>);
  addPassos(add, uma ? 'Faz sentido para você?' : 'Qual combina com você?');

  const nome = (e.cliente || '').trim() || r.plano || 'Quanto custa o ano';
  return distribuir(B, { foto: true, sobe: true, nome, oque: 'Estudo anual de coparticipação', linha: [nome === r.plano ? null : r.plano, vidas, hoje()].filter(Boolean).join('  ·  '), numero: e.numero || '', ref: ['Estudo de coparticipação', nome === 'Quanto custa o ano' ? null : nome].filter(Boolean).join(' · ') });
}

function notas(grupos, r) {
  const L = [], tabs = [...new Set(grupos.filter(g => g.tabela).map(g => g.tabela))], add = t => { if (!L.includes(t)) L.push(t); };
  if (tabs.length) add(`Referência: ${tabs.map(t => t.titulo).join('; ')}. Quando a cobrança é em porcentagem, usamos o valor máximo por uso.`);
  for (const g of grupos) for (const s of r.linhas) {
    const c = g.custos[s.id], t = c.tabela, qual = grupos.length > 1 ? ` (${g.nome})` : '';
    if (c.mudou && t.valor > c.valor) add(`${s.nome}${qual}: usamos uma estimativa. Pela tabela da operadora, o valor pode chegar a ${brl(t.valor)} por ${s.um}.`);
  }
  for (const g of grupos) {
    const fora = r.linhas.filter(x => g.custos[x.id].tabela?.fora && !g.custos[x.id].mudou).map(x => x.nome.toLowerCase());
    if (fora.length) add(`A tabela da ${g.operadora} não traz ${lista(fora)}, por isso ${fora.length > 1 ? 'esses itens não entraram' : 'esse item não entrou'} na soma${grupos.length > 1 ? ` do ${g.nome}` : ''}.`);
  }
  for (const g of grupos) if (g.limite) add(`A ${g.operadora} tem limite mensal de coparticipação de ${g.limite}${grupos.length > 1 ? ` no ${g.nome}` : ''}. O limite não foi descontado aqui, então o valor real pode ser menor.`);
  return L;
}
