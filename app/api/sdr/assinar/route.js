// Liga a conta do WhatsApp (WABA) ao app da Meta, para a Meta mandar as mensagens ao webhook.
// Uso: GET /api/sdr/assinar?waba=<id da conta>  com o cabeçalho Authorization: Bearer <CRON_SECRET> (ou &chave=<CRON_SECRET>).
// Sem ?ligar=1 só mostra quais apps já estão ligados.
export const runtime = 'nodejs';

const versao = () => process.env.WHATSAPP_GRAPH_VERSAO || 'v24.0';

export async function GET(req) {
  const segredo = process.env.CRON_SECRET;
  const p = new URL(req.url).searchParams;
  const enviado = req.headers.get('authorization')?.replace(/^Bearer /, '') || p.get('chave');
  if (!segredo || enviado !== segredo) return new Response('proibido', { status: 403 });
  const waba = p.get('waba') || process.env.WHATSAPP_WABA_ID;
  if (!/^\d+$/.test(waba || '')) return Response.json({ erro: 'informe ?waba=<id numérico>' }, { status: 400 });
  const url = `https://graph.facebook.com/${versao()}/${waba}/subscribed_apps`;
  const headers = { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}` };
  const ligar = p.get('ligar') === '1' ? await fetch(url, { method: 'POST', headers }).then((r) => r.json()) : null;
  const atual = await fetch(url, { headers }).then((r) => r.json());
  return Response.json({ ligar, atual });
}
