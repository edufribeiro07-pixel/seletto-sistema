import { norm, titulo } from './format.js';

// Modalidade de coparticipação do Koter -> código interno
// Só existem 3 modalidades: t = coparticipação total ("Com Copart." e o "30%" da Amil), p = parcial (Amil, Hapvida e Proasa), s = sem.
// 'c' ficou só para cotações antigas e vale o mesmo que 't'.
export function tipoCopart(s) {
  const n = norm(s);
  if (/parcial/.test(n)) return 'p';
  if (/sem/.test(n)) return 's';
  return 't';
}
export const COPART_NOME = { t: 'Com coparticipação total', p: 'Com coparticipação parcial', c: 'Com coparticipação total', s: 'Sem coparticipação' };
export const COPART_CURTO = { t: 'Copart. total', p: 'Copart. parcial', c: 'Copart. total', s: 'Sem copart.' };
const ORDEM = { t: 0, c: 0, p: 1, s: 1 };

export const limpaProduto = p => String(p || '').replace(/\s+-\s+\d+\s+a\s+\d+\s+vidas.*$/i, '').replace(/\s+—$/, '').trim();

// acha o produto do cadastro pelo nome que vem do Koter
export function achaProduto(catalogo, operadora, produto) {
  const p = norm(limpaProduto(produto)), op = norm(operadora);
  let best = null, len = 0;
  for (const c of catalogo) {
    if (c.ativo === false) continue;
    if (op && norm(c.operadora) && !op.includes(norm(c.operadora).split(' ')[0]) && !norm(c.operadora).includes(op.split(' ')[0])) continue;
    for (const a of [c.nome, ...(c.apelidos || [])]) {
      const an = norm(a);
      if ((p === an || p.startsWith(an + ' ') || p.startsWith(an) || an.endsWith(' ' + p)) && an.length > len) { best = c; len = an.length; }
    }
  }
  return best;
}

// hospitais do Koter de uma coluna da rede (com internação), como lista de nomes
function redeDoKoter(rede, idx) {
  if (!rede || idx < 0) return [];
  return rede.hospitais
    .filter(h => /\bH\b/.test(h.atendimento[idx] || '') || /H PED/.test(h.atendimento[idx] || ''))
    .filter(h => !h.cidade || /salvador/i.test(h.cidade))
    .sort((a, b) => (/hosp/i.test(b.nome) ? 1 : 0) - (/hosp/i.test(a.nome) ? 1 : 0))
    .map(h => titulo(h.nome) + (h.apenasPediatria?.[idx] ? ' — apenas pediatria' : ''));
}

// Junta os planos do Koter em opções (mesmo produto e acomodação), com as modalidades lado a lado
export function montaOpcoes(koter, catalogo) {
  const grupos = new Map();
  const cols = koter.rede?.colunas || [];
  koter.planos.forEach((pl, i) => {
    const nomeLimpo = limpaProduto(pl.produto);
    const k = `${pl.operadora}|${nomeLimpo}|${pl.acomodacao}`;
    if (!grupos.has(k)) {
      const cad = achaProduto(catalogo, pl.operadora, pl.produto);
      grupos.set(k, {
        key: k, produtoId: cad?.id || null, produtoKoter: pl.produto,
        nome: cad?.nome || `${pl.operadora === nomeLimpo.split(' ')[0] ? '' : pl.operadora + ' '}${nomeLimpo}`.trim(),
        operadora: pl.operadora, acomodacao: pl.acomodacao || '',
        abrangencia: cad?.abrangencia || null, cnpjMinMeses: cad?.cnpjMinMeses || 0,
        diferencial: cad?.diferencial || '', curto: cad?.curto || '',
        rede: cad?.rede?.length ? [...cad.rede] : [], redeIdx: [], mods: [], incluir: true,
      });
    }
    const g = grupos.get(k);
    const idx = cols.length === koter.planos.length ? i : cols.findIndex(c => norm(c) === norm(pl.produto));
    if (idx >= 0) g.redeIdx.push(idx);
    g.mods.push({ tipo: tipoCopart(pl.copart), koter: pl.copart, total: pl.total, iof: pl.iof, faixas: pl.faixas });
  });
  const out = [...grupos.values()];
  for (const g of out) {
    g.mods.sort((a, b) => ORDEM[a.tipo] - ORDEM[b.tipo]);
    if (!g.rede.length) g.rede = redeDoKoter(koter.rede, g.redeIdx[0] ?? -1).slice(0, 12);
    g.redeDoKoter = !achaProduto(catalogo, g.operadora, g.produtoKoter)?.rede?.length;
  }
  return out;
}

// quando só existe o PDF de rede (sem preços)
export function opcoesSoRede(koter, catalogo) {
  return (koter.rede?.colunas || []).map((col, i) => {
    const cad = achaProduto(catalogo, '', col);
    return { key: `rede|${col}|${i}`, produtoId: cad?.id || null, produtoKoter: col, nome: cad?.nome || col, operadora: cad?.operadora || '', acomodacao: '',
      abrangencia: cad?.abrangencia || null, cnpjMinMeses: cad?.cnpjMinMeses || 0, diferencial: cad?.diferencial || '', curto: cad?.curto || '',
      rede: cad?.rede?.length ? [...cad.rede] : redeDoKoter(koter.rede, i).slice(0, 12), redeIdx: [i], mods: [], incluir: true, redeDoKoter: !cad?.rede?.length };
  });
}

export const menorTotal = o => Math.min(...o.mods.map(m => m.total ?? Infinity));

// só as opções marcadas para ir na cotação
export const incluidas = ops => (ops || []).filter(o => o.incluir !== false);
// opção usada para preencher a venda: o destaque, se estiver marcado e com valor, ou a primeira com valor
export const opcaoDaVenda = c => { const v = incluidas(c.opcoes).filter(o => o.mods.length); return v.find(o => o.key === c.destaque) || v[0]; };
export const hospitaisDe = ops => [...new Set(ops.filter(o => o.incluir !== false).flatMap(o => o.rede.map(h => h.replace(/^⭐\s*/, '').replace(/\s+—.*$/, ''))))].sort();

// nome do produto sem a operadora na frente ("Proasa ADV 400" -> "ADV 400")
function semOperadora(o) {
  const n = norm(o.nome), op = norm(o.operadora);
  const k = n.startsWith(op + ' ') ? op.split(' ').length : n.startsWith(op.split(' ')[0] + ' ') ? 1 : 0;
  return o.nome.split(' ').slice(k).join(' ');
}

// uma rede por produto; produtos da mesma operadora com a mesma rede (ex.: Proasa ADV 300 e ADV 400) viram um card só
export function redeUnica(os) {
  const m = new Map();
  for (const o of os) {
    const k = o.rede.length ? o.operadora + '|' + o.rede.join('|') : 'nome|' + o.nome;
    const j = m.get(k);
    if (!j) m.set(k, { ...o, nomes: [o.nome] });
    else if (!j.nomes.includes(o.nome)) m.set(k, { ...j, nomes: [...j.nomes, o.nome], nome: `${j.nome} e ${semOperadora(o)}`, acomodacao: j.acomodacao === o.acomodacao ? j.acomodacao : '' });
  }
  return [...m.values()];
}
