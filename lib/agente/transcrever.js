// Transcrição de áudio do WhatsApp (ElevenLabs Speech to Text). Sem chave configurada, o agente avisa que recebeu um áudio.
export async function transcreverAudio(dados, tipo = 'audio/ogg') {
  const chave = process.env.ELEVENLABS_API_KEY;
  if (!chave) return null;
  const form = new FormData();
  form.append('model_id', process.env.ELEVENLABS_STT_MODELO || 'scribe_v1');
  form.append('language_code', 'por');
  form.append('file', new Blob([dados], { type: tipo }), 'audio.ogg');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': chave }, body: form });
  if (!r.ok) return null;
  const j = await r.json();
  return j.text?.trim() || null;
}
