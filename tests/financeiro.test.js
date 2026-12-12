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
