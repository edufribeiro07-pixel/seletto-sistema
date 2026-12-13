// Ficha do cliente: beneficiários, origem, etapas da implantação e aniversariantes.
import { hojeISO } from './financeiro.js';

export const ORIGENS = ['Indicação', 'Instagram', 'Google', 'Anúncio pago', 'WhatsApp', 'Cliente antigo', 'Outro'];
export const PARENTESCOS = ['Titular', 'Cônjuge', 'Filho(a)', 'Pai/Mãe', 'Sócio(a)', 'Funcionário(a)', 'Outro'];
export const ACOMODACOES = ['Enfermaria', 'Apartamento'];
export const COPARTS = ['Sem coparticipação', 'Coparticipação parcial', 'Coparticipação total'];
// passos do fechamento até o cliente estar com a carteirinha
export const ETAPAS = [['docs', 'Documentos recebidos'], ['proposta', 'Proposta assinada'], ['boleto', '1º boleto pago'], ['carteirinhas', 'Carteirinhas entregues'], ['boasVindas', 'Boas-vindas enviada']];

export const BENEF_VAZIO = () => ({ nome: '', parentesco: 'Titular', nascimento: '', cpf: '', carteirinha: '' });

// idade completa em anos numa data (yyyy-mm-dd)
export function idade(nasc, em = hojeISO()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nasc || '')) return null;
  const [a, m, d] = nasc.split('-').map(Number), [A, M, D] = em.split('-').map(Number);
  return A - a - (M < m || (M === m && D < d) ? 1 : 0);
}

// "46, 49, 12" para a cotação
export const idadesTexto = (benef = [], em) => benef.map(b => idade(b.nascimento, em)).filter(x => x != null).join(', ');

// pessoas com data de nascimento (responsável e beneficiários) dos clientes ativos, com aniversário no mês (1 a 12)
export function aniversariantes(contratos, mes = Number(hojeISO().slice(5, 7))) {
  const l = [];
  for (const c of contratos) {
    if (c.cancelado) continue;
    const pessoas = [...(c.nascimento ? [{ nome: c.responsavel || c.empresa, nascimento: c.nascimento, telefone: c.telefone, resp: true }] : []),
      ...(c.beneficiarios || []).filter(b => b.nascimento && !(c.nascimento && b.nascimento === c.nascimento && b.nome === c.responsavel)).map(b => ({ nome: b.nome, nascimento: b.nascimento, parentesco: b.parentesco }))];
    for (const p of pessoas) if (Number(p.nascimento.slice(5, 7)) === mes && p.nome) l.push({ c, ...p, dia: Number(p.nascimento.slice(8, 10)) });
  }
  return l.sort((a, b) => a.dia - b.dia || a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function mensagemAniversario(nome) {
  const n = String(nome || '').trim().split(/\s+/)[0];
  return `Oi${n ? ', ' + n : ''}! Passando para te desejar um feliz aniversário! 🎉 Muita saúde, paz e conquistas neste novo ciclo.\n\nConte sempre com a Seletto. Um abraço! 🤝`;
}
