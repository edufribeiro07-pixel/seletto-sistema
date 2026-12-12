import test from 'node:test';
import assert from 'node:assert/strict';
import { addMeses, gerarParcelas, regraDe, resumoContrato, reajusteDe, caixa, CONFIG_PADRAO } from '../lib/financeiro.js';
import { PLANILHA_CONTRATOS, PLANILHA_DESPESAS, PLANILHA_SALDO } from '../lib/financeiro-planilha.js';

test('datas: soma meses sem passar do fim do mês', () => {
  assert.equal(addMeses('2026-01-31', 1), '2026-02-28');
  assert.equal(addMeses('2026-11-10', 2), '2027-01-10');
});
test('regras padrão: Amil 100/100/40, Bradesco 3x100, Hapvida 2x100', () => {
  const ps = r => gerarParcelas(regraDe(CONFIG_PADRAO, 'pme', r), '2026-12-10').map(p => p.pct);
  assert.deepEqual(ps('Amil'), [1, 1, 0.4]);
  assert.deepEqual(ps('Bradesco Saúde'), [1, 1, 1]);
  assert.deepEqual(ps('Hapvida'), [1, 1]);
  assert.equal(regraDe(CONFIG_PADRAO, 'adesao', 'Qualicorp').parcelas.length, 3);
});
test('comissão: bruto, imposto de 6,5% e líquido', () => {
  const c = { fatura: 1000, imposto: 0.065, parcelas: gerarParcelas(regraDe(CONFIG_PADRAO, 'pme', 'Amil'), '2026-12-10') };
  c.parcelas[0].recebidoEm = '2026-12-15';
  const r = resumoContrato(c);
  assert.equal(r.parcelas[0].liquido, 935); assert.equal(r.recebido, 935); assert.equal(r.falta, 935 + 374);
});
test('planilha importada bate com o painel da planilha', () => {
  const cx = caixa(PLANILHA_CONTRATOS, PLANILHA_DESPESAS, { saldo: { valor: PLANILHA_SALDO } });
  assert.equal(cx.recebidas, 18746.95); assert.ok(Math.abs(cx.aReceber - 17343.80) < 0.02); assert.equal(cx.aPagar, 18425.61);
});
test('reajuste: avisa 30 dias antes do aniversário', () => {
  assert.equal(reajusteDe({ vigencia: '2026-01-05' }, '2026-12-12').alerta, true);
  assert.equal(reajusteDe({ vigencia: '2026-03-05' }, '2026-12-12').alerta, false);
  assert.equal(reajusteDe({ vigencia: '2026-01-05', reajustes: [{ ano: 1 }] }, '2026-12-12').alerta, false);
});
test('retiradas: saem do saldo projetado e do resultado do mês, sem virar despesa', async () => {
  const { resultadoMes } = await import('../lib/financeiro.js');
  const c = { fatura: 1000, imposto: 0, parcelas: [{ pct: 1, recebidoEm: '2026-12-05', recebido: 1000 }] };
  const ret = [{ tipo: 'retirada', socio: 'A', valor: 300, data: '2026-12-10' }];
  const r = resultadoMes([c], [{ valor: 200, pagoEm: '2026-12-02' }], ret, '2026-12');
  assert.deepEqual([r.recebido, r.despesas, r.lucro, r.retiradas, r.sobra], [1000, 200, 800, 300, 500]);
  const cx = caixa([c], [], { saldo: { valor: 5000, data: '2026-12-08' } }, ret);
  assert.equal(cx.projetado, 4700); assert.equal(cx.aPagar, 0);
});

import { aReceber, comissoesVencidas, limiteReceber, aniversariosPlanos, cotacoesNoPeriodo, resumoVendas } from '../lib/relatorios-dados.js';
test('central: a receber por período inclui atrasadas e corta no limite', () => {
  const c = { id: 'a', empresa: 'X', operadora: 'Amil', fatura: 1000, imposto: 0, vigencia: '2026-11-10', parcelas: gerarParcelas(regraDe(CONFIG_PADRAO, 'pme', 'Amil'), '2026-11-10') };
  assert.equal(limiteReceber('mes', '2026-12-12'), '2026-12-31');
  assert.equal(limiteReceber('prox', '2026-12-12'), '2027-01-31');
  assert.equal(aReceber([c], 'mes', '2026-12-12').length, 2); // nov (atrasada) + dez
  assert.equal(aReceber([c], 'tudo', '2026-12-12').length, 3);
  const v = comissoesVencidas([c], '2026-12-12'); assert.equal(v.length, 2); assert.equal(v[0].atraso, 32); assert.equal(v[1].atraso, 2);
  assert.equal(aReceber([{ ...c, cancelado: true }], 'tudo', '2026-12-12').length, 0);
});
test('central: aniversário dos planos por dias e por mês', () => {
  const cs = [{ id: 'a', empresa: 'A', vigencia: '2025-12-20' }, { id: 'b', empresa: 'B', vigencia: '2024-03-05', reajustes: [{ ano: 3, pct: 0.1 }] }, { id: 'c', empresa: 'C', vigencia: '2026-12-01' }];
  const d30 = aniversariosPlanos(cs, '30', '2026-12-12'); assert.deepEqual(d30.map(x => x.c.id), ['a']); assert.equal(d30[0].a.ano, 1);
  const mar = aniversariosPlanos(cs, 'm3', '2026-12-12'); assert.equal(mar[0].a.data, '2027-03-05'); assert.equal(mar[0].a.ano, 3); assert.ok(mar[0].a.feito);
  assert.equal(aniversariosPlanos(cs, 'm12', '2026-12-12').length, 1); // C ainda não fez 1 ano
});
test('central: vendas por período', () => {
  const cots = [{ criadaEm: '2026-12-02T10:00:00Z', status: 'fechada', valorFechado: 500 }, { criadaEm: '2026-11-20T10:00:00Z', status: 'perdida' }, { criadaEm: '2026-12-05T10:00:00Z', status: 'enviada' }];
  assert.equal(cotacoesNoPeriodo(cots, 'mes', '2026-12-12').length, 2);
  assert.equal(cotacoesNoPeriodo(cots, 'passado', '2026-12-12').length, 1);
  const r = resumoVendas(cotacoesNoPeriodo(cots, 'tudo', '2026-12-12')); assert.equal(r.fechadas, 1); assert.equal(r.valor, 500); assert.equal(r.abertas, 1);
});
