// Envio e leitura pela API oficial do WhatsApp (Cloud API da Meta), sem intermediário.
import crypto from 'node:crypto';

const versao = () => process.env.WHATSAPP_GRAPH_VERSAO || 'v24.0';
const base = () => `https://graph.facebook.com/${versao()}`;
const token = () => process.env.WHATSAPP_TOKEN;
const numeroId = () => process.env.WHATSAPP_NUMERO_ID;

async function graph(caminho, corpo) {
  const r = await fetch(`${base()}/${caminho}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`WhatsApp ${r.status}: ${JSON.stringify(j.error ?? j)}`);
  return j;
}

// O WhatsApp entrega celulares do Brasil sem o 9 na frente (5571 8xxx-xxxx).
// Para enviar, usamos o número com o 9 (5571 9 8xxx-xxxx), que funciona sempre,
// inclusive na lista de números liberados do número de teste da Meta.
export function numeroParaEnvio(numero) {
  const n = String(numero ?? '').replace(/\D/g, '');
  if (/^55\d{2}[6-9]\d{7}$/.test(n)) return `${n.slice(0, 4)}9${n.slice(4)}`;
  return n;
}

export const enviarTexto = (para, texto) =>
  graph(`${numeroId()}/messages`, { messaging_product: 'whatsapp', to: numeroParaEnvio(para), type: 'text', text: { body: texto, preview_url: false } });

// Modelo aprovado pela Meta (fora da janela de 24 horas). parametros = textos das variáveis {{1}}, {{2}}...
export const enviarModelo = (para, nome, parametros = [], { idioma = 'pt_BR', imagem } = {}) => {
  const components = [];
  if (imagem) components.push({ type: 'header', parameters: [{ type: 'image', image: { link: imagem } }] });
  if (parametros.length) components.push({ type: 'body', parameters: parametros.map((t) => ({ type: 'text', text: String(t).replace(/\s*\n\s*/g, ' · ').slice(0, 900) })) });
  return graph(`${numeroId()}/messages`, { messaging_product: 'whatsapp', to: numeroParaEnvio(para), type: 'template', template: { name: nome, language: { code: idioma }, components } });
};

// Marca como lida e mostra "digitando..." enquanto o agente pensa.
export const marcarLidaDigitando = (mensagemId) =>
  graph(`${numeroId()}/messages`, { messaging_product: 'whatsapp', status: 'read', message_id: mensagemId, typing_indicator: { type: 'text' } }).catch(() => null);

export async function baixarMidia(midiaId) {
  const h = { Authorization: `Bearer ${token()}` };
  const meta = await fetch(`${base()}/${midiaId}`, { headers: h }).then((r) => r.json());
  if (!meta.url) throw new Error('mídia sem url');
  const r = await fetch(meta.url, { headers: h });
  if (!r.ok) throw new Error(`download da mídia falhou: ${r.status}`);
  return { dados: Buffer.from(await r.arrayBuffer()), tipo: meta.mime_type || r.headers.get('content-type') || 'application/octet-stream' };
}

export function assinaturaValida(corpoBruto, assinatura, segredo = process.env.WHATSAPP_APP_SECRET) {
  if (!segredo || !assinatura?.startsWith('sha256=')) return false;
  const esperado = 'sha256=' + crypto.createHmac('sha256', segredo).update(corpoBruto).digest('hex');
  const a = Buffer.from(esperado), b = Buffer.from(assinatura);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Transforma o corpo do webhook em eventos simples.
// - cliente: mensagem que chegou do cliente
// - eco: mensagem que o Eduardo mandou pelo app WhatsApp Business (coexistência)
export function lerWebhook(corpo) {
  const eventos = [];
  for (const entrada of corpo?.entry ?? []) {
    for (const mudanca of entrada.changes ?? []) {
      const v = mudanca.value ?? {};
      if (mudanca.field === 'messages') {
        const perfis = Object.fromEntries((v.contacts ?? []).map((c) => [c.wa_id, c.profile?.name ?? null]));
        for (const m of v.messages ?? []) {
          eventos.push({
            tipo: 'cliente',
            id: m.id,
            telefone: m.from,
            perfil: perfis[m.from] ?? null,
            quando: new Date(Number(m.timestamp) * 1000).toISOString(),
            mensagem: m,
            anuncio: m.referral ? [m.referral.headline, m.referral.body].filter(Boolean).join(' — ') || m.referral.source_url || 'anúncio' : null,
          });
        }
      } else if (mudanca.field === 'smb_message_echoes') {
        for (const m of v.message_echoes ?? []) {
          eventos.push({ tipo: 'eco', id: m.id, telefone: m.to, quando: new Date(Number(m.timestamp) * 1000).toISOString(), mensagem: m });
        }
      }
    }
  }
  return eventos;
}

export function textoDaMensagem(m) {
  switch (m.type) {
    case 'text': return m.text?.body ?? '';
    case 'button': return m.button?.text ?? '';
    case 'interactive': return m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? '';
    case 'image': case 'video': case 'document': return m[m.type]?.caption ?? '';
    default: return '';
  }
}
