'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MODO_DEMO } from '@/lib/supabase';
import { usuarioAtual, sair } from '@/lib/dados';

// Topo com os dois painéis (Comercial e Administrativo) e proteção de login
const COMERCIAL = [['/', 'Painel'], ['/acompanhamento', 'Acompanhamento'], ['/nova', 'Nova cotação'], ['/produtos', 'Produtos'], ['/tabelas', 'Tabelas']];
const ADMIN = [['/admin', 'Visão geral'], ['/admin/clientes', 'Clientes'], ['/admin/comissoes', 'Comissões'], ['/admin/despesas', 'Despesas'], ['/admin/retiradas', 'Retiradas'], ['/admin/relatorio', 'Relatórios'], ['/admin/config', 'Configurações']];

export default function Moldura({ children }) {
  const [ok, setOk] = useState(false), pth = usePathname(), r = useRouter();
  useEffect(() => { usuarioAtual().then(u => u ? setOk(true) : r.replace('/login')); }, [r]);
  if (!ok) return null;
  const admin = pth.startsWith('/admin');
  const on = h => h === '/' || h === '/admin' ? pth === h : pth.startsWith(h);
  return <>
    <header className="topo nao-imprime"><div className="in">
      <Link href="/"><img src="/logotipo-branco.svg" alt="Seletto Seguros" /></Link>
      <div className="paineis" role="tablist" aria-label="Painel">
        <Link href="/" role="tab" aria-selected={!admin} className={!admin ? 'on' : ''}>Comercial</Link>
        <Link href="/admin" role="tab" aria-selected={admin} className={admin ? 'on' : ''}>Administrativo</Link>
      </div>
      {!MODO_DEMO && <button onClick={async () => { await sair(); r.replace('/login'); }}>Sair</button>}
    </div>
      <div className="sub"><nav className="in">{(admin ? ADMIN : COMERCIAL).map(([h, t]) => <Link key={h} href={h} className={on(h) ? 'on' : ''}>{t}</Link>)}</nav></div>
    </header>
    {MODO_DEMO && <div className="demo nao-imprime">Modo demonstração: os dados ficam só neste navegador. Para usar de verdade, configure o Supabase.</div>}
    <main>{children}</main>
  </>;
}
