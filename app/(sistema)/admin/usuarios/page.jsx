'use client';
import { useEffect, useState } from 'react';
import { useAcesso } from '@/components/Moldura';
import { Iniciais } from '@/components/ui';
import { avisar } from '@/lib/avisos';
import { listarUsuarios, definirAcesso, contatosEquipe, salvarContato, PAPEIS } from '@/lib/dados';

// Quem tem login no sistema e o nível de acesso de cada um
function Usuarios() {
  const eu = useAcesso();
  const [l, setL] = useState(null), [erro, setErro] = useState(''), [msg, setMsg] = useState({});
  const carregar = () => Promise.all([listarUsuarios(), contatosEquipe()]).then(([us, ct]) => setL(us.map(u => ({ ...u, nomeCompleto: '', cargo: '', whatsapp: '', ...(ct[u.id] || {}) })))).catch(e => setErro(e.message));
  useEffect(() => { carregar(); }, []);
  const muda = (id, p) => setL(us => us.map(u => u.id === id ? { ...u, ...p, mudou: true } : u));
  async function salvar(u) {
    setMsg(m => ({ ...m, [u.id]: 'Salvando…' }));
    try { await definirAcesso(u.id, u.papel, u.nome.trim()); await salvarContato(u.id, u); setMsg(m => ({ ...m, [u.id]: 'Salvo' })); avisar('Acesso salvo.'); setL(us => us.map(x => x.id === u.id ? { ...x, mudou: false } : x)); }
    catch (e) { setMsg(m => ({ ...m, [u.id]: e.message })); carregar(); }
  }
  return <>
    <div className="cabec"><h1>Usuários e acessos</h1></div>
    <p className="nota aviso"><b>Administrador</b> vê tudo, inclusive o financeiro. <b>Comercial</b> vê só o painel Comercial: cotações, acompanhamento, produtos e tabelas. Login novo entra como Comercial até você mudar aqui. O nome completo, o cargo e o WhatsApp vão no rodapé dos PDFs das cotações que a pessoa fizer; sem WhatsApp, vai o contato padrão da Seletto.</p>
    {eu.semMigracao && <div className="aviso am" style={{ marginBottom: 14 }}>O banco ainda não tem os níveis de acesso (migração 004). Até lá, todo mundo continua vendo tudo.</div>}
    {erro && <p className="erro">{erro}</p>}
    {!l ? !erro && <p className="nota">Carregando…</p> : <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}><div>{l.map(u => <div key={u.id} style={{ display: 'grid', gap: 12, padding: '14px 0', borderBottom: '1px solid var(--linha)' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Iniciais nome={u.nome || u.email} /><div><b>{u.email}</b>{u.id === eu.id && <span className="nota"> (você)</span>}<br /><span className="nota">{u.ultimoAcesso ? 'último acesso em ' + new Date(u.ultimoAcesso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'nunca entrou'}</span></div></div>
      <div className="campos">
        <div><label htmlFor={'n' + u.id}>Nome (aparece nas cotações)</label><input id={'n' + u.id} value={u.nome} onChange={e => muda(u.id, { nome: e.target.value })} placeholder="Ex.: Eduardo" /></div>
        <div><label htmlFor={'c' + u.id}>Nome completo (no PDF)</label><input id={'c' + u.id} value={u.nomeCompleto} onChange={e => muda(u.id, { nomeCompleto: e.target.value })} placeholder="Ex.: Eduardo Ribeiro" /></div>
        <div><label htmlFor={'g' + u.id}>Cargo (no PDF)</label><input id={'g' + u.id} value={u.cargo} onChange={e => muda(u.id, { cargo: e.target.value })} placeholder="Ex.: Consultor de Saúde" /></div>
        <div><label htmlFor={'w' + u.id}>WhatsApp (no PDF)</label><input id={'w' + u.id} inputMode="tel" value={u.whatsapp} onChange={e => muda(u.id, { whatsapp: e.target.value })} placeholder="(71) 99999-9999" /></div>
        <div><label htmlFor={'p' + u.id}>Nível</label><select id={'p' + u.id} value={u.papel} onChange={e => muda(u.id, { papel: e.target.value })}>{PAPEIS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
      </div>
      <div className="acoes"><button className="btn pq" disabled={!u.mudou} onClick={() => salvar(u)}>Salvar</button><span className="nota" role="status">{msg[u.id]}</span></div>
    </div>)}</div></div>}
    <div className="card" style={{ marginTop: 16 }}><h2>Como criar um login novo</h2>
      <p className="nota" style={{ margin: 0 }}>No Supabase, entre em <b>Authentication › Users</b> e clique em <b>Add user</b> (e-mail e senha). A pessoa aparece aqui como Comercial. Para tirar o acesso de alguém, apague o usuário lá no Supabase.</p></div>
  </>;
}
export default function Page() { return <Usuarios />; }
