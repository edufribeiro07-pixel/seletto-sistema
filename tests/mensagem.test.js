import test from 'node:test';
import assert from 'node:assert';
import { montaOpcoes, tipoCopart } from '../lib/opcoes.js';
import { gerarMensagem } from '../lib/mensagem.js';
import { CATALOGO_INICIAL } from '../lib/catalogo-inicial.js';

const fx = v => [{ faixa: '0 a 18', vidas: 1, valor: v }];
const koter = { planos: [
  { operadora: 'Amil', produto: 'Amil Prata', acomodacao: 'Enfermaria', copart: 'Copart. 30%', faixas: fx(314.86), total: 314.86 },
  { operadora: 'Amil', produto: 'Amil Prata', acomodacao: 'Enfermaria', copart: 'Copart. Parcial', faixas: fx(419.81), total: 419.81 },
  { operadora: 'Bradesco Saúde', produto: 'Efetivo Plus TNSM', acomodacao: 'Enfermaria', copart: 'Com Copart.', faixas: fx(339.61), total: 339.61 },
], rede: null };

test('modalidades do Koter', () => {
  assert.equal(tipoCopart('Copart. 30%'), 't');
  assert.equal(tipoCopart('Copart. Parcial'), 'p');
  assert.equal(tipoCopart('Sem Copart.'), 's');
  assert.equal(tipoCopart('Com Copart.'), 't');
});

test('junta modalidades e acha o produto no cadastro', () => {
  const os = montaOpcoes(koter, CATALOGO_INICIAL);
  assert.equal(os.length, 2);
  assert.equal(os[0].produtoId, 'amil-prata');
  assert.deepEqual(os[0].mods.map(m => m.tipo), ['t', 'p']);
  assert.equal(os[1].produtoId, 'brad-efetivo-plus');
});

test('mensagem com CNPJ novo, criança e São Rafael', () => {
  const os = montaOpcoes(koter, CATALOGO_INICIAL);
  const m = gerarMensagem({ opcoes: os, perfil: { nome: 'Daniel', trat: 'amigo', idades: '1', cnpjNovo: true }, destaque: os[1].key, hora: 9 });
  assert.match(m, /^Fala, Daniel! Muito bom dia/);
  assert.match(m, /não conseguimos liberar a comercialização de Bradesco Saúde/);
  assert.match(m, /Hospital São Rafael limitado à pediatria/);
  assert.match(m, /R\$ 314,86/);
  assert.match(m, /municípi?o específico/);
  assert.match(m, /Meu destaque para vocês/);
});

test('tabela de coparticipação da SulAmérica por linha de produto', async () => {
  const { copartDe } = await import('../lib/coparticipacao.js');
  assert.equal(copartDe({ operadora: 'SulAmérica', nome: 'SulAmérica Direto Nacional' }).col, 0);
  assert.equal(copartDe({ operadora: 'SulAmérica', nome: 'SulAmérica Especial 100' }).col, 3);
  assert.equal(copartDe({ operadora: 'SulAmérica', nome: 'SulAmérica Especial Mais' }).col, 4);
  assert.equal(copartDe({ operadora: 'Amil', nome: 'Amil Prata' }), null);
});

test('tabelas da Seguros Unimed', async () => {
  const { copartDe, carenciaDe } = await import('../lib/coparticipacao.js');
  assert.equal(copartDe({ operadora: 'Seguros Unimed', nome: 'Seguros Unimed Novo Essencial' }).col, 0);
  assert.equal(copartDe({ operadora: 'Seguros Unimed', nome: 'Seguros Unimed Superior Plus' }).col, 5);
  assert.equal(copartDe({ operadora: 'Bradesco Saúde', nome: 'Bradesco Saúde Efetivo Plus' }).tabela.operadora, 'Bradesco Saúde');
  assert.ok(carenciaDe('Seguros Unimed'));
  assert.equal(carenciaDe('Amil').operadora, 'Amil');
});

test('Hapvida: coluna pelo regime e pelo número de vidas', async () => {
  const { copartDe } = await import('../lib/coparticipacao.js');
  const o = { operadora: 'Hapvida', nome: 'Hapvida Nosso Plano' };
  assert.equal(copartDe(o, 'p', 4).col, 0);
  assert.equal(copartDe(o, 'p', 40).col, 1);
  assert.equal(copartDe(o, 't', 4).col, 2);
});

test('Bradesco: Efetivo Plus e Nacional na coluna certa', async () => {
  const { copartDe, carenciaDe } = await import('../lib/coparticipacao.js');
  assert.equal(copartDe({ operadora: 'Bradesco Saúde', nome: 'Bradesco Saúde Efetivo Plus' }).col, 1);
  assert.equal(copartDe({ operadora: 'Bradesco Saúde', nome: 'Bradesco Saúde Efetivo' }).col, 0);
  assert.equal(copartDe({ operadora: 'Bradesco Saúde', nome: 'Bradesco Saúde Nacional 2', produtoKoter: 'Nacional II TREN' }).col, 4);
  assert.ok(carenciaDe('Bradesco Saúde'));
});

test('Amil: coluna pela modalidade e pelo produto', async () => {
  const { copartDe } = await import('../lib/coparticipacao.js');
  const prata = { operadora: 'Amil', nome: 'Amil Prata' }, s750 = { operadora: 'Amil', nome: 'Amil S750 R1' };
  assert.equal(copartDe(prata, 't').col, 1);
  assert.equal(copartDe(prata, 'p').col, 6);
  assert.equal(copartDe(s750, 't').col, 2);
  assert.equal(copartDe(s750, 'p').col, 7);
  assert.equal(copartDe(prata, 's'), null);
});
