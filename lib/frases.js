// Frases da saudação do Painel e da Visão geral. Mudam com o horário, o dia da semana, o começo e o fim do mês
// e os números da equipe. A escolha é fixa durante o mesmo período do dia (não fica trocando a cada clique).
import { brl } from './format.js';

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export const MOTIVACIONAIS = {
  manha: [
    'Café tomado? Então bora transformar cotação em contrato.',
    'Manhã é hora de retorno: quem recebeu proposta ontem está esperando a sua mensagem.',
    'Um bom dia começa com um cliente bem atendido.',
    'Cada cotação enviada hoje é uma família mais protegida amanhã.',
    'Comece pelo cliente mais quente. O resto flui.',
    'Hoje é dia de mostrar por que a Seletto faz diferença.',
    'Quem planeja o dia cedo fecha mais à tarde.',
    'Bora abrir o dia com energia: tem gente precisando de um bom plano.',
    'Uma mensagem bem escrita agora pode ser o contrato da semana.',
    'Sorriso no rosto e WhatsApp na mão. Vamos nessa!',
  ],
  tarde: [
    'Tarde é hora de acelerar: confira quem ainda não respondeu.',
    'Metade do dia já foi. Qual cotação ainda dá para fechar hoje?',
    'Um follow-up gentil agora vale mais que dez mensagens amanhã.',
    'Persistência com educação: esse é o jeito Seletto de vender.',
    'O cliente que disse "vou pensar" está esperando um bom motivo. Mande.',
    'Uma ligação rápida resolve o que dez áudios não resolvem.',
    'Foco no que dá resultado: proposta clara, rede certa e preço justo.',
    'Tem cotação parada? Uma nova opção pode destravar a conversa.',
    'Ainda dá tempo de fazer do dia de hoje um dia de venda.',
    'Cliente bem informado decide mais rápido. Capricha na explicação!',
  ],
  noite: [
    'Dia puxado? Descansa, que amanhã tem mais.',
    'Fechando o dia: anote os retornos de amanhã e vá descansar.',
    'Grandes carteiras se constroem um cliente de cada vez.',
    'O trabalho de hoje é a comissão de amanhã.',
    'Hora de recarregar as energias. Amanhã a gente fecha mais.',
    'Quem cuida bem do cliente nunca fica sem indicação.',
    'Obrigado pela dedicação de hoje. A Seletto cresce com você.',
    'Plantou cotação hoje? Amanhã é dia de colher.',
    'Uma revisão rápida das propostas abertas e pronto: missão cumprida.',
    'Boa noite! Que amanhã venha cheio de "pode fechar".',
  ],
};

// contexto: { hora, data: Date, tela: 'comercial'|'admin', abertas, fechadasMes, valorMes, retornosHoje, aReceberMes, atrasadas, aniversarioHoje }
export function frasesDoMomento(x) {
  const d = x.data || new Date(), dia = d.getDate(), sem = d.getDay(), h = x.hora ?? d.getHours();
  const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), faltam = ultimo - dia;
  const periodo = h >= 5 && h < 12 ? 'manha' : h >= 12 && h < 18 ? 'tarde' : 'noite';
  const ctx = [], extra = [];

  // calendário
  if (faltam === 0) ctx.push('Último dia do mês! Hora de fechar o que estiver quase lá.', 'Hoje o mês acaba. Que tal mais um contrato para fechar com chave de ouro?');
  else if (faltam <= 3) ctx.push(`Faltam ${faltam + 1} dias para o mês acabar. Bora fechar o que está em negociação!`, 'Reta final do mês: cada "sim" agora conta em dobro.');
  else if (faltam <= 7) ctx.push('Última semana do mês chegando. Hora de olhar com carinho as cotações em aberto.');
  if (dia <= 3) ctx.push('Mês novo, meta nova. Vamos começar com tudo!', 'Começo de mês é página em branco. Que tal escrever uma história de muitas vendas?');
  if (dia === 15) ctx.push('Metade do mês! Como estão os números? Ainda dá tempo de virar o jogo.');
  if (sem === 1 && periodo !== 'noite') ctx.push('Segunda-feira é dia de organizar a semana: comece pelos retornos atrasados.', 'Semana nova, oportunidades novas. Bora!');
  if (sem === 5) ctx.push('Sexta-feira! Feche a semana com mais um contrato.', 'Sextou! Mas antes, que tal um último follow-up da semana?');
  if (sem === 0 || sem === 6) ctx.push('Fim de semana também é dia de responder quem pediu cotação. Mas não esquece de descansar!', 'Trabalhando no fim de semana? Respeito! Depois tira um tempo para você.');

  // números
  if (x.tela === 'admin') {
    if (x.aniversarioHoje) ctx.push('Tem cliente fazendo aniversário hoje 🎉 Um parabéns pelo WhatsApp fortalece a relação.');
    if (x.atrasadas) ctx.push(`Tem ${plural(x.atrasadas, 'comissão atrasada', 'comissões atrasadas')}. Vale cobrar a operadora.`);
    if (x.aReceberMes) extra.push(`Ainda entram ${brl(x.aReceberMes)} de comissões neste mês.`);
    extra.push('Este é o resumo do financeiro da Seletto.', 'Números em dia, cabeça tranquila.', 'Quem acompanha o caixa de perto não leva susto.');
  } else {
    if (x.retornosHoje) ctx.push(`Você tem ${plural(x.retornosHoje, 'retorno', 'retornos')} para hoje no Acompanhamento.`);
    if (x.abertas) extra.push(`Tem ${plural(x.abertas, 'cotação', 'cotações')} em aberto. Vamos fechar negócio!`, `${plural(x.abertas, 'cotação esperando', 'cotações esperando')} um empurrãozinho seu.`);
    else extra.push('Nenhuma cotação em aberto. Que tal começar uma nova?', 'Tudo em dia por aqui! Bora buscar o próximo cliente.');
    if (x.fechadasMes) extra.push(`Já ${x.fechadasMes === 1 ? 'saiu 1 venda' : `saíram ${x.fechadasMes} vendas`} neste mês${x.valorMes ? `, somando ${brl(x.valorMes)} em mensalidades` : ''}. Continua assim!`);
    else if (dia > 10) extra.push('Ainda não saiu venda neste mês. A próxima pode ser hoje!');
  }
  // contexto pesa mais que as frases gerais
  return { periodo, frases: [...ctx, ...ctx, ...extra, ...extra, ...MOTIVACIONAIS[periodo]] };
}

// escolhe uma frase que fica a mesma durante o período do dia
export function fraseDoMomento(x, quem = '') {
  const d = x.data || new Date(), { periodo, frases } = frasesDoMomento(x);
  const semente = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${periodo}-${x.tela}-${quem}`;
  let n = 0; for (const ch of semente) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return frases[n % frases.length];
}
