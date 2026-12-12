// Gera a mensagem de WhatsApp no tom do Edu, a partir das opções escolhidas e do perfil do cliente.
import { brl, lista, faixaTxt } from './format.js';
import { COPART_NOME } from './opcoes.js';

const NUM = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
const SR = 'Hospital São Rafael';
const HR = '━━━━━━━━━━━━━━';

export const CFG_PADRAO = { tipo: 'cot', abre: 'aguardar', fecha: 'conte', fmt: 'wa', cop: true, abr: true, acom: false, resumo: false, dest: true };
export const PERFIL_PADRAO = { nome: '', empresa: '', telefone: '', trat: 'amigo', idades: '', plano: 'nao', pref: '', cnpjNovo: false, outroCnpj: false, aprox: false, criancas: null };

export const idadesDe = s => String(s || '').split(/[^\d]+/).filter(Boolean).map(Number);

function saudacao(h = new Date().getHours()) { return h < 12 ? 'Muito bom dia' : h < 18 ? 'Muito boa tarde' : 'Muito boa noite'; }

function tratamento(trat, nome, hora) {
  const n = (nome || '').trim(), p = saudacao(hora);
  return ({
    amiga: { oi: n ? `Oi, ${n}! ${p}, minha amiga! Tudo bem? ❤️` : `Oi, amiga! ${p}! Tudo bem? 😊❤️`, voc: n ? `${n}, minha amiga` : 'Minha amiga', pr: 'você', fim: '🤝❤️' },
    amigo: { oi: n ? `Fala, ${n}! ${p}, meu amigo! Tudo bem? 😊` : `Fala, meu amigo! ${p}! Tudo bem? 😊`, voc: n ? `${n}, meu amigo` : 'Meu amigo', pr: 'você', fim: '🤝' },
    nome: { oi: `Oi${n ? ', ' + n : ''}! ${p}! Tudo bem? 😊`, voc: n || 'Olha', pr: 'você', fim: '🤝' },
    sr: { oi: `${p}${n ? ', Sr. ' + n : ''}! Tudo bem com o senhor? 😊`, voc: n ? `Sr. ${n}` : 'Senhor', pr: 'o senhor', fim: '🤝' },
    sra: { oi: `${p}${n ? ', Sra. ' + n : ''}! Tudo bem com a senhora? 😊`, voc: n ? `Sra. ${n}` : 'Senhora', pr: 'a senhora', fim: '🤝❤️' },
    dr: { oi: `${p}${n ? ', Dr. ' + n : ''}! Tudo bem com o senhor? 😊`, voc: n ? `Dr. ${n}` : 'Doutor', pr: 'o senhor', fim: '🤝' },
    dra: { oi: `${p}${n ? ', Dra. ' + n : ''}! Tudo bem com a senhora? 😊`, voc: n ? `Dra. ${n}` : 'Doutora', pr: 'a senhora', fim: '🤝❤️' },
  })[trat] || null;
}

// vidas e faixas a partir da primeira modalidade com valores
export function vidasDe(opcoes) {
  const m = opcoes.find(o => o.mods.length)?.mods[0];
  if (!m) return { total: 0, faixas: [] };
  return { total: m.faixas.reduce((a, f) => a + (f.vidas || 1), 0), faixas: m.faixas.map(f => ({ faixa: f.faixa, vidas: f.vidas || 1 })) };
}

export function temCrianca(perfil, opcoes) {
  if (perfil.criancas != null) return perfil.criancas;
  const id = idadesDe(perfil.idades);
  if (id.length) return id.some(a => a <= 12);
  return false;
}

export function gerarMensagem({ opcoes, perfil: pf = {}, cfg: cf = {}, destaque = null, hora }) {
  const perfil = { ...PERFIL_PADRAO, ...pf }, cfg = { ...CFG_PADRAO, ...cf };
  const t = tratamento(perfil.trat, perfil.nome, hora) || tratamento('nome', perfil.nome, hora);
  const os = opcoes.filter(o => o.incluir !== false);
  const wa = cfg.fmt === 'wa', B = s => wa ? `*${s}*` : s, dot = wa ? '•' : '*', L = [];
  const sep = () => { if (wa) L.push(HR); };
  const idades = idadesDe(perfil.idades), kids = idades.filter(a => a <= 12);
  const crianca = temCrianca(perfil, os);
  const V = vidasDe(os);
  const ops = [...new Set(os.map(o => o.operadora).filter(Boolean))];
  const titulo = (o, i) => `${i + 1}. ${o.nome}${o.acomodacao ? ' – ' + o.acomodacao : ''}`;
  const modsTxt = o => o.mods.map(m => `💰 ${COPART_NOME[m.tipo]}: ${brl(m.total)}`).join('\n');
  L.push(t.oi);

  if (cfg.tipo === 'rede') {
    L.push(`Seguem as redes credenciadas ${os.length > 1 ? `das ${NUM[os.length] || os.length} opções, com destaque para a diferença de estrutura hospitalar de cada produto` : 'da opção que conversamos'}. 😊`);
    os.forEach((o, i) => { L.push(`🔹 ${B(titulo(o, i))}\n\n🏥 ${B('Rede credenciada:')}\n${o.rede.map(h => `${dot} ${h}`).join('\n')}\n${dot} Entre outras clínicas e prestadores.${o.diferencial ? `\n\n✨ ${B('Diferencial:')} ${o.diferencial}` : ''}`); sep(); });
    L.push(notaRede(os, B));
    L.push('Observação: a disponibilidade de cada hospital depende da categoria, do contrato e do tipo de atendimento. Vale confirmar no guia médico atualizado antes da contratação.');
    L.push(fecho(cfg, t));
    return L.join('\n\n');
  }

  const n = os.length, umaOp = new Set(ops).size === 1;
  const ab = {
    aguardar: `Muito obrigado por aguardar! Segue a cotação conforme solicitado. Consegui ${n > 1 ? 'algumas opções interessantes' : 'uma opção interessante'} pela ${lista(ops)}.`,
    comb: `Muito obrigado por aguardar! Conforme combinamos, preparei ${n > 1 ? `${NUM[n] || n} opções` : 'a opção'}${umaOp ? ' da ' + ops[0] : ''} para vocês.${n > 1 ? ' Busquei alternativas tanto voltadas para custo-benefício quanto com uma rede hospitalar mais ampla, para que vocês possam comparar.' : ''}`,
    atraso: 'Primeiramente, muito obrigado por aguardar e me perdoe pela demora. Consegui finalizar a cotação e encontrei opções bastante interessantes para vocês.',
    follow: `Ontem eu havia perguntado se ${t.pr} já possui algum plano de saúde, justamente para entender melhor o perfil e preparar uma cotação mais personalizada.\n\nComo ainda não tive retorno, já adiantei algumas opções para ${t.pr} avaliar.`,
    nova: 'Conforme conversamos, preparei agora uma nova simulação considerando a nova composição de vidas.',
  };
  L.push(ab[cfg.abre] || ab.aguardar);

  if (V.total) {
    const nv = V.total, vt = B(`${NUM[nv] || nv} ${nv === 1 ? 'vida' : 'vidas'}`);
    if (idades.length) { const it = idades.map(a => a === 1 ? '1 ano' : String(a)); L.push(`Os valores já contemplam ${nv === 1 ? 'a' : 'as'} ${vt}, com ${idades.length === 1 ? 'idade de' : 'idades de'} ${lista(it)}${idades.at(-1) === 1 ? '' : ' anos'}.`); }
    else L.push(`Os valores já contemplam ${nv === 1 ? 'a' : 'as'} ${vt}, nas faixas de ${lista(V.faixas.map(f => faixaTxt(f.faixa) + (f.vidas > 1 ? ` (${f.vidas} vidas)` : '')))}.`);
  }

  if (cfg.tipo === 'valores') {
    os.forEach((o, i) => L.push(`🔹 ${B(titulo(o, i))}\n\n${modsTxt(o)}`));
    L.push(fecho(cfg, t));
    return L.join('\n\n');
  }

  const bloq = [...new Set(os.filter(o => o.cnpjMinMeses >= 6).map(o => o.operadora))];
  if (perfil.cnpjNovo && bloq.length) L.push(`📌 ${B('Uma observação importante sobre o CNPJ:')}\nComo o CNPJ ainda não completou seis meses de abertura, neste momento não conseguimos liberar a comercialização de ${lista(bloq)}. Os valores dessas operadoras são apenas referências e dependem de nova análise quando a empresa estiver apta.\n\nIsso não significa que não conseguiremos contratar posteriormente. Podemos trabalhar essa questão mais adiante, conforme as condições e a análise das seguradoras.`);
  if (perfil.outroCnpj) L.push(`📌 ${B('Uma observação muito importante:')}\nPara realizar essa simulação, utilizei outro CNPJ que ${t.pr} me encaminhou. Por isso, ${B('os valores poderão sofrer alterações')} quando utilizarmos o CNPJ definitivo.`);
  if (perfil.aprox) L.push('Importante: os valores apresentados são aproximados e foram calculados com base nas condições do CNPJ informado. A confirmação dos preços depende da análise cadastral e da validação da operadora.');
  sep();

  os.forEach((o, i) => {
    const star = cfg.dest && o.key === destaque ? ' ⭐' : '';
    const rede = o.rede.map(h => perfil.pref && h.includes(perfil.pref) && !h.startsWith('⭐') ? '⭐ ' + h : h);
    let d = o.diferencial || '';
    if (perfil.pref && o.rede.some(h => h.includes(perfil.pref))) d += `${d ? ' ' : ''}Um ponto importante: possui aceitação no ${perfil.pref}, que ${t.pr} mencionou como preferência.`;
    L.push(`🔹 ${B(titulo(o, i))}${star}\n${modsTxt(o)}${rede.length ? `\n🏥 ${B('Rede credenciada – principais hospitais:')}\n${rede.map(h => `${dot} ${h}`).join('\n')}` : ''}${d ? `\n✨ ${B('Diferencial:')} ${d}` : ''}`);
    sep();
  });

  const ped = os.filter(o => o.rede.some(h => h.includes(SR) && /pediatria/i.test(h)));
  if (crianca && ped.length) {
    const quem = kids.length ? (kids.length === 1 ? 'uma criança de ' + (kids[0] === 1 ? '1 ano' : kids[0] + ' anos') : 'crianças de ' + lista(kids.map(String)) + ' anos') : 'criança na família';
    L.push(`📌 ${B('Um ponto importante sobre o Hospital São Rafael:')}\nComo vocês têm ${quem}, fiz questão de incluir ${lista(ped.map(o => 'o ' + o.nome))} na comparação. ${ped.length > 1 ? 'Ambos possuem' : 'Ele possui'} atendimento no Hospital São Rafael limitado à pediatria, o que pode ser um diferencial importante para a família.`);
  }

  const amil = os.some(o => o.operadora === 'Amil');
  const voces = t.pr === 'você' ? 'vocês estão vindo' : t.pr + ' está vindo';
  const car = {
    sulamerica: `Como ${voces} da SulAmérica, existe uma boa possibilidade de conseguirmos o aproveitamento integral das carências já cumpridas no plano atual, mediante análise e aprovação da Amil.`,
    panserv: 'A Amil é a única seguradora que consegue realizar o aproveitamento das carências de vocês, que estão vindo da Panserv, mediante análise e aprovação da operadora. Ou seja, existe a possibilidade de aproveitar o tempo de plano já cumprido, sem precisar começar tudo do zero.',
    hapvida: 'Como vocês vêm da Hapvida, que tem uma rede mais concentrada em estrutura própria, a migração representa a possibilidade de contar com uma rede mais ampla e diversificada de hospitais, clínicas e laboratórios.',
    nao: `Caso ${t.pr} já possua um plano atualmente, podemos analisar também as possibilidades de aproveitamento de carências e verificar se conseguimos condições ainda mais interessantes.`,
  };
  const pl = perfil.plano;
  if (pl !== 'nenhum' && car[pl] && (amil || pl === 'nao' || pl === 'hapvida'))
    L.push(`⭐ ${B(pl === 'hapvida' ? 'Um ponto muito importante para vocês:' : pl === 'nao' ? 'Sobre carências:' : 'Aproveitamento de carências:')}\n${car[pl]}`);

  if (cfg.cop) {
    const ms = new Set(os.flatMap(o => o.mods.map(m => m.tipo))), cp = [`📌 ${B('Entenda a coparticipação:')}`];
    // texto padrão da Seletto para coparticipação (versão curta)
    if (ms.has('t') || ms.has('c')) cp.push(`✅ ${B('Coparticipação total:')} a opção de melhor custo-benefício, com mensalidade mais acessível e coparticipação nos procedimentos utilizados, conforme a tabela de cada operadora.`);
    if (ms.has('p')) cp.push(`✅ ${B(`Coparticipação parcial (${lista([...new Set(os.filter(o => o.mods.some(m => m.tipo === 'p')).map(o => o.operadora))])}):`)} a coparticipação fica restrita às terapias previstas no contrato, como psicologia, fisioterapia, fonoaudiologia e terapia ocupacional.`);
    if (ms.has('s')) cp.push(`✅ ${B('Sem coparticipação:')} mais previsibilidade de gastos, sem nenhuma cobrança adicional ao utilizar o plano dentro da cobertura contratada.`);
    if (os.length && os.every(o => o.operadora === 'Amil')) cp.push('Vale ressaltar que essas opções da Amil não são sem coparticipação. A diferença está justamente entre a modalidade total e a parcial.');
    if (cp.length > 1) { L.push(cp.join('\n')); sep(); }
  }

  const abrs = new Set(os.map(o => o.abrangencia).filter(Boolean));
  if (cfg.abr && abrs.size) {
    if (abrs.size > 1) L.push(`🌎 ${B('Sobre a abrangência dos planos:')}\n${os.map(o => `${dot} ${o.nome}: ${o.abrangencia === 'nacional' ? 'nacional' : 'regional, voltado para Salvador e região'}.`).join('\n')}`);
    else L.push(`🌎 ${B('Abrangência:')} ${os.length > 1 ? 'todas as opções possuem' : 'o plano possui'} abrangência ${[...abrs][0]}, respeitando a rede credenciada e as condições contratuais de cada produto.`);
  }
  L.push(notaRede(os, B));
  if (cfg.acom && new Set(os.map(o => o.acomodacao)).size > 1) L.push(`✨ ${B('Qual é a diferença entre Enfermaria e Apartamento?')}\n🛏️ Enfermaria: opção mais econômica, com acomodação coletiva em caso de internação.\n🛏️ Apartamento: acomodação individual, com mais privacidade e conforto durante a internação.`);
  if (cfg.resumo && os.length > 1) L.push(`⭐ ${B('Resumo das opções:')}\n${os.filter(o => o.curto).map(o => `${dot} ${o.nome}: ${o.curto}.`).join('\n')}`);
  const d = cfg.dest && os.find(o => o.key === destaque);
  if (d) L.push(`⭐ ${B(`Meu destaque para ${t.pr === 'você' ? 'vocês' : t.pr}:`)}\nEu daria uma atenção especial ao ${B(d.nome)}${d.curto ? `, principalmente por ${d.curto}` : ''}${crianca && d.rede.some(h => h.includes(SR)) ? `, considerando ${kids.length > 1 ? 'as crianças' : 'a criança'} da família` : ''}.`);
  L.push(fecho(cfg, t));
  return L.join('\n\n');
}

function notaRede(os, B) {
  const nac = os.some(o => o.abrangencia === 'nacional');
  return `📍 ${B('Sobre a rede:')} enviei os principais hospitais de Salvador.${nac ? ' Os planos de abrangência nacional contam com uma rede sólida em todo o Brasil.' : ''} Se precisar da rede de algum município específico, é só me pedir que eu envio.`;
}

function fecho(cfg, t) {
  const v = t.voc;
  if (cfg.fecha === 'avancar') return `${v}, qual dessas alternativas faz mais sentido para vocês? Podemos avançar com a opção escolhida e dar andamento à contratação! ${t.fim}`;
  if (cfg.fecha === 'disp') return `${v}, fico à disposição para esclarecer qualquer dúvida e ajudar a escolher a melhor opção para a família! ${t.fim}`;
  return `${v}, todas são opções interessantes, cada uma com seus diferenciais. O importante é encontrarmos o equilíbrio entre valor, abrangência e qualidade da rede hospitalar para atender bem toda a família.\n\nConte comigo! ${t.fim}`;
}

// Mensagem curta para retomar a conversa com quem ainda não respondeu
export function mensagemRetorno({ perfil: pf = {}, status, opcoes = [], destaque, hora }) {
  const perfil = { ...PERFIL_PADRAO, ...pf };
  const t = tratamento(perfil.trat, perfil.nome, hora) || tratamento('nome', perfil.nome, hora);
  const d = opcoes.find(o => o.key === destaque);
  if (status === 'aguardando_cnpj') return `${t.oi}\n\nPassando para saber como está o CNPJ. Assim que completar os seis meses, me avise que eu atualizo a cotação e já damos andamento à contratação, combinado?\n\nConte comigo! ${t.fim}`;
  if (status === 'negociacao') return `${t.oi}\n\nPassando para saber se ficou alguma dúvida sobre as opções${d ? `, principalmente sobre o ${d.nome}` : ''}. Se quiser, posso te ligar rapidinho para explicar os detalhes e já darmos andamento.\n\nFico à disposição! ${t.fim}`;
  return `${t.oi}\n\nPassando para saber se ${t.pr} conseguiu avaliar a cotação que te enviei. Se quiser, posso ajustar alguma opção, simular outra acomodação ou te enviar a rede de algum município específico.\n\nConte comigo! ${t.fim}`;
}

// Depois da venda: boas-vindas com a página de pós-venda da operadora (rede, boleto, aplicativo, carências)
export function mensagemBoasVindas({ perfil: pf = {}, plano, link, hora }) {
  const perfil = { ...PERFIL_PADRAO, ...pf };
  const t = tratamento(perfil.trat, perfil.nome, hora) || tratamento('nome', perfil.nome, hora);
  return `${t.oi}\n\nParabéns pela contratação do ${plano}! 🎉 Seja muito ${['amiga', 'sra', 'dra'].includes(perfil.trat) ? 'bem-vinda' : ['amigo', 'sr', 'dr'].includes(perfil.trat) ? 'bem-vindo' : 'bem-vindo(a)'}.\n\nPreparei uma página com tudo o que você vai precisar no dia a dia: rede credenciada completa, segunda via de boleto, aplicativo, carências e coparticipação:\n${link}\n\nQualquer dúvida, é só me chamar por aqui. Conte comigo! ${t.fim}`;
}
