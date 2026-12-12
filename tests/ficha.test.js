import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idade, idadesTexto, aniversariantes, mensagemAniversario } from '../lib/ficha.js';
import { comDataFechamento } from '../lib/dados.js';

test('idade completa conta só depois do aniversário', () => {
  assert.equal(idade('1980-12-13', '2026-12-12'), 45);
  assert.equal(idade('1980-12-12', '2026-12-12'), 46);
  assert.equal(idade('', '2026-12-12'), null);
  assert.equal(idadesTexto([{ nascimento: '1980-01-01' }, { nascimento: '' }, { nascimento: '2020-06-01' }], '2026-12-12'), '46, 6');
});

test('aniversariantes do mês: responsável e beneficiários, sem repetir e sem cancelados', () => {
  const cs = [
    { id: 'a', empresa: 'Família A', responsavel: 'Ana Souza', nascimento: '1985-12-20', telefone: '71999990000', beneficiarios: [{ nome: 'Ana Souza', nascimento: '1985-12-20', parentesco: 'Titular' }, { nome: 'Bia', nascimento: '2015-12-03', parentesco: 'Filho(a)' }, { nome: 'Caio', nascimento: '2012-05-03' }] },
    { id: 'b', empresa: 'Cancelada', cancelado: true, responsavel: 'Zé', nascimento: '1990-12-01' },
  ];
  const l = aniversariantes(cs, 12);
  assert.deepEqual(l.map(x => [x.nome, x.dia]), [['Bia', 3], ['Ana Souza', 20]]);
  assert.match(mensagemAniversario('Ana Souza'), /^Oi, Ana!/);
});

test('fechamento guarda a data e some se a venda reabrir', () => {
  const p = comDataFechamento({ status: 'negociacao', acomp: { ultimoContato: 'x' } }, { status: 'fechada' });
  assert.ok(p.acomp.fechadaEm); assert.equal(p.acomp.ultimoContato, 'x');
  const q = comDataFechamento({ status: 'fechada', acomp: p.acomp }, { status: 'negociacao' });
  assert.equal(q.acomp.fechadaEm, undefined);
  assert.deepEqual(comDataFechamento({ status: 'fechada' }, { observacao: 'a' }), { observacao: 'a' });
});
