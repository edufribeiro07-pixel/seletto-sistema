import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, conclusaoFinal, estudoDaCotacao, novoCenario, tabelaDe, viradaTxt, valorDaTabela, SERVICOS, USO_PADRAO, ESTUDO_VAZIO } from '../lib/estudo.js';
import { TABELAS_COPART } from '../lib/coparticipacao.js';

const prata = x => novoCenario({ operadora: 'Amil', nome: 'Amil Prata', ...x });
const est = (cenarios, x) => ({ ...ESTUDO_VAZIO, cenarios, ...x });
const TOTAL = 'Amil|1'; // coluna do Prata na coparticipação total

test('exemplo 1 do Edu: Amil Prata total x parcial', () => {
  const r = calcular(est([prata({ tipo: 't', mensalidade: 1120.68 }), prata({ tipo: 'p', mensalidade: 1494.20 })], { custos: { [TOTAL]: { exameEsp: 30 } } }));
  assert.equal(r.opcoes[0].anual, 13448.16);
  assert.equal(r.opcoes[0].copart, 3360);
  assert.equal(r.opcoes[0].total, 16808.16);
  assert.equal(r.opcoes[1].anual, 17930.40);
  assert.equal(r.opcoes[1].copart, 720);
  assert.equal(r.opcoes[1].total, 18650.40);
  assert.equal(r.diferenca, 1842.24);
  assert.equal(r.so, 'tipo');
  assert.match(viradaTxt(r.viradas[0]), /maior que 1,6 vez o/);
});

test('exemplo 2 do Edu: apartamento x enfermaria, sem terapias', () => {
  const r = calcular(est([prata({ acomodacao: 'Apartamento', mensalidade: 2515.93 }), prata({ mensalidade: 2266.68 })], { uso: { ...USO_PADRAO, terapia: 0 }, custos: { [TOTAL]: { exameEsp: 30 } } }));
  assert.equal(r.grupos.length, 1);
  assert.deepEqual(r.opcoes.map(o => o.copart), [2640, 2640]);
  assert.deepEqual(r.opcoes.map(o => o.total), [32831.16, 29840.16]);
  assert.equal(r.diferenca, 2991);
  assert.match(r.conclusao, /R\$ 2\.991,00 por ano/);
});

test('sem mexer em nada, vale o máximo da tabela da operadora', () => {
  const r = calcular(est([prata({ mensalidade: 100 })]));
  assert.equal(r.grupos[0].custos.exameEsp.valor, 110);
  assert.equal(r.grupos[0].custos.exameEsp.mudou, false);
  assert.equal(r.opcoes[0].copart, 3680);
});

test('sem coparticipação não soma uso', () => {
  const r = calcular(est([prata({ mensalidade: 100 }), prata({ tipo: 's', mensalidade: 500 })]));
  assert.equal(r.opcoes[1].copart, 0);
  assert.equal(r.opcoes[1].total, 6000);
});

test('plano sem tabela pede os valores em vez de contar como zero', () => {
  const c = novoCenario({ operadora: 'Proasa', nome: 'Proasa ADV 300', mensalidade: 300 });
  const r = calcular(est([c]));
  assert.equal(r.pendencias.length, 1);
  const custos = Object.fromEntries(SERVICOS.map(s => [s.id, 10]));
  const r2 = calcular(est([c], { custos: { [tabelaDe(c).chave]: custos } }));
  assert.equal(r2.pendencias.length, 0);
  assert.equal(r2.opcoes[0].copart, 620);
});

test('cada serviço acha a linha certa em todas as tabelas', () => {
  const linha = Object.fromEntries(TABELAS_COPART.map(t => [t.operadora, Object.fromEntries(SERVICOS.map(s => [s.id, t.itens.find(([n]) => s.acha.test(n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()))?.[0]]))]));
  for (const op of Object.keys(linha)) for (const id of ['consulta', 'exame', 'exameEsp', 'internacao', 'terapia', 'pronto']) assert.ok(linha[op][id], `${op}: ${id}`);
  assert.equal(linha.Hapvida.terapia, 'Demais terapias');
  assert.equal(linha.Hapvida.terapiaEsp, 'Terapias especiais');
  assert.equal(linha.Hapvida.consulta, 'Consulta eletiva');
  assert.equal(linha['Seguros Unimed'].consulta, 'Consulta em consultório');
  assert.equal(linha['Seguros Unimed'].pronto, 'Consulta em pronto-socorro');
  assert.equal(linha['Seguros Unimed'].internacao, 'Internações clínicas, cirúrgicas e obstétricas');
  assert.equal(linha['Bradesco Saúde'].internacao, 'Internação (valor fixo)');
});

test('lê os formatos de valor das tabelas', () => {
  assert.equal(valorDaTabela('30% (até R$ 1.045,79)'), 1045.79);
  assert.equal(valorDaTabela('Isento'), 0);
  assert.equal(valorDaTabela('50%'), null);
});

test('conclusão editada cai quando os números mudam', () => {
  const e = est([prata({ mensalidade: 100 }), prata({ tipo: 'p', mensalidade: 200 })]), r = calcular(e);
  const ed = { ...e, conclusao: { base: r.conclusao, texto: 'Meu texto' } };
  assert.equal(conclusaoFinal(ed, calcular(ed)), 'Meu texto');
  const mud = { ...ed, uso: { ...ed.uso, consulta: 1 } }, r2 = calcular(mud);
  assert.equal(conclusaoFinal(mud, r2), r2.conclusao);
});

test('estudo a partir da cotação começa pelo destaque', () => {
  const mods = [{ tipo: 'c', total: 10, faixas: [{ vidas: 2 }, {}] }, { tipo: 'p', total: 20, faixas: [] }];
  const e = estudoDaCotacao({ destaque: 'b', perfil: { nome: 'Ana' }, opcoes: [{ key: 'a', nome: 'A', operadora: 'Amil', mods }, { key: 'b', nome: 'Amil Prata', operadora: 'Amil', mods }] });
  assert.deepEqual(e.cenarios.map(c => c.id), ['b|t', 'b|p']);
  assert.equal(e.vidas, 3);
  assert.equal(e.cliente, 'Ana');
});
