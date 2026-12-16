// Ficha do lead que o agente preenche durante a conversa. O resumo para o Eduardo
// sai daqui, e não do texto da IA, para que vidas, idades e hospitais nunca saiam trocados.
import { formatarCnpj } from './cnpj.js';

export const FICHA_VAZIA = {
  nome: null,
  cnpj: null,
  cnpj_info: null,
  sem_cnpj: false,
  nao_quis_cnpj: false,
  formacao: null,
  sem_formacao: false,
  vidas: null,
  idades: [],
  plano_atual: null,
  tempo_plano: null,
  hospitais: [],
  acomodacao: null,
  coparticipacao: null,
  observacoes: [],
};

const lista = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]);

// Junta o que a IA mandou com o que já estava na ficha. Listas são substituídas
// (o cliente pode corrigir "agora são 3 vidas"), observações se acumulam.
export function atualizarFicha(atual, novo = {}) {
  const f = { ...FICHA_VAZIA, ...atual };
  for (const campo of ['nome', 'formacao', 'plano_atual', 'tempo_plano', 'acomodacao', 'coparticipacao']) {
    if (typeof novo[campo] === 'string' && novo[campo].trim()) f[campo] = novo[campo].trim();
  }
  if (novo.cnpj) f.cnpj = String(novo.cnpj).replace(/\D/g, '') || f.cnpj;
  for (const campo of ['sem_cnpj', 'nao_quis_cnpj', 'sem_formacao']) if (typeof novo[campo] === 'boolean') f[campo] = novo[campo];
  if (Array.isArray(novo.idades)) {
    f.idades = novo.idades.map(Number).filter((n) => Number.isFinite(n) && n >= 0 && n < 120);
  }
  if (Number.isInteger(novo.vidas) && novo.vidas > 0) f.vidas = novo.vidas;
  if (f.idades.length > (f.vidas ?? 0)) f.vidas = f.idades.length;
  if (Array.isArray(novo.hospitais)) f.hospitais = novo.hospitais.map((h) => String(h).trim()).filter(Boolean);
  if (novo.observacao) f.observacoes = [...lista(f.observacoes), String(novo.observacao).trim()];
  return f;
}

export const fichaCompleta = (f) => Boolean((f.cnpj || f.sem_cnpj || f.nao_quis_cnpj) && f.vidas && f.idades.length >= f.vidas);

// Dados principais que ainda faltam para a cotação. nomeConhecido: o nome do perfil parece nome de pessoa.
export function faltando(f, { nomeConhecido = false } = {}) {
  const falta = [];
  if (!f.nome && !nomeConhecido) falta.push('nome');
  if (!f.cnpj && !f.sem_cnpj && !f.nao_quis_cnpj) falta.push('cnpj');
  if (f.sem_cnpj && !f.formacao && !f.sem_formacao) falta.push('formacao');
  if (!f.vidas) falta.push('vidas');
  if (!f.idades.length || (f.vidas && f.idades.length < f.vidas)) falta.push('idades');
  return falta;
}

const anos = (n) => (n === 0 ? 'menos de 1 ano' : `${n} ${n === 1 ? 'ano' : 'anos'}`);

// Resumo que o cliente vê no fim (para confirmar) e que o Eduardo recebe.
export function resumoFicha(f, { telefone, perfil } = {}) {
  const linhas = [];
  linhas.push(`Nome: ${f.nome || perfil || 'não informado'}`);
  if (telefone) linhas.push(`Telefone: ${telefone}`);
  if (f.cnpj) {
    const i = f.cnpj_info;
    let extra = '';
    if (i?.valido === false) extra = ' (CNPJ inválido)';
    else if (i?.encontrado) extra = `${i.mei ? ' · MEI' : ''}${i.meses_aberto != null ? ` · aberto há ${i.meses_aberto} ${i.meses_aberto === 1 ? 'mês' : 'meses'}` : ''}${i.menos_de_6_meses ? ' ⚠️ menos de 6 meses (Bradesco e SulAmérica não aceitam)' : ''}`;
    linhas.push(`CNPJ: ${formatarCnpj(f.cnpj)}${extra}`);
  } else {
    linhas.push(`CNPJ: ${f.sem_cnpj ? 'não tem CNPJ nem MEI' : f.nao_quis_cnpj ? 'preferiu não informar agora' : 'não informado'}`);
  }
  if (f.sem_cnpj) {
    linhas.push(`Formação/profissão: ${f.formacao || (f.sem_formacao ? 'não tem' : 'não informado')}`);
    linhas.push(`Caminho: ${f.formacao ? 'coletivo por adesão' : f.sem_formacao ? 'individual (Hapvida)' : 'a definir'}`);
  }
  linhas.push(`Vidas: ${f.vidas ?? 'não informado'}`);
  linhas.push(`Idades: ${f.idades.length ? f.idades.map(anos).join(', ') : 'não informado'}`);
  if (f.plano_atual) linhas.push(`Plano atual: ${f.plano_atual}${f.tempo_plano ? ` (${f.tempo_plano})` : ''}`);
  if (f.hospitais.length) linhas.push(`Hospitais: ${f.hospitais.join(', ')}`);
  if (f.acomodacao) linhas.push(`Acomodação: ${f.acomodacao}`);
  if (f.coparticipacao) linhas.push(`Coparticipação: ${f.coparticipacao}`);
  if (f.observacoes?.length) linhas.push(`Observações: ${f.observacoes.join('; ')}`);
  return linhas.join('\n');
}
