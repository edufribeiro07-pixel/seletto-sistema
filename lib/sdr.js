// SDR: carteira de contatos do anúncio e do formulário. Só regras, sem tela e sem banco.
// Fica separado da Selena (sdr_conversas) de propósito: nada daqui manda mensagem sozinho. Quem envia é a pessoa, pelo WhatsApp.
import { norm } from './format.js';

export const ETAPAS_SDR = [
  ['sem_resposta', 'Nunca respondeu', '#a3abc2'], ['incompleto', 'Cadastro incompleto', '#7f8bb8'], ['pronto', 'Pronto para cotar', '#5b67e8'],
  ['conferir', 'Conferir cotação', '#36a9bd'], ['cotacao', 'Cotação enviada', '#9a63dd'], ['negociacao', 'Em negociação', '#e9a52b'],
  ['fechado', 'Cliente fechado', '#1f9d5b'], ['depois', 'Retomar depois', '#c58b5a'], ['perdido', 'Sem interesse', '#d3d7e3'],
];
export const etapaNome = k => (ETAPAS_SDR.find(e => e[0] === k) || [, k])[1];
export const TEMPERATURAS = ['Quente', 'Morno', 'Frio'];
const DO_ARQUIVO = { 'Nunca respondeu': 'sem_resposta', 'Cadastro incompleto': 'incompleto', 'Pronto, sem cotação registrada': 'pronto', 'Atendido, conferir cotação': 'conferir', 'Cotação enviada, sem retorno': 'cotacao', 'Em negociação': 'negociacao', 'Cliente fechado': 'fechado', 'Agora não, retomar': 'depois', 'Sem interesse': 'perdido' };
const FINAIS = ['fechado', 'perdido'];
export const encerrado = c => FINAIS.includes(c.etapa);

export const isoLocal = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const maisDias = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return isoLocal(x); };
const diasDesde = (iso, d = new Date()) => iso ? Math.max(0, Math.round((Date.parse(isoLocal(d)) - Date.parse(isoLocal(new Date(iso)))) / 864e5)) : null;
export const haQuanto = (iso, d) => { const n = diasDesde(iso, d); return n == null ? 'sem data' : n === 0 ? 'hoje' : n === 1 ? 'ontem' : n < 60 ? `há ${n} dias` : `há ${Math.round(n / 30)} meses`; };

export const nomeDe = c => c.ficha?.nome || telTxt(c.telefone);
export const telTxt = t => { const d = String(t || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''); return d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d; };
export const faltaNaFicha = (f = {}) => [!f.nome && 'nome', !f.vidas && 'vidas', !f.idades?.length && 'idades', !f.cnpj && 'CNPJ'].filter(Boolean);

// uma linha do arquivo de contatos -> contato do sistema. Devolve null se o telefone não servir.
export function doArquivo(x) {
  const telefone = String(x?.telefone || '').replace(/\D/g, '');
  if (!/^\d{10,15}$/.test(telefone)) return null;
  const { ficha = {}, etapa, temperatura, nota } = x, dados = {};
  for (const k of ['origem', 'anuncio', 'proximo_passo', 'mensagem_sugerida', 'recebeu_cotacao', 'data_cotacao', 'menor_valor_cotado', 'planos_cotados', 'objecoes', 'primeiro_contato', 'ultimo_contato', 'ultima_msg_cliente', 'ultima_fala']) dados[k] = x[k] ?? null;
  return {
    telefone, etapa: DO_ARQUIVO[etapa] || (ETAPAS_SDR.some(e => e[0] === etapa) ? etapa : 'incompleto'),
    temperatura: TEMPERATURAS.includes(temperatura) ? temperatura : 'Frio', nota: Math.min(100, Math.max(0, Number(nota) || 0)), proximoContato: null, historico: [],
    ficha: { nome: ficha.nome || '', cnpj: ficha.cnpj || '', vidas: ficha.vidas || null, idades: Array.isArray(ficha.idades) ? ficha.idades : [], plano_atual: ficha.plano_atual || '', hospitais: Array.isArray(ficha.hospitais) ? ficha.hospitais : [] }, dados,
  };
}
export function lerArquivo(texto) {
  let j; try { j = JSON.parse(texto); } catch { throw new Error('Este arquivo não é a lista de contatos (contatos-para-o-sistema.json).'); }
  const l = (Array.isArray(j) ? j : j?.contatos) || [], vistos = new Set(), ok = [];
  for (const x of l) { const c = doArquivo(x); if (c && !vistos.has(c.telefone)) { vistos.add(c.telefone); ok.push(c); } }
  if (!ok.length) throw new Error('Não encontrei nenhum contato neste arquivo.');
  return ok;
}

export const recebeuCotacao = c => c.dados?.recebeu_cotacao === 'Sim';
export const tentativas = c => { let n = 0; for (const h of [...(c.historico || [])].reverse()) { if (h.tipo === 'respondeu') break; if (h.tipo === 'sem_retorno') n++; } return n; };

// ---------- fila do dia ----------
// 1º quem tem retorno marcado para hoje ou atrasado; 2º quem ainda não foi trabalhado aqui, do mais promissor para o menos.
// Entra só o que cabe na meta do dia; o resto fica na espera e entra amanhã.
export const META_PADRAO = 20;
const ehContato = h => !['nota', 'etapa'].includes(h.tipo);
export const faladosEm = (l, d = new Date()) => l.filter(c => (c.historico || []).some(h => ehContato(h) && isoLocal(new Date(h.em)) === isoLocal(d))).length;
export function filaDoDia(l, d = new Date(), meta = Infinity) {
  const hoje = isoLocal(d);
  const marcados = l.filter(c => !encerrado(c) && c.proximoContato && c.proximoContato <= hoje).sort((a, b) => a.proximoContato.localeCompare(b.proximoContato) || b.nota - a.nota);
  const novos = l.filter(c => !encerrado(c) && !c.proximoContato && c.etapa !== 'depois' && c.temperatura !== 'Frio').sort((a, b) => b.nota - a.nota);
  const vagas = Math.max(0, meta - faladosEm(l, d) - marcados.length);
  return { marcados, novos: novos.slice(0, vagas), espera: Math.max(0, novos.length - vagas) };
}
export function porQue(c, d = new Date()) {
  const o = c.dados?.objecoes || [], hoje = isoLocal(d);
  if (c.proximoContato && c.proximoContato <= hoje) return c.proximoContato === hoje ? 'Retorno combinado para hoje' : 'Retorno atrasado';
  if (c.etapa === 'pronto') return 'Passou todos os dados e não há cotação registrada';
  if (c.etapa === 'conferir') return 'Já foi atendido; confira se a cotação saiu';
  if (c.etapa === 'negociacao') return o.length ? `Conversou depois da cotação. Travou em: ${o[0].toLowerCase()}` : 'Conversou depois da cotação e parou';
  if (c.etapa === 'cotacao') return 'Recebeu a cotação e não respondeu mais';
  if (c.etapa === 'incompleto') { const f = faltaNaFicha(c.ficha); return f.length ? `Falta só: ${f.join(', ')}` : 'Ficha completa, pronta para cotar'; }
  if (c.etapa === 'sem_resposta') return 'Chamou no anúncio e nunca respondeu';
  if (c.etapa === 'depois') return 'Pediu para retomar em outro momento';
  return etapaNome(c.etapa);
}

// ---------- registrar o que aconteceu ----------
export const RESULTADOS = [
  ['respondeu', 'Respondeu'], ['sem_retorno', 'Não respondeu'], ['cotacao', 'Mandei a cotação'], ['depois', 'Pediu para depois'], ['fechado', 'Fechou'], ['perdido', 'Sem interesse'],
];
export const resultadoNome = k => (RESULTADOS.find(r => r[0] === k) || [, k === 'nota' ? 'Anotação' : k === 'etapa' ? 'Mudança de etapa' : k])[1];
const CADENCIA = [2, 4, 7]; // dias até a próxima tentativa de quem não responde; depois da 4ª, descansa 30 dias
export function registrar(c, tipo, { nota = '', data = '', quem = '', motivo = '', agora = new Date() } = {}) {
  const n = { ...c, dados: { ...c.dados }, historico: [...(c.historico || []), { em: agora.toISOString(), tipo, nota: [motivo, nota.trim()].filter(Boolean).join('. '), quem }] };
  if (motivo) n.dados.motivo_perda = motivo;
  if (tipo === 'nota') return data ? { ...n, proximoContato: data } : n;
  let dias = 2;
  if (tipo === 'respondeu') { if (['cotacao', 'conferir', 'depois'].includes(c.etapa) && recebeuCotacao(c)) n.etapa = 'negociacao'; else if (['sem_resposta', 'depois'].includes(c.etapa)) n.etapa = faltaNaFicha(c.ficha).length ? 'incompleto' : 'pronto'; if (n.temperatura === 'Frio') n.temperatura = 'Morno'; }
  if (tipo === 'sem_retorno') { const t = tentativas(n); if (t > CADENCIA.length) { n.etapa = 'depois'; dias = 30; } else dias = CADENCIA[t - 1]; }
  if (tipo === 'cotacao') { if (c.etapa !== 'negociacao') n.etapa = 'cotacao'; n.dados.recebeu_cotacao = 'Sim'; n.dados.data_cotacao = agora.toISOString(); }
  if (tipo === 'depois') { n.etapa = 'depois'; dias = 15; }
  if (FINAIS.includes(tipo)) { n.etapa = tipo; n.proximoContato = null; return n; }
  n.proximoContato = data || maisDias(dias, agora);
  return n;
}
export function mudarEtapa(c, etapa, quem = '', agora = new Date()) {
  if (etapa === c.etapa) return c;
  return { ...c, etapa, proximoContato: FINAIS.includes(etapa) ? null : c.proximoContato, historico: [...(c.historico || []), { em: agora.toISOString(), tipo: 'etapa', nota: `${etapaNome(c.etapa)} → ${etapaNome(etapa)}`, quem }] };
}

// ---------- mensagem para abrir no WhatsApp ----------
export function mensagemPara(c) {
  if (encerrado(c) && c.etapa === 'perdido') return '';
  const feitos = (c.historico || []).filter(h => !['nota', 'etapa'].includes(h.tipo)), oi = c.ficha?.nome ? `Oi, ${c.ficha.nome.split(' ')[0]}! ` : 'Oi! ';
  if (!feitos.length && c.dados?.mensagem_sugerida) return c.dados.mensagem_sugerida;
  const t = tentativas(c), falta = faltaNaFicha(c.ficha);
  if (c.etapa === 'fechado') return `${oi}Aqui é o Eduardo, da Seletto. Passando para saber se está tudo certo com o plano. Precisando de boleto, carteirinha ou incluir alguém, é só me chamar.`;
  if (t >= 3) return `${oi}Aqui é o Eduardo, da Seletto. Não quero te incomodar, então essa é a minha última mensagem por enquanto. Se quiser retomar o plano de saúde, é só me responder aqui.`;
  if (c.etapa === 'depois') return `${oi}Aqui é o Eduardo, da Seletto. Você tinha me pedido para falar mais para frente. Ainda faz sentido olhar o plano de saúde? Eu atualizo a cotação para você.`;
  if (c.etapa === 'cotacao' || c.etapa === 'negociacao') return t ? `${oi}Eduardo, da Seletto. Conseguiu olhar a cotação? Se o que pesou foi valor, hospital ou carência, me diz que eu procuro outra composição.` : `${oi}Aqui é o Eduardo, da Seletto. Ficou alguma dúvida na cotação que eu possa te explicar?`;
  if (falta.length) return `${oi}Aqui é o Eduardo, da Seletto. Para eu montar a sua cotação do plano de saúde, me passa só: ${falta.map(f => f === 'vidas' ? 'quantas pessoas vão entrar' : f === 'idades' ? 'a idade de cada uma' : f === 'CNPJ' ? 'o número do CNPJ ou MEI, se tiver' : 'o seu nome').join(', ')}?`;
  return `${oi}Aqui é o Eduardo, da Seletto. Já estou com os seus dados. Posso te mandar as opções de plano de saúde por aqui?`;
}

// ---------- números ----------
export function numeros(l) {
  const resp = l.filter(c => c.etapa !== 'sem_resposta'), cot = l.filter(recebeuCotacao), neg = l.filter(c => c.etapa === 'negociacao' || c.etapa === 'fechado'), fec = l.filter(c => c.etapa === 'fechado');
  const funil = [['Chegaram', l.length], ['Responderam', resp.length], ['Receberam cotação', cot.length], ['Negociaram', neg.length], ['Fecharam', fec.length]];
  // onde mais gente para no caminho
  const perdas = funil.slice(1).map(([t, n], i) => ({ de: funil[i][0], para: t, n: funil[i][1] - n })), vaza = perdas.reduce((a, b) => b.n > a.n ? b : a, perdas[0]);
  return { total: l.length, funil, vaza };
}
// trabalho feito nos últimos dias, contado pelos registros da equipe
export function atividade(l, dias = 7, d = new Date()) {
  const de = maisDias(1 - dias, d), h = l.flatMap(c => c.historico || []).filter(x => ehContato(x) && isoLocal(new Date(x.em)) >= de), n = t => h.filter(x => x.tipo === t).length;
  return { feitos: h.length, respondeu: h.length - n('sem_retorno'), cotacao: n('cotacao'), fechado: n('fechado') };
}
export function porMotivo(l) { const m = {}; for (const c of l) if (c.etapa === 'perdido' && c.dados?.motivo_perda) m[c.dados.motivo_perda] = (m[c.dados.motivo_perda] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]); }
export function porAnuncio(l) {
  const m = new Map();
  for (const c of l) { const k = c.dados?.anuncio || (c.dados?.origem === 'Formulário' ? 'Formulário' : 'Anúncio sem código'); const x = m.get(k) || { k, n: 0, resp: 0, cot: 0, neg: 0, fec: 0 }; x.n++; if (c.etapa !== 'sem_resposta') x.resp++; if (recebeuCotacao(c)) x.cot++; if (c.etapa === 'negociacao') x.neg++; if (c.etapa === 'fechado') x.fec++; m.set(k, x); }
  return [...m.values()].sort((a, b) => b.n - a.n);
}
export function porObjecao(l) { const m = {}; for (const c of l) for (const o of c.dados?.objecoes || []) m[o] = (m[o] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]); }

export function filtrar(l, { busca = '', etapa = '', temp = '', cot = '', obj = '' }) {
  const n = norm(busca), dig = busca.replace(/\D/g, '');
  return l.filter(c => (!etapa || c.etapa === etapa) && (!temp || c.temperatura === temp) && (!obj || c.dados?.objecoes?.includes(obj)) && (!cot || (cot === 'sim') === recebeuCotacao(c))
    && (!n || norm(`${c.ficha?.nome} ${c.ficha?.plano_atual} ${(c.ficha?.hospitais || []).join(' ')} ${(c.dados?.planos_cotados || []).join(' ')}`).includes(n) || (dig.length >= 4 && (c.telefone.includes(dig) || String(c.ficha?.cnpj || '').includes(dig)))));
}
