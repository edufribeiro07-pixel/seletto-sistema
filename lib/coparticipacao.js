// Tabelas de coparticipação por operadora (fonte: observações do Koter).
// Cada coluna é uma linha de produtos; `produtos` diz quais nomes do cadastro usam aquela coluna.
// Para incluir outra operadora, acrescente um item no mesmo formato.
import { norm } from './format.js';

const p = (pct, max) => `${pct}% (até R$ ${max})`;

export const TABELAS_COPART = [
  {
    operadora: 'SulAmérica',
    titulo: 'Coparticipação PME SulAmérica · regra nacional',
    fonte: 'Koter, cotação JJBLDL (11/12/2026), conforme a tabela oficial PME I da SulAmérica, edição de 13/05/2026.',
    colunas: [
      { nome: 'Direto', produtos: ['Direto'] },
      { nome: 'Exato', produtos: ['Exato'] },
      { nome: 'Clássico', produtos: ['Clássico'] },
      { nome: 'Especial 100', produtos: ['Especial 100', 'Especial Vital'] },
      { nome: 'Especial Mais', produtos: ['Especial Mais'] },
      { nome: 'Executivo', produtos: ['Executivo'] },
      { nome: 'Prestige', produtos: ['Prestige'] },
    ],
    itens: [
      ['Consulta médica', [p(30, '36,61'), p(30, '48,81'), p(30, '48,81'), p(30, '91,52'), p(30, '91,52'), p(30, '183,05'), p(30, '207,45')]],
      ['Pronto-socorro', [p(30, '109,83'), p(30, '152,54'), p(30, '152,54'), p(30, '170,84'), p(30, '170,84'), p(30, '390,50'), p(30, '427,11')]],
      ['Exames complementares A', [p(30, '61,02'), p(30, '73,22'), p(30, '73,22'), p(30, '85,42'), p(30, '85,42'), p(30, '97,63'), p(30, '109,83')]],
      ['Exames complementares B', [p(30, '146,44'), p(30, '183,05'), p(30, '183,05'), p(30, '207,45'), p(30, '207,45'), p(30, '244,06'), p(30, '427,11')]],
      ['Procedimentos ambulatoriais', [p(30, '183,05'), p(30, '195,25'), p(30, '195,25'), p(30, '244,06'), p(30, '244,06'), p(30, '305,08'), p(30, '488,13')]],
      ['Terapias', [p(30, '61,02'), p(30, '73,22'), p(30, '73,22'), p(30, '85,42'), p(30, '85,42'), p(30, '109,83'), p(30, '183,05')]],
      ['Internação (valor fixo)', ['R$ 329,49', 'R$ 390,50', 'R$ 390,50', 'R$ 610,16', 'R$ 610,16', 'R$ 695,58', 'R$ 854,22'].map(v => v + ' por internação')],
    ],
    notas: [
      '30% sobre o valor pago à rede referenciada ou sobre o reembolso, até o limite por evento.',
      'Internação com valor fixo por evento, independentemente dos dias (não vale para internação psiquiátrica).',
      'Os limites são reajustados todo mês de maio. Vale para grupos de 3 a 99 vidas.',
    ],
  },
  {
    operadora: 'Seguros Unimed',
    titulo: 'Coparticipação Seguros Unimed · regra nacional',
    fonte: 'Koter (print enviado pelo Edu em 12/12/2026).',
    colunas: [
      { nome: 'Essencial', produtos: ['Essencial'] },
      { nome: 'Compacto', produtos: ['Compacto'] },
      { nome: 'Efetivo', produtos: ['Efetivo'] },
      { nome: 'Completo', produtos: ['Completo'] },
      { nome: 'Superior', produtos: ['Superior'] },
      { nome: 'Superior Plus', produtos: ['Superior Plus'] },
    ],
    itens: [
      ['Consulta em consultório', [p(30, '28,00'), p(30, '38,00'), p(30, '38,00'), p(30, '45,00'), p(30, '60,00'), p(30, '60,00')]],
      ['Consulta em pronto-socorro', [p(30, '70,00'), p(30, '90,00'), p(30, '90,00'), p(30, '110,00'), p(30, '130,00'), p(30, '160,00')]],
      ['Exames básicos', [p(30, '40,00'), p(30, '50,00'), p(30, '50,00'), p(30, '60,00'), p(30, '70,00'), p(30, '70,00')]],
      ['Exames especiais', [p(30, '110,00'), p(30, '140,00'), p(30, '140,00'), p(30, '150,00'), p(30, '170,00'), p(30, '170,00')]],
      ['Terapias', [p(30, '50,00'), p(30, '60,00'), p(30, '60,00'), p(30, '70,00'), p(30, '80,00'), p(30, '80,00')]],
      ['Internações clínicas, cirúrgicas e obstétricas', ['Não se aplica', p(30, '210,00'), p(30, '230,00'), p(30, '280,00'), p(30, '320,00'), p(30, '360,00')]],
      ['Internações psiquiátricas (a partir da 31ª diária)', ['Não se aplica', '30%', '30%', '30%', '30%', '30%']],
      ['Limite mensal por beneficiário', ['R$ 300,00', 'R$ 350,00', 'R$ 350,00', 'R$ 400,00', 'R$ 450,00', 'R$ 530,00'].map(v => v + ' por vida')],
    ],
    notas: [
      'Limite mensal: teto de coparticipação por beneficiário no mês, não cumulativo.',
      'Internação psiquiátrica: 30% cobrado a partir da 31ª diária de internação.',
    ],
  },
  {
    operadora: 'Hapvida',
    // na Hapvida as colunas são os regimes (parcial ou total), não os produtos
        titulo: 'Coparticipação Hapvida · Nosso Plano, tabela Salvador',
    fonte: 'Koter (print enviado pelo Edu em 12/12/2026). Contratos assinados de 21/10/2026 a 31/12/2026.',
    colunas: [
      { nome: 'Regime parcial (2 a 29 vidas)', tipo: 'p', vidasMax: 29 },
      { nome: 'Regime parcial (30 a 99 vidas)', tipo: 'p', vidasMax: 99 },
      { nome: 'Regime total', tipo: 't', vidasMax: 99 },
    ],
    itens: [
      ['Consulta eletiva', ['Isento', 'Isento', 'R$ 25,42 por consulta']],
      ['Consulta de urgência', ['Isento', 'Isento', 'R$ 43,63 por consulta']],
      ['Exames simples', ['Isento', 'Isento', '40% (até R$ 45,79)']],
      ['Exames complexos', ['Isento', 'Isento', '40% (até R$ 114,48)']],
      ['Terapias especiais', ['R$ 78,87 por sessão', 'R$ 78,87 por sessão', 'R$ 78,87 por sessão']],
      ['Demais terapias', ['R$ 24,27 por sessão', 'R$ 42,47 por sessão', 'R$ 24,27 por sessão']],
      ['Internação', ['Isento', 'Isento', 'Isento']],
    ],
    notas: [
      'Regime parcial: coparticipação só em terapias; consultas, exames e internação são isentos.',
      'Regime total: coparticipação em consultas, exames e terapias; internação isenta.',
      'Cobrança por procedimento realizado. Taxa de adesão: R$ 20,00 por beneficiário.',
    ],
  },
  {
    operadora: 'Bradesco Saúde',
    titulo: 'Coparticipação PME Bradesco Saúde · regra nacional, contratos a partir de 23/06/2026',
    fonte: 'Koter, cotação KOXJA7 (11/12/2026), conforme o Manual de Coparticipação Bradesco Saúde.',
    colunas: [
      { nome: 'Efetivo', produtos: ['Efetivo'] },
      { nome: 'Efetivo Plus', produtos: ['Efetivo Plus'] },
      { nome: 'Flex', produtos: ['Flex'] },
      { nome: 'Ideal', produtos: ['Ideal'] },
      { nome: 'Nacional (II e III)', produtos: ['Nacional II', 'Nacional 2', 'Nacional III', 'Nacional 3'] },
      { nome: 'Nacional Plus', produtos: ['Nacional Plus'] },
    ],
    itens: [
      ['Consulta eletiva', ['35,00', '42,00', '42,00', '42,00', '80,00', '160,00'].map(v => p(30, v))],
      ['Terapias (psicologia, fisioterapia, fono, terapia ocupacional)', ['55,00', '65,00', '65,00', '65,00', '76,00', '150,00'].map(v => p(30, v))],
      ['Pronto-socorro', ['100,00', '124,00', '124,00', '124,00', '155,00', '320,00'].map(v => p(30, v))],
      ['Procedimentos ambulatoriais (ex.: vasectomia, DIU)', ['150,00', '165,00', '165,00', '165,00', '220,00', '300,00'].map(v => p(30, v))],
      ['Exames simples (tipo A)', ['50,00', '62,00', '62,00', '62,00', '75,00', '100,00'].map(v => p(30, v))],
      ['Exames especiais (tipo B)', ['125,00', '160,00', '160,00', '160,00', '185,00', '320,00'].map(v => p(30, v))],
      ['Internação (valor fixo)', ['280,00', '340,00', '340,00', '340,00', '550,00', '600,00'].map(v => `R$ ${v} por internação`)],
      ['Internação psiquiátrica a partir do 31º dia no ano', Array(6).fill('50%')],
      ['Quimioterapia, radioterapia e hemodiálise', Array(6).fill('Isento')],
      ['Programa Meu Doutor e clínicas Meu Doutor Novamed', Array(6).fill('Isento')],
    ],
    notas: [
      '30% do valor de cada procedimento na rede referenciada, limitado ao teto da tabela. Internação com valor fixo, independentemente de dias ou exames.',
      'A cobrança vem depois, não no ato. No reembolso, a coparticipação já sai descontada. O Premium não tem opção com coparticipação.',
    ],
  },
  {
    operadora: 'Amil',
    titulo: 'Coparticipação PME Amil · regra nacional',
    fonte: 'Koter, cotação CA5BPF (11/12/2026), conforme o Manual de Vendas Amil PME, versão 2026.09-1.',
    colunas: [
      { nome: 'Total · Bronze', tipo: 't', produtos: ['Bronze'] },
      { nome: 'Total · Prata, Ouro, S380 e S450', tipo: 't', produtos: ['Prata', 'Ouro', 'S380', 'S450'] },
      { nome: 'Total · Platinum e S750', tipo: 't', produtos: ['Platinum', 'S750'] },
      { nome: 'Total · Black I e S2500', tipo: 't', produtos: ['Black I', 'S2500'] },
      { nome: 'Total · Black II', tipo: 't', produtos: ['Black II'] },
      { nome: 'Total · S6500 Black', tipo: 't', produtos: ['S6500'] },
      { nome: 'Parcial · Bronze, Prata, Ouro, S380 e S450', tipo: 'p', produtos: ['Bronze', 'Prata', 'Ouro', 'S380', 'S450'] },
      { nome: 'Parcial · Platinum e S750', tipo: 'p', produtos: ['Platinum', 'S750'] },
      { nome: 'Parcial · Black I e S2500', tipo: 'p', produtos: ['Black I', 'S2500'] },
      { nome: 'Parcial · Black II e S6500', tipo: 'p', produtos: ['Black II', 'S6500'] },
    ],
    itens: [
      ['Consultas eletivas', [...[p(30, '30,00'), p(30, '30,00'), p(30, '55,00'), p(30, '90,00'), p(30, '120,00'), p(30, '100,00')], ...Array(4).fill('Isento')]],
      ['Consultas em pronto-socorro', [...[p(40, '80,00'), p(40, '90,00'), p(40, '130,00'), p(40, '200,00'), p(40, '220,00'), p(40, '220,00')], ...Array(4).fill('Isento')]],
      ['Exames básicos', [...[p(30, '20,00'), p(30, '25,00'), p(30, '35,00'), p(30, '45,00'), p(30, '50,00'), p(30, '50,00')], ...Array(4).fill('Isento')]],
      ['Exames especiais', [...[p(30, '100,00'), p(30, '110,00'), p(30, '130,00'), p(30, '150,00'), p(30, '160,00'), p(30, '160,00')], ...Array(4).fill('Isento')]],
      ['Procedimentos básicos', [...[p(30, '35,00'), p(30, '60,00'), p(30, '60,00'), p(30, '80,00'), p(30, '100,00'), p(30, '100,00')], ...Array(4).fill('Isento')]],
      ['Procedimentos especiais', [...[p(30, '140,00'), p(30, '150,00'), p(30, '170,00'), p(30, '200,00'), p(30, '220,00'), p(30, '220,00')], ...Array(4).fill('Isento')]],
      ['Terapias (fisioterapia, fono, nutrição, psicoterapia, terapia ocupacional)', [...[p(40, '60,00'), p(40, '60,00'), p(40, '70,00'), p(40, '90,00'), p(40, '100,00'), p(40, '100,00')], ...[p(40, '60,00'), p(40, '70,00'), p(40, '90,00'), p(40, '100,00')]]],
      ['Internação (valor fixo)', [...['180,00', '220,00', '400,00', '550,00', '600,00', '600,00'].map(v => `R$ ${v} por internação`), ...Array(4).fill('Isento')]],
    ],
    notas: [
      'Percentual sobre o valor do evento, limitado ao valor por item. Internação com valor fixo por internação.',
      'A coparticipação parcial só cobra nas terapias. Sem coparticipação em quimioterapia, radioterapia e diálise. Internação psiquiátrica: 50% a partir do 31º dia.',
      'Isenções comerciais por tempo limitado: Linha Selecionada nas unidades Amil Espaço Saúde; linha nacional na rede Amil Total Care.',
    ],
  },
];

// tabela e coluna de um plano, se houver
export function copartDe(o, tipo, vidas = 0) {
  if (!o.operadora) return null;
  const t = TABELAS_COPART.find(t => norm(o.operadora).includes(norm(t.operadora)) || norm(t.operadora).includes(norm(o.operadora)));
  if (!t) return null;
  const tp = tipo === 'c' ? 't' : tipo;
  let cols = t.colunas.map((c, i) => ({ ...c, i }));
  if (cols.some(c => c.tipo)) { if (!tp) return null; cols = cols.filter(c => c.tipo === tp); }
  else if (tp === 'p' || tp === 's') return null;
  if (!cols.some(c => c.produtos)) { const c = cols.find(c => (vidas || 2) <= (c.vidasMax ?? 999)); return c ? { tabela: t, col: c.i } : null; }
  const n = norm(o.nome + ' ' + (o.produtoKoter || ''));
  // o nome mais específico primeiro (Efetivo Plus antes de Efetivo, Black II antes de Black I)
  const pares = cols.flatMap(c => c.produtos.map(x => [norm(x), c])).sort((a, b) => b[0].length - a[0].length);
  const hit = pares.find(([x]) => new RegExp('(^|\\s)' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s|$)').test(n));
  return hit ? { tabela: t, col: hit[1].i } : null;
}

// ---------- carências ----------
export const TABELAS_CARENCIA = [
  {
    operadora: 'SulAmérica',
    titulo: 'Carências PME SulAmérica · regra nacional',
    colunas: ['Contratual (3 a 29 vidas)', 'Redução: plano anterior de 3 a 12 meses', 'Redução: plano anterior acima de 12 meses', 'Vindo de plano SulAmérica', '30 vidas ou mais (implantação)'],
    itens: [
      ['Grupo 0: urgência e emergência', ['24 horas', '24 horas', '24 horas', 'Aproveita os prazos já cumpridos', 'Isento']],
      ['Grupo 1: consultas, exames laboratoriais, raio-x simples, ultrassom sem doppler, cirurgias ambulatoriais simples e acupuntura', ['15 dias', '24 horas', '24 horas', 'Aproveita os prazos já cumpridos', 'Isento']],
      ['Grupo 2: internações, hospital-dia, tomografia, ressonância, exames especiais, quimio, radio, diálise e demais procedimentos', ['180 dias', '60 dias', '24 horas', 'Aproveita os prazos já cumpridos', 'Isento']],
      ['Grupo 3: parto a termo', ['300 dias', '300 dias', '300 dias', 'Aproveita os prazos já cumpridos', 'Isento']],
      ['Grupo 4: transplantes e cirurgias com OPME', ['180 dias', '180 dias', '180 dias', 'Aproveita os prazos já cumpridos', 'Isento']],
      ['Grupo 5: internações psiquiátricas (inclui hospital-dia)', ['180 dias', '180 dias', '120 dias', 'Aproveita os prazos já cumpridos', 'Isento']],
      ['Grupo 6: fisioterapia, psicologia, fonoaudiologia, terapia ocupacional e nutrição', ['180 dias', '180 dias', '180 dias', 'Aproveita os prazos já cumpridos', 'Isento']],
      ['Doenças e lesões preexistentes (CPT)', ['24 meses', '24 meses', '24 meses', 'Tempo no plano anterior conta', '—']],
    ],
    notas: [
      'Contagem a partir do início de vigência de cada segurado.',
      'Redução de carência: empresa com plano anterior em outra operadora, proposta em até 60 dias do vencimento da última fatura paga, a partir de 3 ou 5 vidas, idade limite de 64 anos, 11 meses e 29 dias. Inclusões após 30 dias do evento (admissão, casamento, nascimento, adoção) não têm redução.',
      'Vindo de plano SulAmérica (Individual, Empresarial, PME, PME Mais, Administrado ou Adesão): contratação em até 60 dias do fim da vigência; o tempo de vigência conta como prazo cumprido.',
      'Grupos acima de 10 vidas: isenção de carência, exceto parto, terapias e CPT. 30 vidas ou mais (PME Mais): isento na implantação; inclusão fora do prazo segue a tabela própria do PME Mais.',
      'Fonte: Folheto de Apoio às Vendas PME 3 a 29 vidas e PME Mais 30 a 99 vidas (versão 30/10/2026).',
    ],
  },
  {
    operadora: 'Amil',
    titulo: 'Carências PME Amil · regra nacional',
    colunas: ['Padrão (sem redução)', 'Sem plano anterior (PRC 607)', '3 a 12 meses em não congênere ou 3 a 5 em congênere (PRC 608)', 'Mais de 12 meses em não congênere (PRC 609)', 'Mais de 6 meses em congênere (PRC 617)'],
    itens: [
      ['Pronto-socorro (urgência e emergência)', ['24 horas', 'Isento', 'Isento', 'Isento', 'Isento']],
      ['Consultas eletivas', ['180 dias', '1 dia', '1 dia', '1 dia', 'Isento']],
      ['Exames e procedimentos básicos (exceto terapias)', ['180 dias', '1 dia', '1 dia', '1 dia', 'Isento']],
      ['Exames e procedimentos especiais', ['180 dias', '90 dias', '30 dias', '30 dias', 'Isento']],
      ['Endoscopias (exames)', ['180 dias', '90 dias', '30 dias', '30 dias', 'Isento']],
      ['Ultrassonografia', ['180 dias', '90 dias', '60 dias', '30 dias', 'Isento']],
      ['Tomografia, ressonância e radiologia intervencionista', ['180 dias', '180 dias', '90 dias', '30 dias', 'Isento']],
      ['Hemodinâmica e exames cardiovasculares em medicina nuclear', ['180 dias', '180 dias', '150 dias', '60 dias', 'Isento']],
      ['Procedimentos terapêuticos endoscópicos', ['180 dias', '90 dias', '30 dias', '30 dias', 'Isento']],
      ['Hemodinâmica terapêutica e angioplastias', ['180 dias', '180 dias', '150 dias', '60 dias', 'Isento']],
      ['Quimioterapia e radioterapia', ['180 dias', '180 dias', '180 dias', '90 dias', '90 dias']],
      ['Litotripsia', ['180 dias', '180 dias', '150 dias', '60 dias', 'Isento']],
      ['Videolaparoscopia ambulatorial', ['180 dias', '180 dias', '120 dias', '60 dias', 'Isento']],
      ['Artroscopia', ['180 dias', '90 dias', '90 dias', '60 dias', 'Isento']],
      ['Diálise e hemodiálise', ['180 dias', '180 dias', '150 dias', '90 dias', '90 dias']],
      ['Hemoterapia', ['180 dias', '90 dias', '90 dias', '90 dias', '90 dias']],
      ['Internações em geral', ['180 dias', '180 dias', '150 dias', '60 dias', 'Isento']],
      ['Cirurgias em day-hospital', ['180 dias', '180 dias', '120 dias', '60 dias', 'Isento']],
      ['Terapias (fisioterapia, psicologia, fono, nutrição, terapia ocupacional)', Array(5).fill('180 dias')],
      ['Obstetrícia e neonatologia', Array(5).fill('300 dias')],
    ],
    notas: [
      'Prazos reduzidos (PRC) para contratos de 2 a 29 vidas e beneficiários até 69 anos, mediante análise da documentação pela Amil. Empresas com 30 ou mais vidas não cumprem carência.',
      'Para aproveitar carência, o plano anterior deve ter sido cancelado há no máximo 60 dias. Nenhum PRC reduz a CPT de doenças preexistentes declaradas.',
    ],
  },
  {
    operadora: 'Bradesco Saúde',
    titulo: 'Carências PME Bradesco Saúde · regra nacional',
    colunas: ['Sem congênere 3 a 9 vidas', 'Sem congênere 10 a 20 vidas', 'Sem congênere 21 a 29 vidas', 'Com congênere 3 a 9 vidas', 'Com congênere 10 a 20 vidas', 'Com congênere 21 a 29 vidas', '30 a 199 vidas*'],
    itens: [
      ['Urgência e emergência', [...Array(6).fill('24 horas'), 'Isento']],
      ['Consultas médicas', ['15 dias', '15 dias', 'Isento', 'Isento', 'Isento', 'Isento', 'Isento']],
      ['Exames tipo A', ['15 dias', '15 dias', 'Isento', 'Isento', 'Isento', 'Isento', 'Isento']],
      ['Exames tipo B', ['180 dias', '60 dias', 'Isento', 'Isento', 'Isento', 'Isento', 'Isento']],
      ['Internações clínicas', ['180 dias', 'Isento', 'Isento', 'Isento', 'Isento', 'Isento', 'Isento']],
      ['Internações psiquiátricas', ['180 dias', '180 dias', '180 dias', '120 dias', '120 dias', '120 dias', 'Isento']],
      ['Cirurgias em geral (exceto bariátrica)', ['180 dias', '180 dias', 'Isento', 'Isento', 'Isento', 'Isento', 'Isento']],
      ['Cirurgia bariátrica', [...Array(6).fill('180 dias'), 'Isento']],
      ['Hemodiálise, radioterapia, quimioterapia e imunoterapia', [...Array(6).fill('180 dias'), 'Isento']],
      ['Parto a termo', ['300 dias', '300 dias', '300 dias', '300 dias', '300 dias', 'Isento', 'Isento']],
      ['Transplantes', [...Array(6).fill('180 dias'), 'Isento']],
      ['Consultas e terapias não médicas', ['180 dias', '180 dias', '90 dias', '180 dias', '180 dias', '90 dias', 'Isento']],
      ['Demais procedimentos', [...Array(6).fill('180 dias'), 'Isento']],
    ],
    notas: [
      '"Com congênere" vale para quem atende às regras de aproveitamento de carência da Bradesco (vindo de outro plano).',
      '* 30 a 199 vidas: isento se a inclusão for pedida em até 30 dias do início da vigência ou da elegibilidade; fora do prazo, carência integral.',
      'CPT de 24 meses para doença ou lesão preexistente declarada em contratos de 3 a 29 vidas.',
    ],
  },
  {
    operadora: 'Hapvida',
    titulo: 'Carências Hapvida · regra nacional',
    colunas: ['2 a 15 vidas', '16 a 29 vidas', '30 a 99 vidas'],
    itens: [
      ['Urgência e emergência', ['24 horas', '24 horas', 'Isento']],
      ['Consulta eletiva', ['24 horas', '24 horas', 'Isento']],
      ['Exames simples', ['24 horas', '24 horas', 'Isento']],
      ['Alta complexidade', ['180 dias', '180 dias', 'Isento']],
      ['Terapias', ['180 dias', '180 dias', 'Isento']],
      ['Internação', ['180 dias', '180 dias', 'Isento']],
      ['Parto', ['300 dias', '300 dias', 'Isento']],
      ['Odontológico', ['60 dias', '60 dias', 'Isento']],
      ['Exames cardiológicos', ['60 dias', '24 horas', 'Isento']],
      ['Exames oftalmológicos simples', ['60 dias', '24 horas', 'Isento']],
      ['Exames otorrino simples', ['60 dias', '24 horas', 'Isento']],
    ],
    notas: [
      'CPT (Cobertura Parcial Temporária): 730 dias (cerca de 24 meses), conforme a Lei 9.656/98.',
      'Contratos de 30 a 99 vidas: isenção de carências (tabela Salvador, contratos de 21/10/2026 a 31/12/2026).',
      'Carências de 60 dias valem apenas para empresas com até 29 vidas.',
    ],
  },
  {
    operadora: 'Seguros Unimed',
    titulo: 'Carências Seguros Unimed · regra nacional',
    colunas: ['2 a 9 vidas — Padrão', '2 a 9 vidas — Reduzido 1', '2 a 9 vidas — Reduzido 2', '10 a 29 vidas'],
    itens: [
      ['Urgência e emergência', ['24 horas', 'Isento', 'Isento', 'Isento']],
      ['Consulta eletiva', ['15 dias', 'Isento', 'Isento', 'Isento']],
      ['Exames simples', ['15 dias', 'Isento', 'Isento', 'Isento']],
      ['Terapias', ['180 dias', '180 dias', '180 dias', 'Isento']],
      ['Procedimentos ambulatoriais', ['30 dias', '30 dias', 'Isento', 'Isento']],
      ['Exames especiais', ['30 dias', '30 dias', 'Isento', 'Isento']],
      ['Internações clínicas', ['180 dias', '90 dias', 'Isento', 'Isento']],
      ['Internações cirúrgicas, psiquiátricas, obstétricas e transplantes', ['180 dias', '90 dias', 'Isento', 'Isento']],
      ['Parto a termo', ['300 dias', '300 dias', '300 dias', '300 dias']],
      ['Assistência domiciliar (prevista em contrato)', ['180 dias', '90 dias', 'Isento', 'Isento']],
      ['Doenças e lesões preexistentes (CPT)', ['24 meses', '24 meses', '24 meses', '24 meses']],
    ],
    notas: [
      'CPT (Cobertura Parcial Temporária): por 24 meses, sem cobertura para procedimentos de alta complexidade, cirurgias e leitos de alta tecnologia ligados à doença ou lesão declarada.',
      'A coluna que vale para cada contrato depende do número de vidas e das condições aprovadas pela operadora.',
    ],
  },
];
export const carenciaDe = operadora => !operadora ? null : TABELAS_CARENCIA.find(t => norm(operadora).includes(norm(t.operadora)) || norm(t.operadora).includes(norm(operadora))) || null;
