// Dados da central de relatórios: as mesmas linhas servem para o PDF e para o Excel.
import { resumoContrato, reajusteDe, addMeses, diasEntre, hojeISO, r2 } from './financeiro.js';

// ---------- filtros ----------
export const PERIODOS_RECEBER = [['mes', 'Até o fim deste mês'], ['prox', 'Até o fim do próximo mês'], ['3m', 'Próximos 3 meses'], ['tudo', 'Tudo']];
export const MESES_NOME = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const PERIODOS_ANIV = [['30', 'Próximos 30 dias'], ['60', 'Próximos 60 dias'], ['90', 'Próximos 90 dias'], ['365', 'Próximos 12 meses'], ...MESES_NOME.map((m, i) => ['m' + (i + 1), 'Mês de ' + m])];
export const PERIODOS_VENDAS = [['mes', 'Este mês'], ['passado', 'Mês passado'], ['3m', 'Últimos 3 meses'], ['ano', 'Este ano'], ['tudo', 'Tudo']];
export const nomeDe = (lista, v) => (lista.find(x => x[0] === v) || [, ''])[1];

const fimDoMes = (hoje, n) => diaAntes(addMeses(hoje.slice(0, 7) + '-01', n + 1));
const diaAntes = iso => new Date(Date.parse(iso + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
export function limiteReceber(periodo, hoje = hojeISO()) {
  if (periodo === 'mes') return fimDoMes(hoje, 0);
  if (periodo === 'prox') return fimDoMes(hoje, 1);
  if (periodo === '3m') return addMeses(hoje, 3);
  return null; // tudo
}

export const filtrarOperadora = (contratos, op) => !op ? contratos : contratos.filter(c => (c.operadora || 'Sem operadora') === op);
export const operadorasDe = contratos => [...new Set(contratos.map(c => c.operadora || 'Sem operadora'))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

// ---------- a receber e vencidos ----------
// Parcelas de comissão ainda não recebidas (contratos ativos). Atrasadas sempre entram.
export function aReceber(contratos, periodo = 'tudo', hoje = hojeISO()) {
  const lim = limiteReceber(periodo, hoje);
  return contratos.filter(c => !c.cancelado).flatMap(c => resumoContrato(c).parcelas.filter(p => !p.paga).map(p => ({ c, p, atraso: p.previsao && p.previsao < hoje ? diasEntre(p.previsao, hoje) : 0 })))
    .filter(x => !lim || !x.p.previsao || x.p.previsao <= lim)
    .sort((a, b) => String(a.p.previsao || '9999').localeCompare(String(b.p.previsao || '9999')) || a.c.empresa.localeCompare(b.c.empresa, 'pt-BR'));
}
export function comissoesVencidas(contratos, hoje = hojeISO()) {
  return aReceber(contratos, 'tudo', hoje).filter(x => x.atraso > 0).sort((a, b) => b.atraso - a.atraso);
}
export function despesasVencidas(despesas, hoje = hojeISO()) {
  return despesas.filter(d => !d.pagoEm && d.vencimento && d.vencimento < hoje).map(d => ({ d, atraso: diasEntre(d.vencimento, hoje) })).sort((a, b) => b.atraso - a.atraso);
}
// soma por mês (yyyy-mm); atrasadas entram no mês atual
export function somaPorMes(itens, hoje = hojeISO()) {
  const m = new Map(), k0 = hoje.slice(0, 7);
  for (const x of itens) { const k = !x.p.previsao ? 'sem' : x.p.previsao < hoje ? k0 : x.p.previsao.slice(0, 7); m.set(k, r2((m.get(k) || 0) + x.p.liquido)); }
  return [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ k, v }));
}
export function somaPorOperadora(itens) {
  const m = new Map();
  for (const x of itens) { const k = x.c.operadora || 'Sem operadora', o = m.get(k) || { nome: k, v: 0, n: 0 }; o.v = r2(o.v + x.p.liquido); o.n++; m.set(k, o); }
  return [...m.values()].sort((a, b) => b.v - a.v);
}

// ---------- aniversário dos planos (reajuste anual) ----------
// filtro: '30' | '60' | '90' (próximos dias, inclui os que passaram há até 30 dias sem reajuste) ou 'm1'..'m12' (mês do aniversário)
export function aniversariosPlanos(contratos, filtro = '30', hoje = hojeISO()) {
  const ativos = contratos.filter(c => !c.cancelado && /^\d{4}-\d{2}-\d{2}$/.test(c.vigencia || ''));
  let l;
  if (String(filtro).startsWith('m')) {
    const m = Number(filtro.slice(1)), mAtual = Number(hoje.slice(5, 7)), ano = Number(hoje.slice(0, 4)) + (m < mAtual ? 1 : 0);
    l = ativos.filter(c => Number(c.vigencia.slice(5, 7)) === m).map(c => {
      const k = ano - Number(c.vigencia.slice(0, 4)), data = addMeses(c.vigencia, 12 * k);
      return { c, a: { ano: k, data, falta: diasEntre(hoje, data), feito: (c.reajustes || []).find(r => Number(r.ano) === k) } };
    }).filter(x => x.a.ano >= 1);
  } else l = ativos.map(c => ({ c, a: reajusteDe(c, hoje, 0) })).filter(x => x.a && x.a.falta <= Number(filtro));
  return l.sort((a, b) => a.a.data.localeCompare(b.a.data) || a.c.empresa.localeCompare(b.c.empresa, 'pt-BR'));
}

// ---------- vendas (cotações do comercial) ----------
export function cotacoesNoPeriodo(cotacoes, periodo = 'mes', hoje = hojeISO()) {
  const mes = hoje.slice(0, 7), ini = { mes: mes + '-01', passado: addMeses(mes + '-01', -1), '3m': addMeses(mes + '-01', -2), ano: hoje.slice(0, 4) + '-01-01' }[periodo];
  const fim = periodo === 'passado' ? mes + '-01' : null;
  return cotacoes.filter(c => { const d = String(c.criadaEm || '').slice(0, 10); return (!ini || d >= ini) && (!fim || d < fim); }).sort((a, b) => String(b.criadaEm).localeCompare(String(a.criadaEm)));
}
export function resumoVendas(cots) {
  const n = s => cots.filter(c => c.status === s).length;
  const fechadas = n('fechada'), perdidas = n('perdida'), abertas = cots.length - fechadas - perdidas;
  return { total: cots.length, fechadas, perdidas, abertas, taxa: cots.length ? fechadas / cots.length : 0, valor: r2(cots.filter(c => c.status === 'fechada').reduce((a, c) => a + (Number(c.valorFechado) || 0), 0)) };
}
export const clienteCot = c => c.perfil?.empresa || c.perfil?.nome || 'Sem nome';
