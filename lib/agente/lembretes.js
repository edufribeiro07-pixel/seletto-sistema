// Rotina periódica (vercel.json): cliente que sumiu recebe até 3 follow-ups (1, 3 e 7 dias depois da
// última mensagem da Selena). Se não responder depois do último, o SDR é concluído ou encerrado.
// Cada follow-up tem os botões "Quero continuar" e "Não tenho interesse"; qualquer resposta pausa a sequência.
import * as banco from './db.js';
import * as wa from './whatsapp.js';
import { fichaCompleta } from './ficha.js';
import { avisarEduardo } from './processar.js';

const HORA = 3600_000, DIA = 24 * HORA;

// Dias depois da última mensagem da Selena em que sai cada follow-up.
export const DIAS_FOLLOWUP = [1, 3, 7];

export const modelosFollowup = () => [
  process.env.WHATSAPP_MODELO_CASHBACK || 'selena_follow_1d',
  process.env.WHATSAPP_MODELO_FOLLOW_3D || 'selena_follow_3d',
  process.env.WHATSAPP_MODELO_FOLLOW_7D || 'selena_follow_7d',
];

const enviados = (c) => c.followups ?? (c.cashback_enviado_em ? 1 : 0);

// Decide o que fazer com uma conversa parada. Função pura, testada em tests/agente.test.js.
// Devolve 'followup', 'concluir', 'encerrar' ou null.
export function proximoPasso(c, agora = new Date()) {
  if (c.status !== 'coletando' || !c.ultima_msg_agente) return null;
  const agente = Date.parse(c.ultima_msg_agente), cliente = c.ultima_msg_cliente ? Date.parse(c.ultima_msg_cliente) : 0;
  if (cliente > agente) return null; // a vez é do agente, não do cliente
  const parado = agora.getTime() - agente;
  const f = c.ficha ?? {};
  if (fichaCompleta({ idades: [], ...f }) && (c.perguntados ?? []).includes('confirmacao_resumo') && parado > HORA) return 'concluir';
  const n = enviados(c);
  if (n < DIAS_FOLLOWUP.length) return parado > DIAS_FOLLOWUP[n] * DIA - HORA ? 'followup' : null;
  const ultimo = Date.parse(c.ultimo_followup_em || c.cashback_enviado_em || c.ultima_msg_agente);
  if (agora.getTime() - ultimo > DIA - HORA) return f.vidas || f.cnpj || f.idades?.length ? 'concluir' : 'encerrar';
  return null;
}

export async function rodarLembretes(db, agora = new Date()) {
  const { data, error } = await db.from('sdr_conversas').select('*').eq('status', 'coletando').not('ultima_msg_agente', 'is', null);
  if (error) throw new Error(error.message);
  const feitos = [];
  for (const c of data) {
    const passo = proximoPasso(c, agora);
    if (!passo) continue;
    if (passo === 'followup') {
      const n = enviados(c), modelo = modelosFollowup()[n];
      const imagem = n === 0 ? process.env.SDR_CASHBACK_IMAGEM || undefined : undefined;
      try {
        await wa.enviarModelo(c.telefone, modelo, [], { imagem });
        await banco.registrarMensagem(db, { conversa_id: c.id, direcao: 'agente', tipo: 'template', texto: `[follow-up ${n + 1}: ${modelo}]`, processada: true });
      } catch (e) {
        await banco.registrarMensagem(db, { conversa_id: c.id, direcao: 'sistema', texto: `Falha no follow-up ${n + 1}: ${e.message}`, processada: true });
      }
      const extra = n === 0 ? { cashback_enviado_em: agora.toISOString() } : {};
      await banco.atualizarConversa(db, c.id, { followups: n + 1, ultimo_followup_em: agora.toISOString(), ...extra });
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
