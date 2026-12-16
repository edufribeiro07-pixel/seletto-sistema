// Acesso ao Supabase pelo servidor (chave service_role). Nunca usar no navegador.
import { createClient } from '@supabase/supabase-js';

let cli = null;
export function bancoServidor() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error('Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
  return (cli ??= createClient(url, chave, { auth: { persistSession: false } }));
}

const ok = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

export async function obterOuCriarConversa(db, { telefone, perfil, anuncio }) {
  const atual = ok(await db.from('sdr_conversas').select('*').eq('telefone', telefone).maybeSingle());
  if (atual) {
    const mudar = {};
    if (perfil && perfil !== atual.perfil) mudar.perfil = perfil;
    if (anuncio && !atual.anuncio) mudar.anuncio = anuncio;
    if (Object.keys(mudar).length) return ok(await db.from('sdr_conversas').update(mudar).eq('id', atual.id).select().single());
    return atual;
  }
  return ok(await db.from('sdr_conversas').upsert({ telefone, perfil, anuncio }, { onConflict: 'telefone' }).select().single());
}

// Grava a mensagem uma vez só. Devolve false se o WhatsApp reenviou a mesma mensagem.
export async function registrarMensagem(db, linha) {
  const { error } = await db.from('sdr_mensagens').insert(linha);
  if (error?.code === '23505') return false;
  if (error) throw new Error(error.message);
  return true;
}

export const atualizarConversa = async (db, id, campos) =>
  ok(await db.from('sdr_conversas').update({ ...campos, updated_at: new Date().toISOString() }).eq('id', id).select().single());

export const pendentesDoCliente = async (db, conversaId) =>
  ok(await db.from('sdr_mensagens').select('*').eq('conversa_id', conversaId).eq('direcao', 'cliente').eq('processada', false).order('id'));

export const ultimaDoCliente = async (db, conversaId) =>
  ok(await db.from('sdr_mensagens').select('wa_id').eq('conversa_id', conversaId).eq('direcao', 'cliente').order('id', { ascending: false }).limit(1).maybeSingle());

export const marcarProcessadas = async (db, ids) => ids.length && ok(await db.from('sdr_mensagens').update({ processada: true }).in('id', ids));

// Trava a conversa por até 90 segundos enquanto o agente responde. Devolve a conversa travada ou null.
export async function travarConversa(db, id, agora = new Date()) {
  const ate = new Date(agora.getTime() + 90_000).toISOString();
  const { data, error } = await db
    .from('sdr_conversas')
    .update({ processando_ate: ate })
    .eq('id', id)
    .or(`processando_ate.is.null,processando_ate.lt.${agora.toISOString()}`)
    .select()
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
export const destravarConversa = (db, id) => db.from('sdr_conversas').update({ processando_ate: null }).eq('id', id);
