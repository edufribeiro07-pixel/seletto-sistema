// Regras e cálculos do financeiro (comissões, caixa e reajustes). Tudo editável pelo administrador.
export const MODALIDADES = [['pme', 'PME'], ['individual', 'Individual'], ['adesao', 'Adesão']];
export const modalidadeNome = m => (MODALIDADES.find(x => x[0] === m) || [, m])[1];
export const OPERADORAS_FIN = ['Amil', 'Bradesco Saúde', 'Hapvida', 'Proasa', 'Seguros Unimed', 'SulAmérica'];

// Parcelas padrão por modalidade e operadora. pct = % da base; sem pct = valor digitado à mão.
export const REGRAS_PADRAO = [
  { modalidade: 'pme', operadora: 'Amil', parcelas: [1, 1, 0.4] },
  { modalidade: 'pme', operadora: 'SulAmérica', parcelas: [1, 0.7, 0.7] },
  { modalidade: 'pme', operadora: 'Seguros Unimed', parcelas: [1, 0.7, 0.7] },
  { modalidade: 'pme', operadora: 'Bradesco Saúde', parcelas: [1, 1, 1] },
  { modalidade: 'pme', operadora: 'Hapvida', parcelas: [1, 1] },
  { modalidade: 'individual', operadora: 'Hapvida', parcelas: [1] },
  { modalidade: 'adesao', operadora: '*', parcelas: [{ rotulo: 'Adesão (cobrada do cliente)' }, { rotulo: 'Bonificação da administradora' }, { rotulo: 'Comissão', pct: 0.2 }] },
];
export const CONFIG_PADRAO = { imposto: 0.065, avisoReajusteDias: 30, saldo: { valor: 0, data: null }, regras: REGRAS_PADRAO };

// ---------- datas (ISO yyyy-mm-dd) ----------
export const hojeISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export function addMeses(iso, n) {
  if (!iso) return null;
  const [a, m, d] = iso.split('-').map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 + n, 1)), fim = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, fim)); return alvo.toISOString().slice(0, 10);
}
export const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const dataTxt = iso => iso ? iso.split('-').reverse().join('/') : '—';
export const pctTxt = p => p == null || p === '' ? '—' : (Math.round(p * 100000) / 1000).toLocaleString('pt-BR') + '%';

// ---------- parcelas ----------
export function regraDe(cfg, modalidade, operadora) {
  const rs = cfg?.regras || REGRAS_PADRAO;
  return rs.find(r => r.modalidade === modalidade && r.operadora === operadora) || rs.find(r => r.modalidade === modalidade && r.operadora === '*') || null;
}
export function gerarParcelas(regra, vigencia) {
  if (!regra) return [];
  return regra.parcelas.map((p, i) => {
    const o = typeof p === 'number' ? { pct: p } : p;
    return { n: i + 1, rotulo: o.rotulo || `${i + 1}ª parcela`, pct: o.pct ?? null, bruto: o.pct == null ? 0 : null, previsao: addMeses(vigencia, i), recebidoEm: null, recebido: null, imposto: null, obs: '' };
  });
}
export const r2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
export function calcParcela(c, p) {
  const bruto = p.bruto != null && p.bruto !== '' ? Number(p.bruto) : (Number(c.base ?? c.fatura) || 0) * (Number(p.pct) || 0);
  const imp = p.imposto != null && p.imposto !== '' ? Number(p.imposto) : Number(c.imposto ?? 0.065);
  const impR = bruto * imp, liquido = bruto - impR;
  const paga = !!p.recebidoEm;
  const recebido = paga ? Number(p.recebido ?? liquido) : 0;
  return { ...p, brutoCalc: r2(bruto), impPct: imp, impR: r2(impR), liquido: r2(liquido), paga, recebidoVal: r2(recebido), falta: paga ? 0 : r2(liquido) };
}
export function resumoContrato(c) {
  const ps = (c.parcelas || []).map(p => calcParcela(c, p));
  const soma = k => r2(ps.reduce((a, p) => a + p[k], 0));
  const recebido = soma('recebidoVal'), falta = c.cancelado ? 0 : soma('falta');
  const totalPct = ps.reduce((a, p) => a + (Number(p.pct) || 0), 0);
  const situacao = c.cancelado ? 'Cancelado' : !ps.length ? 'Sem parcelas' : falta === 0 ? 'Quitada' : 'A receber';
  const proxima = ps.filter(p => !p.paga).sort((a, b) => String(a.previsao).localeCompare(String(b.previsao)))[0] || null;
  return { parcelas: ps, bruto: soma('brutoCalc'), liquido: soma('liquido'), recebido, falta, totalPct, situacao, proxima };
}

// ---------- reajuste (aniversário do contrato) ----------
export function reajusteDe(c, hoje = hojeISO(), dias = 30) {
  if (!c.vigencia || c.cancelado) return null;
  let k = 1; while (diasEntre(hoje, addMeses(c.vigencia, 12 * k)) < -30) k++;
  const data = addMeses(c.vigencia, 12 * k), falta = diasEntre(hoje, data);
  const feito = (c.reajustes || []).find(r => Number(r.ano) === k);
  return { ano: k, data, falta, feito, alerta: !feito && falta <= dias };
}

// ---------- caixa ----------
// O saldo em conta é o valor conferido no banco mais tudo o que entrou e saiu depois da data da conferência:
// comissões marcadas como recebidas (entram), despesas pagas e retiradas dos sócios (saem).
// Desfazer um recebimento tira o valor do saldo de novo.
export function caixa(contratos, despesas, cfg, retiradas = []) {
  const rs = contratos.map(resumoContrato);
  const recebidas = r2(rs.reduce((a, r) => a + r.recebido, 0)), aReceber = r2(rs.reduce((a, r) => a + r.falta, 0));
  const aPagar = r2(despesas.filter(d => !d.pagoEm).reduce((a, d) => a + (Number(d.valor) || 0), 0));
  const saldoBase = Number(cfg?.saldo?.valor) || 0, dSaldo = cfg?.saldo?.data || '';
  const depois = d => !!d && (!dSaldo || String(d) > dSaldo);
  const entradas = r2(rs.flatMap(r => r.parcelas).filter(p => p.paga && depois(p.recebidoEm)).reduce((a, p) => a + p.recebidoVal, 0));
  const saidasDesp = r2(despesas.filter(d => depois(d.pagoEm)).reduce((a, d) => a + (Number(d.valor) || 0), 0));
  const retPend = r2(retiradas.filter(x => !dSaldo || String(x.data || '9999') > dSaldo).reduce((a, x) => a + (Number(x.valor) || 0), 0));
  const saldo = r2(saldoBase + entradas - saidasDesp - retPend);
  return { saldo, saldoBase, dataSaldo: dSaldo || null, entradas, saidasDesp, recebidas, aReceber, aPagar, retPend, projetado: r2(saldo + aReceber - aPagar) };
}

// ---------- resultado do mês e retiradas dos sócios ----------
export const FORMAS = ['Pix', 'Transferência', 'Dinheiro', 'Outro'];
export const mesNome = k => { const [a, m] = k.split('-'); return ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][m - 1] + ' de ' + a; };
export function resultadoMes(contratos, despesas, retiradas, mes) {
  const em = d => String(d || '').startsWith(mes);
  const recebido = r2(contratos.flatMap(c => resumoContrato(c).parcelas).filter(p => p.paga && em(p.recebidoEm)).reduce((a, p) => a + p.recebidoVal, 0));
  const desp = r2(despesas.filter(d => em(d.pagoEm)).reduce((a, d) => a + (Number(d.valor) || 0), 0));
  const ret = r2(retiradas.filter(x => em(x.data)).reduce((a, x) => a + (Number(x.valor) || 0), 0));
  return { mes, recebido, despesas: desp, lucro: r2(recebido - desp), retiradas: ret, sobra: r2(recebido - desp - ret) };
}
export function resultadoMeses(contratos, despesas, retiradas, n = 6, hoje = hojeISO()) {
  const out = []; for (let i = n - 1; i >= 0; i--) out.push(resultadoMes(contratos, despesas, retiradas, addMeses(hoje.slice(0, 7) + '-01', -i).slice(0, 7)));
  return out;
}

// ---------- relatório (CSV para Excel/Planilhas) ----------
const cel = v => { const s = v == null ? '' : typeof v === 'number' ? v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const csv = linhas => '﻿' + linhas.map(l => l.map(cel).join(';')).join('\r\n');
export function relatorioParcelas(contratos) {
  const l = [['Empresa', 'CNPJ', 'Operadora', 'Plano', 'Parcela', 'Comissão %', 'Base', 'Bruto', 'Imposto %', 'Imposto R$', 'Líquido previsto', 'Previsão', 'Recebido em', 'Líquido recebido', 'Falta receber', 'Status']];
  for (const c of contratos) for (const p of resumoContrato(c).parcelas)
    l.push([c.empresa, c.cnpj, c.operadora, c.plano, p.rotulo, p.pct == null ? 'manual' : pctTxt(p.pct), Number(c.base ?? c.fatura) || 0, p.brutoCalc, pctTxt(p.impPct), p.impR, p.liquido, dataTxt(p.previsao), dataTxt(p.recebidoEm), p.recebidoVal, p.falta, p.paga ? 'Paga' : c.cancelado ? 'Cancelada' : 'Pendente']);
  return l;
}
export function relatorioContratos(contratos) {
  const l = [['Empresa', 'CNPJ', 'Responsável', 'Telefone', 'Modalidade', 'Operadora', 'Plano', 'Vidas', 'Valor da fatura', 'Vigência (1º pagamento)', 'Imposto', 'Recebido líquido', 'Falta receber', 'Situação', 'Próximo aniversário']];
  for (const c of contratos) { const r = resumoContrato(c), a = reajusteDe(c); l.push([c.empresa, c.cnpj, c.responsavel, c.telefone, modalidadeNome(c.modalidade), c.operadora, c.plano, c.vidas, Number(c.fatura) || 0, dataTxt(c.vigencia), pctTxt(c.imposto), r.recebido, r.falta, r.situacao, a ? dataTxt(a.data) : '']); }
  return l;
}
export function baixarCsv(nome, linhas) {
  const b = new Blob([csv(linhas)], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a');
  a.href = u; a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 1000);
}
