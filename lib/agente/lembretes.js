// Rotina periódica (vercel.json): cliente que sumiu recebe 1 lembrete (cashback) e depois o SDR é concluído.
// Nunca manda mais de uma mensagem de lembrete por cliente.
import * as banco from './db.js';
import * as wa from './whatsapp.js';
import { fichaCompleta } from './ficha.js';
import { avisarEduardo } from './processar.js';

const HORA = 3600_000;

// Decide o que fazer com uma conversa parada. Função pura, testada em tests/agente.test.js.
export function proximoPasso(c, agora = new Date()) {
  if (c.status !== 'coletando' || !c.ultima_msg_agente) return null;
  const agente = Date.parse(c.ultima_msg_agente), cliente = c.ultima_msg_cliente ? Date.parse(c.ultima_msg_cliente) : 0;
  if (cliente > agente) return null; // a vez é do agente, não do cliente
  const parado = agora.getTime() - agente;
  const f = c.ficha ?? {};
  if (fichaCompleta({ idades: [], ...f }) && (c.perguntados ?? []).includes('confirmacao_resumo') && parado > HORA) return 'concluir';
  if (!c.cashback_enviado_em) return parado > 24 * HORA ? 'cashback' : null;
  if (agora.getTime() - Date.parse(c.cashback_enviado_em) > 24 * HORA) return f.vidas || f.cnpj || f.idades?.length ? 'concluir' : 'encerrar';
  return null;
}

export async function rodarLembretes(db, agora = new Date()) {
  const { data, error } = await db.from('sdr_conversas').select('*').eq('status', 'coletando').not('ultima_msg_agente', 'is', null);
  if (error) throw new Error(error.message);
  const feitos = [];
  for (const c of data) {
    const passo = proximoPasso(c, agora);
    if (!passo) continue;
    if (passo === 'cashback') {
      try {
        await wa.enviarModelo(c.telefone, process.env.WHATSAPP_MODELO_CASHBACK || 'cashback_20', [], { imagem: process.env.SDR_CASHBACK_IMAGEM || undefined });
        await banco.registrarMensagem(db, { conversa_id: c.id, direcao: 'agente', tipo: 'template', texto: '[modelo cashback 20%]', processada: true });
      } catch (e) {
        await banco.registrarMensagem(db, { conversa_id: c.id, direcao: 'sistema', texto: `Falha no lembrete: ${e.message}`, processada: true });
      }
      await banco.atualizarConversa(db, c.id, { cashback_enviado_em: agora.toISOString() });
    } else if (passo === 'concluir') {
      await avisarEduardo(db, c, { motivo: 'sem_resposta', nota: 'O cliente parou de responder. SDR concluído com os dados que ele passou.' });
      await banco.atualizarConversa(db, c.id, { status: 'passado', passado_em: agora.toISOString(), passado_motivo: 'sem_resposta' });
    } else {
      await banco.atualizarConversa(db, c.id, { status: 'encerrado', encerrado_motivo: 'sem_resposta' });
    }
    feitos.push({ telefone: c.telefone.slice(-4), passo });
  }
  return feitos;
}
