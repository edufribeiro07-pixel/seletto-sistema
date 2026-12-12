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
];

// tabela e coluna de um plano, se houver
export function copartDe(o) {
  const t = TABELAS_COPART.find(t => norm(o.operadora).includes(norm(t.operadora)) || norm(t.operadora).includes(norm(o.operadora)));
  if (!t || !o.operadora) return null;
  const n = norm(o.nome + ' ' + (o.produtoKoter || ''));
  // a coluna mais específica primeiro (Especial Mais antes de Especial)
  const cols = t.colunas.map((c, i) => ({ ...c, i })).sort((a, b) => Math.max(...b.produtos.map(x => x.length)) - Math.max(...a.produtos.map(x => x.length)));
  const c = cols.find(c => c.produtos.some(x => n.includes(norm(x))));
  return c ? { tabela: t, col: c.i } : null;
}
