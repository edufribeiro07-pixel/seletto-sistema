// Liga tudo: webhook do WhatsApp -> banco -> agente -> resposta no WhatsApp -> aviso ao Eduardo.
import * as banco from './db.js';
import * as wa from './whatsapp.js';
import { responder, ATENDIMENTO_FECHADO } from './agente.js';
import { transcreverAudio } from './transcrever.js';
import { resumoFicha } from './ficha.js';

const ESPERA_MS = Number(process.env.SDR_ESPERA_MS ?? 7000); // junta mensagens mandadas em sequência
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// 1) Chegou evento do webhook: grava e devolve o que precisa ser processado depois.
export async function registrarEvento(db, ev) {
  const conversa = await banco.obterOuCriarConversa(db, { telefone: ev.telefone, perfil: ev.perfil, anuncio: ev.anuncio });
  if (ev.tipo === 'eco') {
    // O Eduardo respondeu pelo app: a partir daqui a conversa é dele.
    await banco.registrarMensagem(db, { conversa_id: conversa.id, wa_id: ev.id, direcao: 'eduardo', tipo: ev.mensagem.type, texto: wa.textoDaMensagem(ev.mensagem), processada: true });
    if (conversa.status !== 'humano') await banco.atualizarConversa(db, conversa.id, { status: 'humano' });
    return null;
  }
  const m = ev.mensagem;
  const novo = await banco.registrarMensagem(db, {
    conversa_id: conversa.id,
    wa_id: ev.id,
    direcao: 'cliente',
    tipo: m.type,
    texto: wa.textoDaMensagem(m),
    midia: m[m.type]?.id ? { id: m[m.type].id, mime: m[m.type].mime_type, nome: m[m.type].filename } : null,
  });
  if (!novo) return null;
  await banco.atualizarConversa(db, conversa.id, { ultima_msg_cliente: ev.quando });
  if (ATENDIMENTO_FECHADO.includes(conversa.status)) return null;
  wa.marcarLidaDigitando(ev.id);
  return { conversaId: conversa.id, waId: ev.id };
}

// 2) Depois de alguns segundos, se não chegou mensagem mais nova, o agente responde tudo de uma vez.
export async function processarDepois(db, { conversaId, waId }) {
  await dormir(ESPERA_MS);
  const ultima = await banco.ultimaDoCliente(db, conversaId);
  if (ultima?.wa_id !== waId) return; // uma mensagem mais nova vai cuidar disso
  for (let tentativa = 0; tentativa < 10; tentativa++) {
    const travada = await banco.travarConversa(db, conversaId);
    if (travada) {
      try {
        await responderConversa(db, travada);
      } finally {
        await banco.destravarConversa(db, conversaId);
      }
      return;
    }
    await dormir(4000);
  }
}

async function conteudoDasMensagens(pendentes) {
  const blocos = [];
  for (const p of pendentes) {
    if (p.tipo === 'text' || p.tipo === 'button' || p.tipo === 'interactive') {
      if (p.texto) blocos.push({ type: 'text', text: p.texto });
      continue;
    }
    try {
      if (p.tipo === 'audio' && p.midia?.id) {
        const { dados, tipo } = await wa.baixarMidia(p.midia.id);
        const t = await transcreverAudio(dados, tipo);
        blocos.push({ type: 'text', text: t ? `[áudio do cliente, transcrito] ${t}` : '[o cliente mandou um áudio que não foi possível ouvir; peça para escrever, com gentileza]' });
      } else if (p.tipo === 'image' && p.midia?.id) {
        const { dados, tipo } = await wa.baixarMidia(p.midia.id);
        blocos.push({ type: 'image', source: { type: 'base64', media_type: tipo.split(';')[0], data: dados.toString('base64') } });
        if (p.texto) blocos.push({ type: 'text', text: p.texto });
      } else if (p.tipo === 'document' && p.midia?.id && /pdf/.test(p.midia.mime ?? '')) {
        const { dados } = await wa.baixarMidia(p.midia.id);
        blocos.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: dados.toString('base64') } });
        blocos.push({ type: 'text', text: `[o cliente mandou o PDF ${p.midia.nome ?? ''}]${p.texto ? ` ${p.texto}` : ''}` });
      } else {
        blocos.push({ type: 'text', text: `[o cliente mandou ${p.tipo === 'sticker' ? 'uma figurinha' : `uma mensagem do tipo ${p.tipo}`}]` });
      }
    } catch {
      blocos.push({ type: 'text', text: `[o cliente mandou um ${p.tipo} que não foi possível abrir]` });
    }
  }
  return blocos.length ? blocos : [{ type: 'text', text: '[mensagem vazia]' }];
}

export async function responderConversa(db, conversa) {
  if (ATENDIMENTO_FECHADO.includes(conversa.status)) return;
  const pendentes = await banco.pendentesDoCliente(db, conversa.id);
  if (!pendentes.length) return;
  const conteudo = await conteudoDasMensagens(pendentes);

  const { conversa: nova, mensagens } = await responder({
    conversa,
    conteudoCliente: conteudo,
    ganchos: { aoPassar: (c, info) => avisarEduardo(db, c, info) },
  });

  for (const [i, texto] of mensagens.entries()) {
    if (i) await dormir(1200);
    const r = await wa.enviarTexto(conversa.telefone, texto);
    await banco.registrarMensagem(db, { conversa_id: conversa.id, wa_id: r?.messages?.[0]?.id ?? null, direcao: 'agente', texto, processada: true });
  }
  await banco.marcarProcessadas(db, pendentes.map((p) => p.id));
  await banco.atualizarConversa(db, conversa.id, {
    status: nova.status,
    ficha: nova.ficha,
    perguntados: nova.perguntados,
    historico: nova.historico,
    uso: nova.uso ?? conversa.uso ?? {},
    ultima_msg_agente: new Date().toISOString(),
    passado_motivo: nova.passado_motivo ?? conversa.passado_motivo,
    passado_nota: nova.passado_nota ?? conversa.passado_nota,
    encerrado_motivo: nova.encerrado_motivo ?? conversa.encerrado_motivo,
    ...(nova.status === 'passado' && conversa.status !== 'passado' ? { passado_em: new Date().toISOString() } : {}),
  });
}

// Aviso no WhatsApp pessoal do Eduardo (modelo aprovado "lead_novo", 1 variável com o resumo em uma linha).
export async function avisarEduardo(db, c, { motivo, nota }) {
  const para = process.env.EDUARDO_WHATSAPP;
  const resumo = resumoFicha(c.ficha, { telefone: c.telefone, perfil: c.perfil });
  const linha = `${resumo}${nota ? `\nNota: ${nota}` : ''}${motivo && motivo !== 'ficha_confirmada' ? `\nMotivo: ${motivo.replaceAll('_', ' ')}` : ''}`;
  await banco.registrarMensagem(db, { conversa_id: c.id, direcao: 'sistema', texto: `Aviso ao Eduardo:\n${linha}`, processada: true });
  if (!para) return;
  try {
    await wa.enviarModelo(para, process.env.WHATSAPP_MODELO_LEAD || 'lead_novo', [linha, `wa.me/${c.telefone}`]);
  } catch (e) {
    await banco.registrarMensagem(db, { conversa_id: c.id, direcao: 'sistema', texto: `Falha ao avisar o Eduardo: ${e.message}`, processada: true });
  }
}
