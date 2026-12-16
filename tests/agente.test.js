import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cnpjValido, consultarCnpj, mesesDesde } from '../lib/agente/cnpj.js';
import { nomeDoPerfil } from '../lib/agente/nome.js';
import { atualizarFicha, resumoFicha, fichaCompleta, FICHA_VAZIA } from '../lib/agente/ficha.js';
import { emHorarioComercial } from '../lib/agente/horario.js';
import { proximoPasso } from '../lib/agente/lembretes.js';
import { lerWebhook, assinaturaValida } from '../lib/agente/whatsapp.js';
import { responder, novaConversa, dividirMensagens } from '../lib/agente/agente.js';
import crypto from 'node:crypto';

test('CNPJ: confere o dígito', () => {
  assert.equal(cnpjValido('11.222.333/0001-81'), true);
  assert.equal(cnpjValido('11222333000182'), false);
  assert.equal(cnpjValido('00000000000000'), false);
  assert.equal(cnpjValido('1122233300018'), false);
});

test('CNPJ: meses de abertura e menos de 6 meses', async () => {
  assert.equal(mesesDesde('2026-12-01', new Date('2026-12-16T12:00:00Z')), 0);
  assert.equal(mesesDesde('2026-06-20', new Date('2026-12-16T12:00:00Z')), 5);
  const falso = async () => ({ ok: true, status: 200, json: async () => ({ razao_social: 'X', data_inicio_atividade: '2026-12-01', opcao_pelo_mei: true, descricao_situacao_cadastral: 'ATIVA' }) });
  const r = await consultarCnpj('11.222.333/0001-81', { fetchFn: falso, hoje: new Date('2026-12-16T12:00:00Z') });
  assert.equal(r.menos_de_6_meses, true);
  assert.equal(r.mei, true);
  const fora = await consultarCnpj('11222333000181', { fetchFn: async () => { throw new Error('rede'); } });
  assert.equal(fora.valido, true);
  assert.equal(fora.consulta, 'indisponivel');
});

test('Nome do perfil: só usa quando parece nome de pessoa', () => {
  assert.equal(nomeDoPerfil('Deus Vai Faser Tudo Novo'), null);
  assert.equal(nomeDoPerfil('Jesus é minha vida'), null);
  assert.equal(nomeDoPerfil('Nunca desista'), null);
  assert.equal(nomeDoPerfil('💘'), null);
  assert.equal(nomeDoPerfil('Loja da Ana'), null);
  assert.equal(nomeDoPerfil('ANTONIO EMANUEL'), 'Antonio');
  assert.equal(nomeDoPerfil('Dra. Elaine Santos'), 'Elaine');
  assert.equal(nomeDoPerfil('💘Arlene 💘'), 'Arlene');
  assert.equal(nomeDoPerfil('Daisy'), 'Daisy');
});

test('Ficha: correções substituem e vidas acompanham as idades', () => {
  let f = atualizarFicha(FICHA_VAZIA, { vidas: 2, idades: [38, 39] });
  f = atualizarFicha(f, { idades: [38, 39, 0], observacao: 'bebê nasceu' });
  assert.equal(f.vidas, 3);
  assert.deepEqual(f.idades, [38, 39, 0]);
  f = atualizarFicha(f, { hospitais: ['Santa Isabel', 'Jorge Valente'] });
  const r = resumoFicha(f, { perfil: 'Priscila' });
  assert.match(r, /Vidas: 3/);
  assert.match(r, /Idades: 38 anos, 39 anos, menos de 1 ano/);
  assert.match(r, /Santa Isabel, Jorge Valente/);
  assert.equal(fichaCompleta(f), false);
  assert.equal(fichaCompleta(atualizarFicha(f, { nao_quis_cnpj: true })), true);
});

test('Horário comercial da Bahia', () => {
  assert.equal(emHorarioComercial(new Date('2026-12-16T13:00:00Z')), true);   // quarta 10h
  assert.equal(emHorarioComercial(new Date('2026-12-16T05:00:00Z')), false);  // quarta 2h
  assert.equal(emHorarioComercial(new Date('2026-12-19T13:00:00Z')), false);  // sábado
});

test('Lembretes: 1 cashback depois de 24h, depois conclui', () => {
  const base = { status: 'coletando', ultima_msg_cliente: '2026-12-10T10:00:00Z', ultima_msg_agente: '2026-12-10T10:01:00Z', ficha: { vidas: 2, idades: [30] }, perguntados: [] };
  assert.equal(proximoPasso(base, new Date('2026-12-10T20:00:00Z')), null);
  // 1º follow-up com 1 dia, 2º com 3 dias, 3º com 7 dias da última mensagem da Selena
  assert.equal(proximoPasso(base, new Date('2026-12-11T11:00:00Z')), 'followup');
  const f1 = { ...base, followups: 1, ultimo_followup_em: '2026-12-11T11:00:00Z' };
  assert.equal(proximoPasso(f1, new Date('2026-12-12T12:00:00Z')), null);
  assert.equal(proximoPasso(f1, new Date('2026-12-13T10:00:00Z')), 'followup');
  const f2 = { ...base, followups: 2, ultimo_followup_em: '2026-12-13T10:00:00Z' };
  assert.equal(proximoPasso(f2, new Date('2026-12-15T10:00:00Z')), null);
  assert.equal(proximoPasso(f2, new Date('2026-12-17T10:00:00Z')), 'followup');
  const f3 = { ...base, followups: 3, ultimo_followup_em: '2026-12-17T10:00:00Z' };
  assert.equal(proximoPasso(f3, new Date('2026-12-17T20:00:00Z')), null);
  assert.equal(proximoPasso(f3, new Date('2026-12-18T10:00:00Z')), 'concluir');
  assert.equal(proximoPasso({ ...f3, ficha: {} }, new Date('2026-12-18T10:00:00Z')), 'encerrar');
  // conversas antigas, só com cashback_enviado_em, contam como 1 follow-up já enviado
  assert.equal(proximoPasso({ ...base, cashback_enviado_em: '2026-12-11T11:00:00Z' }, new Date('2026-12-13T10:00:00Z')), 'followup');
  const resumo = { ...base, ficha: { cnpj: '1', vidas: 1, idades: [30] }, perguntados: ['confirmacao_resumo'] };
  assert.equal(proximoPasso(resumo, new Date('2026-12-10T11:30:00Z')), 'concluir');
  assert.equal(proximoPasso({ ...base, ultima_msg_cliente: '2026-12-10T10:05:00Z' }, new Date('2026-12-12T00:00:00Z')), null);
});

test('Webhook: mensagem do cliente com anúncio e eco do Eduardo', () => {
  const eventos = lerWebhook({ entry: [{ changes: [
    { field: 'messages', value: { contacts: [{ wa_id: '5571999990000', profile: { name: 'Daisy' } }], messages: [{ id: 'm1', from: '5571999990000', timestamp: '1765900000', type: 'text', text: { body: 'Oi' }, referral: { headline: 'Amil a partir de 2 vidas' } }] } },
    { field: 'smb_message_echoes', value: { message_echoes: [{ id: 'e1', to: '5571999990000', timestamp: '1765900100', type: 'text', text: { body: 'Bom dia!' } }] } },
  ] }] });
  assert.equal(eventos.length, 2);
  assert.equal(eventos[0].perfil, 'Daisy');
  assert.equal(eventos[0].anuncio, 'Amil a partir de 2 vidas');
  assert.equal(eventos[1].tipo, 'eco');
  const corpo = '{"a":1}';
  const assinatura = 'sha256=' + crypto.createHmac('sha256', 'seg').update(corpo).digest('hex');
  assert.equal(assinaturaValida(corpo, assinatura, 'seg'), true);
  assert.equal(assinaturaValida(corpo, 'sha256=00', 'seg'), false);
});

test('Agente: grava a ficha pelas ferramentas e passa para o Eduardo', async () => {
  const respostas = [
    { stop_reason: 'tool_use', content: [
      { type: 'tool_use', id: 't1', name: 'salvar_ficha', input: { vidas: 3, idades: [51, 42, 7], perguntei: ['cnpj'] } },
    ] },
    { stop_reason: 'tool_use', content: [
      { type: 'tool_use', id: 't2', name: 'passar_para_eduardo', input: { motivo: 'cliente_pediu_pessoa', nota: 'Quer falar com alguém.' } },
    ] },
    { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Pronto!\n---\nO Eduardo te chama em até 4 horas.' }] },
  ];
  const pedidos = [];
  const client = { beta: { messages: { create: async (p) => { pedidos.push(structuredClone(p)); return respostas.shift(); } } } };
  let avisado = null;
  const { conversa, mensagens } = await responder({
    conversa: novaConversa({ telefone: '5571999990000', perfil: 'Deus acima de tudo' }),
    conteudoCliente: [{ type: 'text', text: '3 pessoas, 51, 42 e 7. Quero falar com uma pessoa' }],
    client,
    ganchos: { aoPassar: (c, info) => { avisado = info; } },
    agora: new Date('2026-12-16T13:00:00Z'),
  });
  assert.equal(conversa.ficha.vidas, 3);
  assert.deepEqual(conversa.perguntados, ['cnpj']);
  assert.equal(conversa.status, 'passado');
  assert.equal(avisado.motivo, 'cliente_pediu_pessoa');
  assert.deepEqual(mensagens, ['Pronto!', 'O Eduardo te chama em até 4 horas.']);
  // O contexto diz para não usar o nome do perfil e o histórico só cresce.
  const ctx = pedidos[0].messages.at(-1);
  assert.equal(ctx.role, 'system');
  assert.match(ctx.content, /Não parece nome de pessoa/);
  assert.equal(pedidos[2].messages.length, 6);
  assert.equal(pedidos[0].model, 'claude-opus-5-5');
});

test('Agente: divide em no máximo 3 mensagens', () => {
  assert.deepEqual(dividirMensagens('a\n---\nb\n---\nc\n---\nd'), ['a', 'b', 'c']);
});

test('depois de passar para o Eduardo a IA não responde mais', async () => {
  const { responder, novaConversa } = await import('../lib/agente/agente.js');
  for (const status of ['passado', 'encerrado', 'humano']) {
    const conversa = { ...novaConversa({ telefone: '1' }), status };
    const client = { beta: { messages: { create: () => { throw new Error('não devia chamar o Claude'); } } } };
    const r = await responder({ conversa, conteudoCliente: [{ type: 'text', text: 'oi' }], client });
    assert.deepEqual(r.mensagens, []);
  }
});

test('ficha de quem não tem CNPJ mostra formação e caminho', () => {
  let f = atualizarFicha(FICHA_VAZIA, { sem_cnpj: true, formacao: 'enfermeira', vidas: 2, idades: [34, 36] });
  assert.match(resumoFicha(f), /Formação\/profissão: enfermeira/);
  assert.match(resumoFicha(f), /coletivo por adesão/);
  f = atualizarFicha(FICHA_VAZIA, { sem_cnpj: true, sem_formacao: true });
  assert.match(resumoFicha(f), /individual \(Hapvida\)/);
  assert.doesNotMatch(resumoFicha(atualizarFicha(FICHA_VAZIA, { cnpj: '11222333000181' })), /Formação/);
});

test('não passa para o Eduardo se falta dado e não houve último pedido', async () => {
  const { faltando } = await import('../lib/agente/ficha.js');
  const f = atualizarFicha(FICHA_VAZIA, { sem_cnpj: true, formacao: 'estudante', vidas: 12 });
  assert.deepEqual(faltando(f, { nomeConhecido: true }), ['idades']);
  assert.deepEqual(faltando(atualizarFicha(FICHA_VAZIA, { cnpj: '11222333000181', vidas: 2, idades: [30, 31] }), { nomeConhecido: true }), []);
});

test('conta quantas vezes cada dado foi pedido', async () => {
  const { vezesPerguntado } = await import('../lib/agente/agente.js');
  assert.equal(vezesPerguntado(['vidas', 'idades', 'cnpj', 'idades'], 'idades'), 2);
  assert.equal(vezesPerguntado([], 'nome'), 0);
});

test('numeroParaEnvio coloca o 9 nos celulares do Brasil', async () => {
  const { numeroParaEnvio } = await import('../lib/agente/whatsapp.js');
  assert.equal(numeroParaEnvio('557182757876'), '5571982757876');
  assert.equal(numeroParaEnvio('5571982757876'), '5571982757876');
  assert.equal(numeroParaEnvio('557133334444'), '557133334444'); // fixo fica igual
  assert.equal(numeroParaEnvio('15556413203'), '15556413203');
});

test('somarUso acumula tokens e calcula o custo', async () => {
  const { somarUso } = await import('../lib/agente/agente.js');
  let u = somarUso({}, { input_tokens: 1000, cache_creation_input_tokens: 10000, cache_read_input_tokens: 0, output_tokens: 200 });
  u = somarUso(u, { input_tokens: 500, cache_creation_input_tokens: 0, cache_read_input_tokens: 10000, output_tokens: 100 });
  assert.equal(u.chamadas, 2);
  assert.equal(u.cache_lido, 10000);
  assert.equal(u.custo_usd, 0.064); // 1500*4 + 10000*5 + 10000*0.2 + 300*20 = 64000 / 1e6
});
