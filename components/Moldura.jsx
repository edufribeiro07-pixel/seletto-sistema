'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MODO_DEMO } from '@/lib/supabase';
import { usuarioAtual, meuAcesso, sair } from '@/lib/dados';

// Topo com os dois painéis (Comercial e Administrativo), proteção de login e nível de acesso
const COMERCIAL = [['/', 'Painel'], ['/acompanhamento', 'Acompanhamento'], ['/nova', 'Nova cotação'], ['/produtos', 'Produtos'], ['/tabelas', 'Tabelas']];
const ADMIN = [['/admin', 'Visão geral'], ['/admin/clientes', 'Clientes'], ['/admin/comissoes', 'Comissões'], ['/admin/despesas', 'Despesas'], ['/admin/retiradas', 'Retiradas'], ['/admin/relatorio', 'Relatórios'], ['/admin/usuarios', 'Usuários'], ['/admin/config', 'Configurações']];

const Acesso = createContext({ papel: 'admin' });
// { id, email, nome, papel } de quem está usando
export const useAcesso = () => useContext(Acesso);
export const ehAdmin = a => a?.papel === 'admin';

// "Boa noite, Edu!" no topo do Painel e da Visão geral, pelo nome do login e pelo horário
export const periodoDoDia = (h = new Date().getHours()) => h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
export function Saudacao({ children, acoes }) {
  const a = useAcesso(), nome = (a.nome || '').trim().split(/\s+/)[0];
  const [ola, setOla] = useState(null);
  useEffect(() => { setOla(periodoDoDia()); }, []);
  return <div className="entre saudacao"><div><h1 style={{ margin: 0 }}>{ola || '\u00a0'}{ola && nome ? `, ${nome}!` : ola ? '!' : ''}{ola && <span aria-hidden="true" style={{ marginLeft: 8 }}>{{ 'Bom dia': '☀️', 'Boa tarde': '🌤️', 'Boa noite': '🌙' }[ola]}</span>}</h1>
    <p className="nota" style={{ margin: '2px 0 0' }}>{children}{a.papel && !a.semMigracao && <span className={`pill ${a.papel === 'admin' ? 's-enviada' : 's-aguardando_cnpj'}` } style={{ marginLeft: 8 }}>{a.papel === 'admin' ? 'Administrador' : 'Comercial'}</span>}</p></div>{acoes}</div>;
}

export default function Moldura({ children }) {
  const [acesso, setAcesso] = useState(null), pth = usePathname(), r = useRouter();
  useEffect(() => { usuarioAtual().then(u => u ? meuAcesso(u).then(setAcesso) : r.replace('/login')).catch(() => r.replace('/login')); }, [r]);
  if (!acesso) return null;
  const admin = pth.startsWith('/admin'), podeAdmin = ehAdmin(acesso);
  const on = h => h === '/' || h === '/admin' ? pth === h : pth.startsWith(h);
  const quem = acesso.nome || acesso.email?.split('@')[0];
  return <Acesso.Provider value={acesso}>
    <header className="topo nao-imprime"><div className="in">
      <Link href="/"><img src="/logotipo-branco.svg" alt="Seletto Seguros" /></Link>
      {podeAdmin ? <div className="paineis" role="tablist" aria-label="Painel">
        <Link href="/" role="tab" aria-selected={!admin} className={!admin ? 'on' : ''}>Comercial</Link>
        <Link href="/admin" role="tab" aria-selected={admin} className={admin ? 'on' : ''}>Administrativo</Link>
      </div> : <div />}
      {!MODO_DEMO && <div className="quem"><span title={acesso.email}>{quem}</span><button onClick={async () => { await sair(); r.replace('/login'); }}>Sair</button></div>}
    </div>
      <div className="sub"><nav className="in">{(admin && podeAdmin ? ADMIN : COMERCIAL).map(([h, t]) => <Link key={h} href={h} className={on(h) ? 'on' : ''}>{t}</Link>)}</nav></div>
    </header>
    {MODO_DEMO && <div className="demo nao-imprime">Modo demonstração: os dados ficam só neste navegador. Para usar de verdade, configure o Supabase.</div>}
    <main>{admin && !podeAdmin ? <div className="card" style={{ maxWidth: 560 }}><h1>Sem acesso</h1><p>O seu login é do nível <b>Comercial</b> e não vê o painel Administrativo. Se precisar, peça ao administrador para mudar o seu acesso.</p><Link className="btn" href="/">Ir para o Painel</Link></div> : children}</main>
  </Acesso.Provider>;
}
