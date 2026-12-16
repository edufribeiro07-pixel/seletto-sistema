// Roda um caso de teste da Selena com o Claude de verdade, sem WhatsApp e sem banco.
// Só existe nas versões de prévia (Preview) da Vercel, que já são protegidas por login.
// Uso: /api/sdr/teste?caso=rapido
import { responder, novaConversa } from '@/lib/agente/agente';
import { resumoFicha } from '@/lib/agente/ficha';
import { CENARIOS } from '@/lib/agente/cenarios';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function GET(req) {
  if (process.env.VERCEL_ENV === 'production') return new Response('indisponível', { status: 404 });
  const caso = new URL(req.url).searchParams.get('caso');
  const cen = CENARIOS[caso];
  if (!cen) return Response.json({ casos: Object.keys(CENARIOS) });
  let conversa = novaConversa({ telefone: '5571900000000', perfil: cen.perfil, anuncio: 'Olá, temos planos empresariais Amil a partir de 2 vidas. Qual hospital você gostaria de ter na sua rede?' });
  const linhas = [`Caso: ${caso} · perfil "${cen.perfil}"`, ''];
  const inicio = Date.now();
  for (const fala of cen.falas) {
    linhas.push(`Cliente: ${fala}`);
    const t0 = Date.now();
    try {
      const r = await responder({
        conversa,
        conteudoCliente: [{ type: 'text', text: fala }],
        ganchos: { aoPassar: (c, i) => linhas.push(`  >> AVISO AO EDUARDO (${i.motivo}): ${i.nota}`) },
      });
      conversa = r.conversa;
      for (const m of r.mensagens) linhas.push(`Selena: ${m}`);
      linhas.push(`  (${((Date.now() - t0) / 1000).toFixed(1)}s · ${r.eventos.map((e) => e.tipo).join(', ') || 'sem ferramentas'})`);
    } catch (e) {
      linhas.push(`  ERRO: ${e.message}`);
      break;
    }
    linhas.push('');
  }
  linhas.push(`Status: ${conversa.status}`, resumoFicha(conversa.ficha, { perfil: conversa.perfil }), `Tempo total: ${((Date.now() - inicio) / 1000).toFixed(0)}s`, `Uso: ${JSON.stringify(conversa.uso ?? {})}`);
  return new Response(linhas.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
