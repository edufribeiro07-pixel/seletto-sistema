// Estudo de coparticipação: soma 12 mensalidades com o uso estimado do ano e compara as opções.
// Os valores por serviço vêm das tabelas de lib/coparticipacao.js (o máximo cobrado por uso) e podem ser trocados na tela.
import { copartDe } from './coparticipacao.js';
import { COPART_NOME } from './opcoes.js';
import { brl, norm, lista } from './format.js';

// qtd: uso padrão do estudo da Seletto. acha: nome da linha nas tabelas das operadoras.
export const SERVICOS = [
  { id: 'consulta', nome: 'Consultas médicas', um: 'consulta', qtd: 12, acha: /^consultas? (medica|eletiva|em consultorio)|^consultas eletivas/ },
  { id: 'exame', nome: 'Exames básicos', um: 'exame', qtd: 24, acha: /^exames (basicos|simples|complementares a)/ },
  { id: 'exameEsp', nome: 'Exames especiais', um: 'exame', qtd: 4, acha: /^exames (especiais|complexos|complementares b)/ },
  { id: 'proc', nome: 'Procedimentos básicos', um: 'procedimento', qtd: 4, acha: /^procedimentos (basicos|ambulatoriais)/ },
  { id: 'internacao', nome: 'Internações', um: 'internação', qtd: 6, acha: /^internac(ao|oes)(?!.*psiq)/ },
  { id: 'terapia', nome: 'Sessões de terapia', um: 'sessão', qtd: 12, acha: /^(demais )?terapias(?! especiais)/ },
  { id: 'pronto', nome: 'Idas ao pronto-socorro', um: 'ida', qtd: 0, acha: /pronto-socorro|de urgencia/ },
  { id: 'procEsp', nome: 'Procedimentos especiais', um: 'procedimento', qtd: 0, acha: /^procedimentos especiais/ },
  { id: 'terapiaEsp', nome: 'Terapias especiais', um: 'sessão', qtd: 0, acha: /^terapias especiais/ },
];
export const USO_PADRAO = Object.fromEntries(SERVICOS.map(s => [s.id, s.qtd]));
export const MAX_CENARIOS = 4;
export const TIPOS = [['t', 'Total'], ['p', 'Parcial'], ['s', 'Sem coparticipação']];
const tp = t => t === 'c' ? 't' : t || 't';
const r2 = v => Math.round((v + Number.EPSILON) * 100) / 100;

export const novoCenario = (x = {}) => ({ id: Math.random().toString(36).slice(2, 9), operadora: '', nome: '', acomodacao: 'Enfermaria', tipo: 't', mensalidade: null, ...x });
export const ESTUDO_VAZIO = { cliente: '', vidas: null, cenarios: [], uso: USO_PADRAO, custos: {}, conclusao: null };

// "30% (até R$ 45,79)" -> 45.79; "Isento" -> 0; sem valor em reais -> null
export function valorDaTabela(txt) {
  if (/^(isento|nao se aplica)$/.test(norm(txt))) return 0;
  const m = String(txt).match(/R\$\s*([\d.]+,\d{2})/);
  return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : null;
}

// Quem paga a mesma coparticipação divide a mesma coluna de valores (ex.: enfermaria e apartamento do mesmo plano)
export function tabelaDe(c, vidas) {
  const tipo = tp(c.tipo);
  if (tipo === 's') return null;
  const r = c.operadora ? copartDe({ operadora: c.operadora, nome: c.nome || '', produtoKoter: c.produtoKoter }, tipo, vidas || 0) : null;
  if (!r) return { chave: ['manual', norm(c.operadora), norm(c.nome), tipo].join('|'), tabela: null, itens: {} };
  const itens = {};
  for (const s of SERVICOS) {
    const l = r.tabela.itens.find(([n]) => s.acha.test(norm(n)));
    itens[s.id] = l ? { texto: l[1][r.col], valor: valorDaTabela(l[1][r.col]) } : { texto: 'Não consta na tabela', valor: 0, fora: true };
  }
  const lim = r.tabela.itens.find(([n]) => /^limite mensal/.test(norm(n)));
  return { chave: r.tabela.operadora + '|' + r.col, tabela: r.tabela, coluna: r.tabela.colunas[r.col].nome, itens, limite: lim ? lim[1][r.col] : null };
}

// o nome que diferencia cada opção, o que é comum a todas e como ela entra numa frase
function rotulos(cs) {
  const igual = f => cs.every(c => f(c) === f(cs[0])), plano = c => norm(c.operadora + '|' + c.nome);
  const mp = igual(plano), ma = igual(c => c.acomodacao), mt = igual(c => tp(c.tipo));
  // o nome do plano basta, a não ser que ele apareça mais de uma vez
  const nomeLongo = c => { const irmas = cs.filter(x => plano(x) === plano(c)), varia = f => irmas.some(x => f(x) !== f(c)); return [c.nome || 'plano', varia(x => x.acomodacao) && c.acomodacao, varia(x => tp(x.tipo)) && COPART_NOME[tp(c.tipo)].toLowerCase()].filter(Boolean).join(' '); };
  const rs = cs.map(c => {
    const dif = [], com = [];
    (mp ? com : dif).push(c.nome || 'Plano');
    if (c.acomodacao) (ma ? com : dif).push(c.acomodacao);
    (mt && !(mp && ma) ? com : dif).push(COPART_NOME[tp(c.tipo)].replace(/^Com c/, 'C'));
    const so = dif.length === 1, t = tp(c.tipo);
    const frase = so && mp && ma ? { t: 'a coparticipação total', p: 'a coparticipação parcial', s: 'a opção sem coparticipação' }[t]
      : so && mp ? ({ Apartamento: 'o apartamento', Enfermaria: 'a enfermaria' }[c.acomodacao] || 'a opção ' + c.acomodacao) : 'o ' + nomeLongo(c);
    return { titulo: dif[0], sub: (dif.length > 1 ? dif.slice(1) : com).join(' · '), frase };
  });
  // opções idênticas (ex.: duas cotações do mesmo plano) ganham número para não confundir
  const n = rs.map(r => r.frase);
  rs.forEach((r, i) => { if (n.filter(x => x === n[i]).length > 1) { r.titulo += ` (opção ${i + 1})`; r.frase = `a opção ${i + 1}`; } });
  return { rs, so: mp && ma && !mt ? 'tipo' : mp && mt && !ma ? 'acomodacao' : 'misto', plano: mp ? [cs[0].nome, ma && cs[0].acomodacao].filter(Boolean).join(' · ') : '' };
}

export function calcular(e) {
  const vidas = e.vidas || 0, uso = { ...USO_PADRAO, ...e.uso };
  const cs = (e.cenarios || []).filter(c => c.mensalidade > 0), pendencias = [];
  (e.cenarios || []).forEach((c, i) => { if (!(c.mensalidade > 0)) pendencias.push(`Falta a mensalidade da opção ${i + 1}.`); });
  if (!cs.length) return { opcoes: [], grupos: [], linhas: [], pendencias, uso };
  const { rs, so, plano } = rotulos(cs), grupos = [];
  const opcoes = cs.map((c, i) => {
    const t = tabelaDe(c, vidas); let g = null;
    if (t) {
      g = grupos.find(x => x.chave === t.chave);
      if (!g) { g = { ...t, nome: c.nome, operadora: c.operadora, tipo: tp(c.tipo), opcoes: [] }; grupos.push(g); }
      g.opcoes.push(i);
    }
    return { ...c, tipo: tp(c.tipo), n: i + 1, ...rs[i], grupo: g };
  });
  for (const g of grupos) {
    const meu = e.custos?.[g.chave] || {};
    g.custos = Object.fromEntries(SERVICOS.map(s => {
      const tab = g.itens[s.id], valor = meu[s.id] ?? tab?.valor ?? null;
      return [s.id, { valor, tabela: tab, mudou: tab ? valor !== tab.valor : false, total: valor == null ? null : r2(valor * (uso[s.id] || 0)) }];
    }));
    const falta = SERVICOS.filter(s => uso[s.id] > 0 && g.custos[s.id].valor == null);
    if (falta.length) pendencias.push(`${g.nome || 'Plano sem nome'}: preencha o valor de ${lista(falta.map(s => s.nome.toLowerCase()))}.`);
    g.total = r2(SERVICOS.reduce((a, s) => a + (g.custos[s.id].total || 0), 0));
    // só cobra terapias, considerando todos os serviços e não só os usados na simulação
    g.soTerapia = SERVICOS.every(s => /^terapia/.test(s.id) || g.custos[s.id].valor === 0) && g.custos.terapia.valor > 0;
  }
  for (const o of opcoes) {
    o.copart = o.grupo?.total || 0; o.anual = r2(o.mensalidade * 12); o.total = r2(o.anual + o.copart); o.porMes = r2(o.total / 12);
  }
  const ord = [...opcoes].sort((a, b) => a.total - b.total);
  const r = { opcoes, grupos, uso, vidas, so, plano, pendencias, menor: ord[0], maior: ord.at(-1), diferenca: r2(ord.at(-1).total - ord[0].total), linhas: SERVICOS.filter(s => uso[s.id] > 0) };
  r.viradas = viradas(r); r.conclusao = conclusao(r);
  return r;
}

// quantas vezes o uso simulado faz a opção de mensalidade menor empatar com cada uma das outras
function viradas({ opcoes }) {
  const a = [...opcoes].sort((x, y) => x.mensalidade - y.mensalidade || x.copart - y.copart)[0];
  return opcoes.filter(b => b !== a && b.anual > a.anual).map(b => ({ a, b, vezes: a.copart > b.copart ? (b.anual - a.anual) / (a.copart - b.copart) : null }));
}
export const vezesTxt = v => { const x = Math.floor(v * 10) / 10; return `${x.toLocaleString('pt-BR')} ${x < 2 ? 'vez' : 'vezes'}`; };
export const de = f => f.replace(/^([ao]) /, 'd$1 ');
export const maiusc = s => s.charAt(0).toUpperCase() + s.slice(1);

export function viradaTxt({ a, b, vezes }) {
  if (vezes == null) return a.copart === b.copart
    ? `Entre ${a.frase} e ${b.frase}, a diferença é a mesma com qualquer uso, porque a coparticipação é igual.`
    : `${maiusc(a.frase)} custa menos que ${b.frase} com qualquer nível deste uso.`;
  if (vezes >= 1.1) return `${maiusc(a.frase)} só passa a custar mais que ${b.frase} se o uso for maior que ${vezesTxt(vezes)} o desta simulação.`;
  if (vezes > 0.95) return `Com o uso desta simulação, ${a.frase} e ${b.frase} praticamente empatam.`;
  return `${maiusc(a.frase)} custa menos que ${b.frase} enquanto o uso ficar abaixo de ${Math.floor(vezes * 100)}% do que foi simulado.`;
}

// Texto da conclusão, sem dizer que o menor preço é a melhor escolha
function conclusao({ opcoes, so, menor, maior, diferenca }) {
  if (opcoes.length === 1) {
    const o = opcoes[0];
    return `As mensalidades somam ${brl(o.anual)} no ano. ${o.copart ? `Com o uso estimado, a coparticipação acrescenta ${brl(o.copart)}, e o ano fica em ${brl(o.total)}. Se o uso for menor, esse valor também cai.` : 'Não há cobrança de coparticipação pelo uso simulado, então esse é o custo estimado do ano.'}`;
  }
  const P = [];
  if (so === 'tipo') {
    const m = [...opcoes].sort((a, b) => a.mensalidade - b.mensalidade), a = m[0];
    for (const b of m.slice(1)) {
      const d = r2(b.total - a.total), dm = r2(b.mensalidade - a.mensalidade);
      P.push(`${maiusc(a.frase)} tem mensalidade ${brl(dm)} menor que ${b.frase}. ${d > 0 ? `Mesmo somando o uso estimado, ela custa ${brl(d)} a menos no ano.` : d < 0 ? `Com o uso estimado, porém, ela custa ${brl(-d)} a mais no ano.` : 'Com o uso estimado, as duas empatam no ano.'}`);
      if (b.tipo === 's') P.push('Sem coparticipação, o valor do mês não muda com o uso do plano, e é a opção de maior previsibilidade.');
      else if (b.grupo?.soTerapia) P.push('Na parcial, a cobrança pelo uso fica restrita às terapias, o que dá mais previsibilidade.');
    }
    P.push('A escolha depende da frequência de uso e do que pesa mais para vocês: uma mensalidade menor ou mais previsibilidade nos gastos.');
  } else if (so === 'acomodacao') {
    P.push(`Entre ${menor.frase} e ${maior.frase}, a diferença é de ${brl(diferenca)} por ano, ou ${brl(r2(diferenca / 12))} por mês.`);
    P.push('Em caso de internação, a enfermaria é uma acomodação coletiva e o apartamento é individual, com mais privacidade.');
    P.push('A escolha depende de quanto essa privacidade vale para vocês em relação à diferença no ano.');
  } else {
    P.push(`Nesta simulação, o custo do ano vai de ${brl(menor.total)} (${menor.frase.replace(/^o /, '')}) a ${brl(maior.total)} (${maior.frase.replace(/^o /, '')}), uma diferença de ${brl(diferenca)}.`);
    P.push('O custo é uma parte da decisão. Vale comparar também a rede credenciada, a acomodação e a abrangência de cada plano.');
  }
  return P.join(' ');
}
// o texto editado à mão só vale enquanto os números que ele descreve não mudarem
export const conclusaoFinal = (e, r) => e.conclusao && e.conclusao.base === r.conclusao ? e.conclusao.texto : r.conclusao;

// ---------- ligação com a cotação ----------
export const cenariosDaCotacao = c => (c.opcoes || []).filter(o => o.incluir !== false).flatMap(o => o.mods.filter(m => m.total > 0).map(m => ({ id: o.key + '|' + tp(m.tipo), operadora: o.operadora, nome: o.nome, produtoKoter: o.produtoKoter, acomodacao: o.acomodacao || '', tipo: tp(m.tipo), mensalidade: m.total })));
export function estudoDaCotacao(c) {
  const todos = cenariosDaCotacao(c), dest = c.opcoes?.find(o => o.key === c.destaque && o.incluir !== false), k = o => o.key + '|';
  const meus = dest ? todos.filter(x => x.id.startsWith(k(dest))) : [];
  const base = meus.length ? meus : todos.filter(x => todos[0] && x.id.slice(0, x.id.lastIndexOf('|')) === todos[0].id.slice(0, todos[0].id.lastIndexOf('|')));
  const m = c.opcoes?.find(o => o.mods.length)?.mods[0];
  return { ...ESTUDO_VAZIO, cliente: c.perfil?.empresa || c.perfil?.nome || '', vidas: m?.faixas?.reduce((a, f) => a + (f.vidas || 1), 0) || null, cenarios: base.slice(0, MAX_CENARIOS) };
}
