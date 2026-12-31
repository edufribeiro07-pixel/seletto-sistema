import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { faladosEm, porMotivo, atividade, doArquivo, lerArquivo, filaDoDia, registrar, mudarEtapa, mensagemPara, tentativas, numeros, filtrar, telTxt, isoLocal, maisDias } from '../lib/sdr.js';
import { RESPOSTAS } from '../lib/sdr-respostas.js';
import { PROMPT_SELENA } from '../lib/agente/prompt.js';

const D = new Date(2026, 11, 30, 10);
const base = (o = {}) => ({ ...doArquivo({ telefone: '5571900000001', etapa: 'Cotação enviada, sem retorno', temperatura: 'Quente', nota: 80, recebeu_cotacao: 'Sim', menor_valor_cotado: 500, mensagem_sugerida: 'Oi!', objecoes: ['Carência'], ficha: { nome: 'Cliente Teste', vidas: 2, idades: [30, 31], cnpj: '11222333000181', hospitais: ['Aliança'] } }), id: 'a', ...o });

test('lê o arquivo, ignora telefone ruim e repetido', () => {
  const l = lerArquivo(JSON.stringify([{ telefone: '5571900000001', etapa: 'Em negociação', temperatura: '-' }, { telefone: '5571900000001' }, { telefone: '12' }]));
  assert.equal(l.length, 1); assert.equal(l[0].etapa, 'negociacao'); assert.equal(l[0].temperatura, 'Frio');
  assert.throws(() => lerArquivo('oi'), /não é a lista/); assert.throws(() => lerArquivo('[]'), /nenhum contato/);
});

test('fila: retorno marcado primeiro, depois a maior nota; encerrado e futuro ficam fora', () => {
  const l = [base({ id: '1', nota: 50 }), base({ id: '2', nota: 90 }), base({ id: '3', nota: 10, proximoContato: '2026-12-29' }), base({ id: '4', proximoContato: '2027-01-05' }), base({ id: '5', etapa: 'perdido' }), base({ id: '6', temperatura: 'Frio' })];
  const { marcados, novos } = filaDoDia(l, D);
  assert.deepEqual(marcados.map(c => c.id), ['3']); assert.deepEqual(novos.map(c => c.id), ['2', '1']);
});

test('a fila respeita a meta do dia e quem já foi chamado conta', () => {
  const l = Array.from({ length: 30 }, (_, i) => base({ id: String(i), nota: i })), f = filaDoDia(l, D, 20);
  assert.equal(f.novos.length, 20); assert.equal(f.espera, 10);
  l[29] = registrar(l[29], 'sem_retorno', { agora: D });
  assert.equal(faladosEm(l, D), 1); assert.equal(filaDoDia(l, D, 20).novos.length, 19);
  assert.equal(faladosEm([registrar(base(), 'nota', { nota: 'x', agora: D })], D), 0);
});

test('sem interesse guarda o motivo e a atividade conta os registros', () => {
  const l = [registrar(base(), 'perdido', { motivo: 'Preço', agora: D }), registrar(base({ id: 'b' }), 'sem_retorno', { agora: D })];
  assert.deepEqual(porMotivo(l), [['Preço', 1]]); assert.deepEqual(atividade(l, 7, D), { feitos: 2, respondeu: 1, cotacao: 0, fechado: 0 });
});

test('sem resposta segue a cadência e depois descansa; quem responde zera a contagem', () => {
  let c = base(); const datas = [];
  for (let i = 0; i < 4; i++) { c = registrar(c, 'sem_retorno', { agora: D }); datas.push(c.proximoContato); }
  assert.deepEqual(datas, [2, 4, 7, 30].map(n => maisDias(n, D))); assert.equal(c.etapa, 'depois');
  c = registrar(c, 'respondeu', { agora: D }); assert.equal(tentativas(c), 0); assert.equal(c.etapa, 'negociacao');
});

test('registrar respeita a data escolhida, guarda a anotação e não muda o original', () => {
  const c = base(), n = registrar(c, 'depois', { data: '2027-02-01', nota: ' volta em fevereiro ', quem: 'Edu', agora: D });
  assert.equal(n.proximoContato, '2027-02-01'); assert.equal(n.historico[0].nota, 'volta em fevereiro'); assert.equal(c.historico.length, 0);
  assert.equal(registrar(c, 'perdido').proximoContato, null); assert.equal(mudarEtapa(c, 'fechado').historico.length, 1);
  assert.equal(registrar(base({ etapa: 'pronto', dados: {} }), 'cotacao', { agora: D }).dados.recebeu_cotacao, 'Sim');
});

test('mensagem: usa a sugerida na primeira vez, muda depois e não chama quem não quer', () => {
  const c = base(); assert.equal(mensagemPara(c), 'Oi!');
  assert.notEqual(mensagemPara(registrar(c, 'sem_retorno')), 'Oi!');
  assert.equal(mensagemPara(registrar(c, 'perdido')), '');
});

test('números e filtros', () => {
  const l = [base(), base({ id: 'b', telefone: '5571988887777', etapa: 'sem_resposta', dados: {} })];
  assert.deepEqual(numeros(l).funil.map(x => x[1]), [2, 1, 1, 0, 0]); assert.equal(numeros(l).vaza.n, 1);
  assert.equal(filtrar(l, { busca: '8888-7777' }).length, 1); assert.equal(filtrar(l, { busca: 'alianca' }).length, 2); assert.equal(filtrar(l, { obj: 'Carência' }).length, 1); assert.equal(filtrar(l, { cot: 'nao' }).length, 1);
  assert.equal(telTxt('5571988887777'), '(71) 98888-7777'); assert.equal(isoLocal(D), '2026-12-30');
});

test('nada do SDR manda mensagem sozinho, e a rotina automática não lê os contatos', () => {
  for (const f of ['lib/sdr.js', 'components/Sdr.jsx', 'app/(sistema)/sdr/page.jsx', 'app/(sistema)/sdr/[id]/page.jsx']) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /agente\/|api\/whatsapp|enviarTexto|enviarModelo/);
  for (const f of ['lembretes', 'db', 'processar']) assert.doesNotMatch(fs.readFileSync(`lib/agente/${f}.js`, 'utf8'), /sdr_contatos/);
});

test('respostas prontas seguem as regras da Seletto', () => {
  const t = JSON.stringify(RESPOSTAS); assert.doesNotMatch(t, /R\$|cashback|só hoje/i); assert.match(t, /menos na Seguros Unimed, que não aceita MEI/);
});

test('Selena conhece as regras confirmadas', () => {
  assert.match(PROMPT_SELENA, /Seguros Unimed é a ÚNICA que não aceita MEI/); assert.match(PROMPT_SELENA, /Bradesco Saúde e SulAmérica só a partir de 3 vidas/); assert.match(PROMPT_SELENA, /Amil aproveita a carência de quem vem da Select/);
  assert.match(PROMPT_SELENA, /NUNCA diga que os planos têm ou não têm aquele hospital/); assert.match(PROMPT_SELENA, /Não cite número de dias/);
  assert.match(PROMPT_SELENA, /NÃO cancelar antes/); assert.match(PROMPT_SELENA, /Nunca fala preço/);
});
