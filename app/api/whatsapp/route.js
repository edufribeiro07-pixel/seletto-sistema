// Webhook da API oficial do WhatsApp. Configure em developers.facebook.com:
// URL de retorno = https://<site>/api/whatsapp, campos "messages" e "smb_message_echoes".
import { after } from 'next/server';
import { assinaturaValida, lerWebhook } from '@/lib/agente/whatsapp';
import { bancoServidor } from '@/lib/agente/db';
import { registrarEvento, processarDepois } from '@/lib/agente/processar';

export const runtime = 'nodejs';
export const maxDuration = 120;

// Verificação do webhook pela Meta.
export function GET(req) {
  const p = new URL(req.url).searchParams;
  if (p.get('hub.mode') === 'subscribe' && p.get('hub.verify_token') === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(p.get('hub.challenge') ?? '', { status: 200 });
  }
  return new Response('proibido', { status: 403 });
}

export async function POST(req) {
  const bruto = await req.text();
  if (!assinaturaValida(bruto, req.headers.get('x-hub-signature-256'))) {
    console.warn('[sdr] webhook com assinatura inválida (confira WHATSAPP_APP_SECRET)');
    return new Response('assinatura inválida', { status: 401 });
  }
  let corpo;
  try { corpo = JSON.parse(bruto); } catch { return new Response('ok'); }
  if (process.env.SDR_LIGADO !== 'sim') return new Response('ok'); // chave geral: desligado = não responde ninguém

  const eventos = lerWebhook(corpo);
  console.log(`[sdr] webhook recebido: ${eventos.length} evento(s)`);
  const db = bancoServidor();
  const trabalhos = [];
  for (const ev of eventos) {
    try {
      const t = await registrarEvento(db, ev);
      if (t) trabalhos.push(t);
    } catch (e) {
      console.error('[sdr] erro ao registrar', e);
    }
  }
  // Responde 200 na hora para a Meta e processa depois, juntando mensagens em sequência.
  after(() => Promise.all(trabalhos.map((t) => processarDepois(db, t).catch((e) => console.error('[sdr] erro ao responder', e)))));
  return new Response('ok');
}
