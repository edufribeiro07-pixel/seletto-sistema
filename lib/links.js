// Links oficiais de cada operadora (fonte: páginas de pós-venda da Seletto no proteger.vc)
import { norm } from './format.js';

export const LINKS_OPERADORAS = {
  'SulAmérica': {
    posVenda: 'https://proteger.vc/pos-venda/s8qrslt51pkeb6x6p9jo8fg3?corretor=eduardo-fontes&nome=edu',
    rede: 'https://portal.sulamericaseguros.com.br/rede-credenciada',
    boleto: 'https://portal.sulamericaseguros.com.br/pagamentos/#/',
    android: 'https://play.google.com/store/apps/details?id=br.com.sulamerica.sam.saude',
    ios: 'https://apps.apple.com/br/app/sulam%C3%A9rica-sa%C3%BAde/id492556516',
    site: 'https://www.sulamerica.com.br/',
  },
  'Seguros Unimed': {
    posVenda: 'https://proteger.vc/pos-venda/mzdqamloz6uguulc232yvwhr?corretor=eduardo-fontes&nome=edu',
    rede: 'https://www.segurosunimed.com.br/guia-medico/',
    boleto: 'https://portalpf.segurosunimed.com.br/segunda-via-boleto',
    android: 'https://play.google.com/store/apps/details?id=br.com.segurosunimed.reembolsodigital',
    ios: 'https://apps.apple.com/br/app/seguros-unimed-super-app/id1448366502',
    site: 'https://www.segurosunimed.com.br/',
  },
  'Hapvida': {
    posVenda: 'https://proteger.vc/pos-venda/qjrew612211kri0nlnu4fydh?corretor=eduardo-fontes&nome=edu',
    rede: 'https://www.hapvida.com.br/site/rede-exclusiva',
    boleto: 'https://www2.hapvida.com.br/segunda-via-de-boletos',
    android: 'https://play.google.com/store/apps/details?id=br.com.hapvida.hapvida&hl=pt_BR',
    ios: 'https://apps.apple.com/br/app/haplicativo/id1550782810',
    site: 'https://www.hapvida.com.br/',
  },
  'Bradesco Saúde': {
    posVenda: 'https://proteger.vc/pos-venda/aw6u1rq8rfnyl5d2sy54t51a?corretor=eduardo-fontes&nome=edu',
    rede: 'https://www.bradescoseguros.com.br/clientes/produtos/plano-saude/consulta-de-rede-referenciada',
    boleto: 'https://www.bradescoseguros.com.br/clientes/servicos/central-segunda-via-boleto',
    android: 'https://play.google.com/store/apps/details?id=br.com.bradseg.segurobradescosaude',
    ios: 'https://apps.apple.com/br/app/bradesco-sa%C3%BAde/id432088616',
    site: 'https://www.bradescoseguros.com.br/clientes/produtos/plano-saude',
  },
  'Amil': {
    posVenda: 'https://proteger.vc/pos-venda/gb1acmp442c25u9n7fxp8syu?corretor=eduardo-fontes&nome=edu',
    rede: 'https://www.amil.com.br/institucional/#/servicos/saude/rede-credenciada/amil/busca-avancada',
    boleto: 'https://www.amil.com.br/beneficiario/#/boletos',
    android: 'https://play.google.com/store/apps/details?id=br.com.amil.beneficiarios',
    site: 'https://www.amil.com.br',
  },
};

export function linksDe(operadora) {
  const n = norm(operadora);
  if (!n) return null;
  const k = Object.keys(LINKS_OPERADORAS).find(k => n.includes(norm(k).split(' ')[0]) || norm(k).includes(n));
  return k ? LINKS_OPERADORAS[k] : null;
}
