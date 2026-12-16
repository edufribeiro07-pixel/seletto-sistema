// Horário comercial da Seletto: segunda a sexta, das 8h às 18h, horário da Bahia (UTC-3, sem horário de verão).
export const HORARIO = { inicio: 8, fim: 18, dias: [1, 2, 3, 4, 5] };

export function horaBahia(agora = new Date()) {
  const t = new Date(agora.getTime() - 3 * 3600 * 1000);
  return { dia: t.getUTCDay(), hora: t.getUTCHours(), minuto: t.getUTCMinutes(), data: t.toISOString().slice(0, 10) };
}

export function emHorarioComercial(agora = new Date()) {
  const { dia, hora } = horaBahia(agora);
  return HORARIO.dias.includes(dia) && hora >= HORARIO.inicio && hora < HORARIO.fim;
}

const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export function descricaoAgora(agora = new Date()) {
  const { dia, hora, minuto } = horaBahia(agora);
  const hh = `${String(hora).padStart(2, '0')}h${String(minuto).padStart(2, '0')}`;
  return `${DIAS[dia]}, ${hh} (horário da Bahia). ${emHorarioComercial(agora) ? 'Dentro' : 'Fora'} do horário comercial.`;
}
