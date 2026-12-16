// Chat de teste da Selena: o Edu conversa como se fosse cliente, sem WhatsApp e sem banco.
// A conversa fica no navegador e vem inteira a cada mensagem. Desligado em produção.
import { responder, novaConversa } from '@/lib/agente/agente';
import { resumoFicha } from '@/lib/agente/ficha';

export const runtime = 'nodejs';
export const maxDuration = 120;

const ANUNCIO = 'Olá, temos planos empresariais Amil a partir de 2 vidas. Qual hospital você gostaria de ter na sua rede?';

export async function POST(req) {
  if (process.env.VERCEL_ENV === 'production') return new Response('indisponível', { status: 404 });
  const { conversa: anterior, texto, perfil, anuncio } = await req.json();
  if (!texto || typeof texto !== 'string') return Response.json({ erro: 'Mensagem vazia.' }, { status: 400 });
  const conversa = anterior ?? novaConversa({ telefone: '5571900000000', perfil: perfil || null, anuncio: anuncio ? ANUNCIO : null });
  const avisos = [];
  try {
    const r = await responder({
      conversa,
      conteudoCliente: [{ type: 'text', text: texto }],
      ganchos: { aoPassar: (c, i) => avisos.push(`${i.motivo}: ${i.nota}`) },
    });
    return Response.json({
      conversa: r.conversa,
      mensagens: r.mensagens,
      avisos,
      ferramentas: r.eventos.map((e) => e.tipo),
      resumo: resumoFicha(r.conversa.ficha, { perfil: r.conversa.perfil }),
    });
  } catch (e) {
    return Response.json({ erro: e.message }, { status: 500 });
  }
}
