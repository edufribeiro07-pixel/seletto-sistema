export const CONSULTOR = {
  nome: process.env.NEXT_PUBLIC_CONSULTOR_NOME || 'Eduardo Ribeiro',
  cargo: process.env.NEXT_PUBLIC_CONSULTOR_CARGO || 'Gerente Comercial',
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || '5571993764292',
};
export const whatsTxt = n => { const d = String(n).replace(/\D/g, '').replace(/^55/, ''); return `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`; };
export const linkWhats = (numero, texto) => `https://wa.me/${String(numero).replace(/\D/g, '')}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
// número do cliente: aceita (71) 99999-9999 e acrescenta o 55
export const whatsCliente = t => { const d = String(t || '').replace(/\D/g, ''); return !d ? '' : d.length <= 11 ? '55' + d : d; };
// contato de quem fez a cotação; sem WhatsApp cadastrado, usa o padrão da Seletto
export const consultorDe = p => p?.whatsapp ? { nome: p.nomeCompleto || CONSULTOR.nome, cargo: p.cargo || 'Consultor(a) Seletto', whatsapp: whatsCliente(p.whatsapp) } : CONSULTOR;
