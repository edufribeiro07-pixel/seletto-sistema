// Rodado de hora em hora pela Vercel (vercel.json). Manda o lembrete de cashback e conclui SDRs parados.
import { bancoServidor } from '@/lib/agente/db';
import { rodarLembretes } from '@/lib/agente/lembretes';

export const runtime = 'nodejs';

export async function GET(req) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return new Response('proibido', { status: 401 });
  if (process.env.SDR_LIGADO !== 'sim') return Response.json({ desligado: true });
  const feitos = await rodarLembretes(bancoServidor());
  return Response.json({ feitos });
}
