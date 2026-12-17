import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGO_INICIAL } from '../lib/catalogo-inicial.js';
import { achaProduto, montaOpcoes, redeUnica, tipoCopart } from '../lib/opcoes.js';
import { logoDe } from '../lib/operadoras.js';

const koter = {
  planos: [
    { produto: 'ADV 300', operadora: 'PROASA', acomodacao: 'Enfermaria', copart: 'Coparticipação Parcial', total: 300, faixas: [] },
    { produto: 'ADV 300', operadora: 'PROASA', acomodacao: 'Enfermaria', copart: 'Com Copart.', total: 250, faixas: [] },
    { produto: 'ADV 400', operadora: 'PROASA', acomodacao: 'Apartamento', copart: 'Coparticipação Parcial', total: 400, faixas: [] },
  ],
};

test('Proasa: acha ADV 300 e ADV 400 no cadastro, com logo', () => {
  assert.equal(achaProduto(CATALOGO_INICIAL, 'Proasa', 'ADV 300')?.id, 'proasa-adv300');
  assert.equal(achaProduto(CATALOGO_INICIAL, 'PROASA SAÚDE', 'Proasa ADV 400')?.id, 'proasa-adv400');
  assert.equal(logoDe('Proasa Saúde'), '/operadoras/proasa.png');
  assert.equal(tipoCopart('Coparticipação Parcial'), 'p');
});

test('Proasa: enfermaria e apartamento mostram uma rede só', () => {
  const os = montaOpcoes(koter, CATALOGO_INICIAL);
  assert.equal(os.length, 2);
  assert.deepEqual(os[0].mods.map(m => m.tipo), ['t', 'p']);
  const r = redeUnica(os);
  assert.equal(r.length, 1);
  assert.equal(r[0].nome, 'Proasa ADV 300 e ADV 400');
  assert.equal(r[0].acomodacao, '');
  assert.ok(r[0].rede.includes('Hospital Santa Izabel'));
});

test('produtos com rede diferente continuam separados', () => {
  const cat = CATALOGO_INICIAL.filter(p => p.operadora === 'Seguros Unimed');
  assert.equal(redeUnica(cat.map(p => ({ ...p }))).length, cat.length);
});
