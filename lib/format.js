export const brl = v => v == null || isNaN(v) ? '—' : 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const brlSemRS = v => brl(v).replace('R$ ', '');
export const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
export const hoje = () => new Date().toLocaleDateString('pt-BR');
export const dataBR = iso => iso ? new Date(iso).toLocaleDateString('pt-BR') : '';
// "0 a 18" -> idades representativas não existem no Koter; guardamos a faixa e a quantidade de vidas
export const faixaTxt = f => f.replace(/^(\d+) a (\d+)$/, '$1 a $2 anos').replace(/^59\+$/, '59 anos ou mais');
export const titulo = s => String(s || '').toLowerCase().replace(/(^|[\s(\-/])([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(De|Da|Do|Das|Dos|E)\b/g, w => w.toLowerCase());
