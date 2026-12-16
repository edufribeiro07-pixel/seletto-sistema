// Decide se o nome do perfil do WhatsApp parece nome de pessoa.
// Perfis como "Deus acima de tudo" ou "💘" não podem virar o nome do cliente.

const PALAVRAS_FRASE = [
  'deus', 'jesus', 'cristo', 'senhor', 'senhora de', 'fe', 'fé', 'vida', 'amor', 'nunca', 'desista', 'abencoad', 'abençoad',
  'gratidao', 'gratidão', 'gloria', 'glória', 'vitoria', 'vitória', 'paz', 'familia', 'família', 'tudo', 'novo', 'acima',
  'fiel', 'sempre', 'feliz', 'luz', 'graca', 'graça', 'milagre', 'oficial', 'loja', 'store', 'ltda', 'me ', 'eireli',
  'imoveis', 'imóveis', 'servicos', 'serviços', 'comercio', 'comércio', 'empresa', 'boutique', 'studio', 'estudio',
];
const TITULOS = /^(dra?\.?|sr\.?|sra\.?|prof\.?|pr\.?|pra\.?)$/i;

export function nomeDoPerfil(perfil) {
  if (!perfil) return null;
  const limpo = String(perfil)
    .normalize('NFC')
    .replace(/[^\p{L}\s.'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!limpo) return null;
  const baixo = ` ${limpo.toLowerCase()} `;
  if (PALAVRAS_FRASE.some((p) => baixo.includes(` ${p}`))) return null;
  const palavras = limpo.split(' ').filter((p) => !TITULOS.test(p));
  if (!palavras.length || palavras.length > 4) return null;
  const primeiro = palavras[0];
  if (primeiro.length < 2 || primeiro.length > 20 || /^\p{L}\.?$/u.test(primeiro)) return null;
  // Nome de pessoa: letras, e não tudo minúsculo junto com mais palavras de frase.
  if (!/^[\p{L}'-]+$/u.test(primeiro)) return null;
  return primeiro[0].toUpperCase() + primeiro.slice(1).toLowerCase();
}
