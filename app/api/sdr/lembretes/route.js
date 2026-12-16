// Rodado pela Vercel (vercel.json): 1 vez por dia, às 9h da Bahia, no plano gratuito. No plano Pro, trocar para "0 * * * *" (de hora em hora). Manda o lembrete de cashback e conclui SDRs parados.
import { bancoServidor } from '@/lib/agente/db';
import { rodarLembretes } from '@/lib/agente/lembretes';

export const runtime = 'nodejs';

export async function GET(req) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return new Response('proibido', { status: 401 });
  if (process.env.SDR_LIGADO !== 'sim') return Response.json({ desligado: true });
  const feitos = await rodarLembretes(bancoServidor());
  return Response.json({ feitos });
}
