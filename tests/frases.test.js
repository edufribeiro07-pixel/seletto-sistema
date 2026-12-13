import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frasesDoMomento, fraseDoMomento, MOTIVACIONAIS } from '../lib/frases.js';

test('fim do mês, sexta e retornos entram nas frases', () => {
  const { periodo, frases } = frasesDoMomento({ tela: 'comercial', data: new Date(2026, 11, 31, 9), abertas: 3, retornosHoje: 2 });
  assert.equal(periodo, 'manha');
  assert.ok(frases.some(f => f.startsWith('Último dia do mês')));
  assert.ok(frases.some(f => f.includes('2 retornos para hoje')));
  assert.ok(frases.some(f => f.includes('3 cotações em aberto')));
});

test('a frase fica a mesma no mesmo período do dia e existe para todos os horários', () => {
  const x = { tela: 'admin', data: new Date(2026, 11, 12, 21) };
  assert.equal(fraseDoMomento(x, 'a'), fraseDoMomento({ ...x, data: new Date(2026, 11, 12, 22) }, 'a'));
  for (let h = 0; h < 24; h++) assert.ok(fraseDoMomento({ tela: 'comercial', data: new Date(2026, 5, 10, h), hora: h }));
  assert.ok(Object.values(MOTIVACIONAIS).every(l => l.length >= 10));
});
