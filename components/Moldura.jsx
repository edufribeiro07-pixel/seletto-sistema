'use client';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { MobileNav } from '@astryxdesign/core/MobileNav';
import { LayoutDashboard, BellRing, FilePlus2, Package, Table2, Scale, ChartNoAxesCombined, Users, HandCoins, Receipt, PiggyBank, FileText, UserCog, Settings, Search, LogOut, Menu, Plus, Target } from 'lucide-react';
import Busca from '@/components/Busca';
import { Iniciais } from '@/components/ui';
import { MODO_DEMO } from '@/lib/supabase';
import { usuarioAtual, meuAcesso, sair } from '@/lib/dados';

// Menu lateral (Comercial e Administrativo), proteção de login e nível de acesso
export const COMERCIAL = [['/', 'Painel', LayoutDashboard], ['/acompanhamento', 'Acompanhamento', BellRing], ['/sdr', 'SDR', Target], ['/nova', 'Nova cotação', FilePlus2], ['/estudo', 'Estudo de coparticipação', Scale], ['/produtos', 'Produtos', Package], ['/tabelas', 'Tabelas', Table2]];
export const ADMIN = [['/admin', 'Visão geral', ChartNoAxesCombined], ['/admin/clientes', 'Clientes', Users], ['/admin/comissoes', 'Comissões', HandCoins], ['/admin/despesas', 'Despesas', Receipt], ['/admin/retiradas', 'Retiradas', PiggyBank], ['/admin/relatorio', 'Relatórios', FileText], ['/admin/usuarios', 'Usuários', UserCog], ['/admin/config', 'Configurações', Settings]];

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
  return <div className="cabec"><div className="entre"><div><h1>{ola || '\u00a0'}{ola && nome ? `, ${nome}!` : ola ? '!' : ''}</h1><p className="nota">{children}</p></div>{acoes && <div className="acoes">{acoes}</div>}</div></div>;
}

const ativo = (h, pth) => h === '/' || h === '/admin' ? pth === h || (h === '/' && pth.startsWith('/cotacao')) : pth.startsWith(h);

export default function Moldura({ children }) {
  const [acesso, setAcesso] = useState(null), [menu, setMenu] = useState(false), [busca, setBusca] = useState(false), [semRede, setSemRede] = useState(false), [tent, setTent] = useState(0), pth = usePathname(), r = useRouter();
  // confere o login a cada troca de tela, sem apagar o que já está na tela
  useEffect(() => { usuarioAtual().then(u => u ? meuAcesso(u).then(a => { setAcesso(a); setSemRede(false); }) : r.replace('/login')).catch(() => setSemRede(true)); }, [r, pth, tent]);
  useEffect(() => { if (!semRede) return; const t = () => setTent(n => n + 1), i = setInterval(t, 10000); addEventListener('online', t); return () => { clearInterval(i); removeEventListener('online', t); }; }, [semRede]);
  useEffect(() => { setMenu(false); }, [pth]);
  useEffect(() => { const k = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setBusca(b => !b); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const podeAdmin = ehAdmin(acesso), admin = pth.startsWith('/admin');
  const secoes = useMemo(() => <>
    <SideNavSection title="Comercial">{COMERCIAL.map(([h, t, I]) => <SideNavItem key={h} href={h} label={t} icon={I} isSelected={ativo(h, pth)} />)}</SideNavSection>
    {podeAdmin && <SideNavSection title="Administrativo">{ADMIN.map(([h, t, I]) => <SideNavItem key={h} href={h} label={t} icon={I} isSelected={ativo(h, pth)} />)}</SideNavSection>}
  </>, [pth, podeAdmin]);
  if (!acesso && semRede) return <div className="abrindo" role="alert"><div style={{ textAlign: 'center' }}><p>Sem conexão com a internet. Tento de novo sozinho em alguns segundos.</p><button className="btn" onClick={() => setTent(n => n + 1)}>Tentar agora</button></div></div>;
  if (!acesso) return <div className="abrindo" role="status" aria-label="Abrindo o sistema"><img src="/simbolo.svg" alt="" /></div>;
  const quem = acesso.nome || acesso.email?.split('@')[0];
  const conta = <div className="conta"><Iniciais nome={quem} /><span title={acesso.email}><b>{quem}</b>{!acesso.semMigracao && <small>{podeAdmin ? 'Administrador' : 'Comercial'}</small>}</span>
    {!MODO_DEMO && <button onClick={async () => { await sair(); r.replace('/login'); }} aria-label="Sair" title="Sair"><LogOut size={17} /></button>}</div>;
  const abas = [COMERCIAL[0], COMERCIAL[1], ['/nova', 'Cotar', Plus, true], podeAdmin ? ADMIN[0] : COMERCIAL.find(x => x[0] === '/produtos')];
  return <Acesso.Provider value={acesso}>
    <a className="pula" href="#conteudo">Ir para o conteúdo</a>
    <div className="casca">
      <aside className="lateral nao-imprime"><img className="marca-dagua" src="/simbolo-claro.svg" alt="" />
        <SideNav header={<Link href="/" className="logo"><img src="/logotipo-branco.svg" alt="Seletto Seguros" /></Link>}
          topContent={<button className="busca-btn" onClick={() => setBusca(true)}><Search size={16} /><span>Buscar</span><kbd>Ctrl K</kbd></button>} footer={conta}>{secoes}</SideNav></aside>
      <div className="palco">
        <header className="topo-mob nao-imprime"><Link href="/"><img src="/logotipo-branco.svg" alt="Seletto Seguros" /></Link><button onClick={() => setBusca(true)} aria-label="Buscar"><Search size={20} /></button></header>
        {MODO_DEMO && <div className="demo nao-imprime">Modo demonstração: os dados ficam só neste navegador.</div>}
        <main id="conteudo" key={pth}>{admin && !podeAdmin ? <div className="card" style={{ maxWidth: 560 }}><h1>Sem acesso</h1><p>O seu login é do nível <b>Comercial</b> e não vê o painel Administrativo. Se precisar, peça ao administrador para mudar o seu acesso.</p><Link className="btn" href="/">Ir para o Painel</Link></div> : children}</main>
      </div>
      <nav className="abas nao-imprime" aria-label="Atalhos">{abas.map(([h, t, I, forte]) => <Link key={h} href={h} aria-current={ativo(h, pth) ? 'page' : undefined} className={`${ativo(h, pth) ? 'on' : ''}${forte ? ' forte' : ''}`}><i><I size={forte ? 24 : 21} /></i>{h === '/admin' ? 'Financeiro' : h === '/acompanhamento' ? 'Retornos' : t}</Link>)}
        <button onClick={() => setMenu(true)}><i><Menu size={21} /></i>Menu</button></nav>
    </div>
    <MobileNav isOpen={menu} onOpenChange={setMenu} className="gaveta" label="Menu" header={<img src="/logotipo-azul.svg" alt="Seletto Seguros" style={{ height: 26 }} />}>{secoes}{conta}</MobileNav>
    <Busca aberto={busca} setAberto={setBusca} admin={podeAdmin} telas={[...COMERCIAL, ...(podeAdmin ? ADMIN : [])]} />
  </Acesso.Provider>;
}
