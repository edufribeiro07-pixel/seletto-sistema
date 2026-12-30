// Acesso aos dados. Com Supabase configurado, usa o banco; sem ele, guarda no navegador (modo demonstração).
import { supabase, MODO_DEMO } from './supabase.js';
import { CATALOGO_INICIAL } from './catalogo-inicial.js';

export const STATUS = [
  ['enviada', 'Enviada'], ['negociacao', 'Em negociação'], ['aguardando_cnpj', 'Aguardando CNPJ'], ['fechada', 'Fechada'], ['perdida', 'Perdida'],
];
// por que a cotação foi perdida (aparece no relatório de vendas)
export const MOTIVOS_PERDA = ['Preço', 'Rede credenciada', 'Carências', 'Fechou com outro corretor', 'Ficou no plano atual', 'Desistiu ou parou de responder', 'Não foi aceito pela operadora', 'Outro'];
export const statusNome = s => (STATUS.find(x => x[0] === s) || [, s])[1];

const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('seletto:' + k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem('seletto:' + k, JSON.stringify(v)) };
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const err = e => { if (e) throw new Error(e.message || String(e)); };

// ---------- produtos ----------
export async function listarProdutos() {
  if (MODO_DEMO) return LS.get('produtos', null) ?? (LS.set('produtos', CATALOGO_INICIAL), CATALOGO_INICIAL);
  const { data, error } = await supabase().from('produtos').select('*').order('operadora').order('nome'); err(error);
  return data.map(fromDbProd);
}
export async function salvarProduto(p) {
  if (MODO_DEMO) { const l = await listarProdutos(); const id = p.id || uid(); const n = { ...p, id }; LS.set('produtos', l.some(x => x.id === id) ? l.map(x => x.id === id ? n : x) : [...l, n]); return n; }
  const row = toDbProd(p); if (!row.id) delete row.id;
  const { data, error } = await supabase().from('produtos').upsert(row).select().single(); err(error); return fromDbProd(data);
}
export async function excluirProduto(id) {
  if (MODO_DEMO) { LS.set('produtos', (await listarProdutos()).filter(x => x.id !== id)); return; }
  const { error } = await supabase().from('produtos').delete().eq('id', id); err(error);
}
const fromDbProd = r => ({ id: r.id, nome: r.nome, operadora: r.operadora, abrangencia: r.abrangencia, apelidos: r.apelidos || [], rede: r.rede || [], diferencial: r.diferencial || '', curto: r.curto || '', cnpjMinMeses: r.cnpj_min_meses || 0, ativo: r.ativo !== false, conferir: !!r.conferir });
const toDbProd = p => ({ id: p.id, nome: p.nome, operadora: p.operadora, abrangencia: p.abrangencia, apelidos: p.apelidos || [], rede: p.rede || [], diferencial: p.diferencial || '', curto: p.curto || '', cnpj_min_meses: p.cnpjMinMeses || 0, ativo: p.ativo !== false, conferir: !!p.conferir });

// ---------- cotações ----------
const fromDbCot = r => ({ id: r.id, numero: r.numero, criadaEm: r.created_at, criadoPor: r.criado_por || null, status: r.status, perfil: r.perfil || {}, cfg: r.cfg || {}, opcoes: r.opcoes || [], destaque: r.destaque, koter: r.koter || {}, valorFechado: r.valor_fechado, produtoFechado: r.produto_fechado, observacao: r.observacao || '', acomp: r.acompanhamento || {} });
const toDbCot = c => ({ ...(c.acomp ? { acompanhamento: c.acomp } : {}), status: c.status, perfil: c.perfil, cfg: c.cfg, opcoes: c.opcoes, destaque: c.destaque, koter: c.koter, valor_fechado: c.valorFechado ?? null, produto_fechado: c.produtoFechado ?? null, observacao: c.observacao || '' });
export const numeroTxt = n => 'SL-' + String(n).padStart(4, '0');

export async function listarCotacoes() {
  if (MODO_DEMO) return LS.get('cotacoes', []).sort((a, b) => b.numero - a.numero);
  const { data, error } = await supabase().from('cotacoes').select('*').order('numero', { ascending: false }).limit(500); err(error);
  return data.map(fromDbCot);
}
export async function lerCotacao(id) {
  if (MODO_DEMO) return LS.get('cotacoes', []).find(c => c.id === id) || null;
  const { data, error } = await supabase().from('cotacoes').select('*').eq('id', id).maybeSingle(); err(error);
  return data && fromDbCot(data);
}
export async function criarCotacao(c) {
  if (MODO_DEMO) {
    const l = LS.get('cotacoes', []), numero = Math.max(1000, ...l.map(x => x.numero)) + 1;
    const n = { ...c, id: uid(), numero, criadaEm: new Date().toISOString(), status: c.status || 'enviada' }; LS.set('cotacoes', [...l, n]); return n;
  }
  const { data, error } = await supabase().from('cotacoes').insert({ ...toDbCot({ status: 'enviada', ...c }) }).select().single(); err(error);
  return fromDbCot(data);
}
// guarda quando a venda foi fechada (para os números do mês contarem pela data do fechamento)
export function comDataFechamento(atual, patch) {
  if (!patch.status || patch.status === atual.status) return patch;
  const acomp = { ...(atual.acomp || {}), ...(patch.acomp || {}) };
  acomp.fechadaEm = patch.status === 'fechada' ? new Date().toISOString() : null;
  return { ...patch, acomp };
}
export async function atualizarCotacao(id, patch) {
  if (MODO_DEMO) { const l = LS.get('cotacoes', []); const i = l.findIndex(x => x.id === id); l[i] = { ...l[i], ...comDataFechamento(l[i], patch) }; LS.set('cotacoes', l); return l[i]; }
  const atual = await lerCotacao(id);
  if (!atual) throw new Error('Cotação não encontrada.');
  patch = comDataFechamento(atual, patch);
  // junta com o acompanhamento que já está no banco (não perde contatos registrados em outra tela)
  if (patch.acomp) patch = { ...patch, acomp: { ...(atual.acomp || {}), ...patch.acomp } };
  let row = toDbCot({ ...atual, ...patch });
  let { data, error } = await supabase().from('cotacoes').update(row).eq('id', id).select().single();
  if (error && /acompanhamento/.test(error.message)) { delete row.acompanhamento; ({ data, error } = await supabase().from('cotacoes').update(row).eq('id', id).select().single()); if (!error && patch.acomp) throw new Error('Falta atualizar o banco (migração 002) para salvar o acompanhamento.'); }
  err(error);
  return fromDbCot(data);
}
export async function excluirCotacao(id) {
  if (MODO_DEMO) { LS.set('cotacoes', LS.get('cotacoes', []).filter(x => x.id !== id)); return; }
  const { error } = await supabase().from('cotacoes').delete().eq('id', id); err(error);
}

// ---------- login ----------
export async function entrar(email, senha) {
  if (MODO_DEMO) return;
  const { error } = await supabase().auth.signInWithPassword({ email, password: senha }); err(error);
}
export async function sair() { if (!MODO_DEMO) await supabase().auth.signOut(); }
export async function esqueciSenha(email) {
  if (MODO_DEMO) return;
  const { error } = await supabase().auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/nova-senha' }); err(error);
}
export async function novaSenha(senha) { const { error } = await supabase().auth.updateUser({ password: senha }); err(error); }
export async function usuarioAtual() {
  if (MODO_DEMO) return { email: 'demonstracao' };
  const { data, error } = await supabase().auth.getUser();
  if (error?.name === 'AuthRetryableFetchError') throw new Error('Sem conexão com o servidor.'); // queda de internet não é logout
  return data.user;
}

// ---------- níveis de acesso ----------
// admin: tudo. comercial: cotações, acompanhamento, produtos e tabelas (sem o financeiro).
export const PAPEIS = [['admin', 'Administrador'], ['comercial', 'Comercial']];
export const papelNome = p => (PAPEIS.find(x => x[0] === p) || [, p])[1];
export async function meuAcesso(u) {
  if (MODO_DEMO) return { id: 'demo', email: 'demonstracao', nome: 'Demonstração', papel: 'admin' };
  u ??= await usuarioAtual(); if (!u) return null;
  const { data, error } = await supabase().from('acessos').select('nome, papel').eq('user_id', u.id).maybeSingle();
  if (error && !error.code) throw new Error('Sem conexão com o servidor.');
  // banco ainda sem a migração 004: todos continuam com acesso total, como antes
  if (error) return { id: u.id, email: u.email, nome: '', papel: 'admin', semMigracao: true };
  return { id: u.id, email: u.email, nome: data?.nome || '', papel: data?.papel || 'comercial' };
}
export async function nomesEquipe() {
  if (MODO_DEMO) return {};
  const { data, error } = await supabase().from('acessos').select('user_id, nome');
  return error ? {} : Object.fromEntries(data.filter(x => x.nome).map(x => [x.user_id, x.nome]));
}
// contato que vai no rodapé do PDF (nome completo, cargo e WhatsApp de quem fez a cotação)
export async function contatosEquipe() {
  if (MODO_DEMO) return {};
  const { data, error } = await supabase().from('acessos').select('user_id, nome_completo, cargo, whatsapp');
  return error ? {} : Object.fromEntries(data.map(x => [x.user_id, { nomeCompleto: x.nome_completo || '', cargo: x.cargo || '', whatsapp: x.whatsapp || '' }]));
}
export async function salvarContato(id, { nomeCompleto, cargo, whatsapp }) {
  if (MODO_DEMO) return;
  const { error } = await supabase().rpc('salvar_contato', { alvo: id, novo_nome_completo: nomeCompleto || '', novo_cargo: cargo || '', novo_whatsapp: String(whatsapp || '').replace(/\D/g, '') });
  if (error) throw new Error(/could not find|does not exist|schema cache/i.test(error.message) ? 'Falta atualizar o banco (migração 005).' : error.message);
}
export async function listarUsuarios() {
  if (MODO_DEMO) return [{ id: 'demo', email: 'demonstracao', nome: 'Demonstração', papel: 'admin', ultimoAcesso: null }];
  const { data, error } = await supabase().rpc('listar_usuarios');
  if (error) throw new Error(/could not find|does not exist|schema cache/i.test(error.message) ? 'Falta atualizar o banco (migração 004 dos acessos).' : error.message);
  return data.map(x => ({ id: x.user_id, email: x.email, nome: x.nome, papel: x.papel, ultimoAcesso: x.ultimo_acesso }));
}
export async function definirAcesso(id, papel, nome) {
  if (MODO_DEMO) return;
  const { error } = await supabase().rpc('definir_acesso', { alvo: id, novo_papel: papel, novo_nome: nome ?? null }); err(error);
}

// ---------- financeiro (contratos, despesas e configurações) ----------
// Cada linha guarda os campos num jsonb "dados", para o administrador poder mudar tudo sem migração nova.
const FALTA_FIN = 'Falta atualizar o banco (migração 003 do financeiro).';
const errFin = e => { if (e) throw new Error(/does not exist|schema cache/.test(e.message) ? FALTA_FIN : e.message); };
async function listarJ(t) {
  if (MODO_DEMO) return LS.get(t, []);
  const { data, error } = await supabase().from(t).select('*').order('created_at'); errFin(error);
  return data.map(r => ({ ...r.dados, id: r.id, criadoEm: r.created_at }));
}
async function salvarJ(t, o) {
  const { id, criadoEm, ...dados } = o;
  if (MODO_DEMO) { const l = LS.get(t, []), nid = id || uid(), n = { ...o, id: nid, criadoEm: criadoEm || new Date().toISOString() }; LS.set(t, l.some(x => x.id === nid) ? l.map(x => x.id === nid ? n : x) : [...l, n]); return n; }
  const row = id ? { id, dados } : { dados };
  const { data, error } = await supabase().from(t).upsert(row).select().single(); errFin(error);
  return { ...data.dados, id: data.id, criadoEm: data.created_at };
}
async function excluirJ(t, id) {
  if (MODO_DEMO) { LS.set(t, LS.get(t, []).filter(x => x.id !== id)); return; }
  const { error } = await supabase().from(t).delete().eq('id', id); errFin(error);
}
// corrige registros antigos em que "vidas" foi salvo como objeto
const normCont = c => { const v = c.vidas && typeof c.vidas === 'object' ? (Number(c.vidas.total) || null) : c.vidas; return { ...c, vidas: v ?? (c.beneficiarios?.length || null), empresa: String(c.empresa ?? '') }; };
export const listarContratos = async () => (await listarJ('contratos')).map(normCont);
export const salvarContrato = c => salvarJ('contratos', c);
export const excluirContrato = id => excluirJ('contratos', id);
export async function lerContrato(id) { return (await listarContratos()).find(c => c.id === id) || null; }
export const listarDespesas = () => listarJ('despesas');
export const salvarDespesa = d => salvarJ('despesas', d);
export const excluirDespesa = id => excluirJ('despesas', id);
export async function lerConfigFin() {
  if (MODO_DEMO) return LS.get('config-fin', null);
  const { data, error } = await supabase().from('config').select('valor').eq('chave', 'financeiro').maybeSingle(); errFin(error);
  return data?.valor || null;
}
export async function salvarConfigFin(v) {
  if (MODO_DEMO) { LS.set('config-fin', v); return v; }
  const { error } = await supabase().from('config').upsert({ chave: 'financeiro', valor: v }); errFin(error); return v;
}

// ---------- SDR (carteira de contatos) ----------
// Enquanto a migração 010 não roda no banco, os contatos ficam só neste navegador (é assim que a versão de teste funciona sem mexer no banco).
let sdrLocal = MODO_DEMO;
const semTabela = e => e && (['42P01', 'PGRST205'].includes(e.code) || /sdr_contatos.*(does not exist|schema cache)|could not find the table/i.test(e.message || ''));
const fromDbSdr = r => ({ id: r.id, telefone: r.telefone, etapa: r.etapa, temperatura: r.temperatura, nota: r.nota, proximoContato: r.proximo_contato, ficha: r.ficha || {}, dados: r.dados || {}, historico: r.historico || [] });
const toDbSdr = c => ({ telefone: c.telefone, etapa: c.etapa, temperatura: c.temperatura, nota: c.nota, proximo_contato: c.proximoContato || null, ficha: c.ficha, dados: c.dados, historico: c.historico, updated_at: new Date().toISOString() });
export const sdrSoAqui = () => sdrLocal;
export async function listarContatosSdr() {
  if (!sdrLocal) {
    const l = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await supabase().from('sdr_contatos').select('*').order('nota', { ascending: false }).order('id').range(de, de + 999);
      if (semTabela(error)) { sdrLocal = true; break; } err(error);
      l.push(...data.map(fromDbSdr)); if (data.length < 1000) return l;
    }
  }
  return LS.get('sdr', []);
}
export async function lerContatoSdr(id) {
  if (!sdrLocal) { const { data, error } = await supabase().from('sdr_contatos').select('*').eq('id', id).maybeSingle(); if (semTabela(error)) sdrLocal = true; else { if (error?.code === '22P02') return null; err(error); return data && fromDbSdr(data); } }
  return LS.get('sdr', []).find(c => c.id === id) || null;
}
// lê o contato de novo antes de gravar, para não perder o que outra pessoa registrou em outra tela
export async function mudarContatoSdr(id, fn) {
  const atual = await lerContatoSdr(id); if (!atual) throw new Error('Contato não encontrado.');
  const novo = fn(atual);
  if (sdrLocal) { LS.set('sdr', LS.get('sdr', []).map(c => c.id === id ? novo : c)); return novo; }
  const { data, error } = await supabase().from('sdr_contatos').update(toDbSdr(novo)).eq('id', id).select().single(); err(error); return fromDbSdr(data);
}
// só entra quem ainda não está na lista: importar de novo não apaga anotação nem muda etapa
export async function importarContatosSdr(novos) {
  const tem = new Set((await listarContatosSdr()).map(c => c.telefone)), l = novos.filter(c => !tem.has(c.telefone));
  if (sdrLocal) LS.set('sdr', [...LS.get('sdr', []), ...l.map(c => ({ ...c, id: uid() }))]);
  else for (let i = 0; i < l.length; i += 100) { const { error } = await supabase().from('sdr_contatos').upsert(l.slice(i, i + 100).map(toDbSdr), { onConflict: 'telefone', ignoreDuplicates: true }); err(error); }
  return l.length;
}
export async function excluirContatoSdr(id) {
  if (sdrLocal) { LS.set('sdr', LS.get('sdr', []).filter(c => c.id !== id)); return; }
  const { error } = await supabase().from('sdr_contatos').delete().eq('id', id); err(error);
}

// ---------- cópia de segurança ----------
// baixa tudo (cotações, produtos, clientes, despesas e configurações) num arquivo .json
export async function copiaDeSeguranca() {
  const [cotacoes, produtos, contratos, despesas, config, sdr] = await Promise.all([listarTodasCotacoes(), listarProdutos(), listarJ('contratos'), listarJ('despesas'), lerConfigFin(), listarContatosSdr()]);
  return { geradoEm: new Date().toISOString(), sistema: 'Seletto', cotacoes, produtos, contratos, despesas, config, sdr };
}
async function listarTodasCotacoes() {
  if (MODO_DEMO) return LS.get('cotacoes', []);
  const l = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase().from('cotacoes').select('*').order('numero').range(de, de + 999); err(error);
    l.push(...data.map(fromDbCot)); if (data.length < 1000) return l;
  }
}
