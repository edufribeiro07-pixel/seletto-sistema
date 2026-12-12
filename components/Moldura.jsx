'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MODO_DEMO } from '@/lib/supabase';
import { usuarioAtual, sair } from '@/lib/dados';

// Topo com menu e proteção de login
export default function Moldura({ children }) {
  const [ok, setOk] = useState(false), pth = usePathname(), r = useRouter();
  useEffect(() => { usuarioAtual().then(u => u ? setOk(true) : r.replace('/login')); }, [r]);
  if (!ok) return null;
  const L = (h, t) => <Link href={h} className={(h === '/' ? pth === '/' : pth.startsWith(h)) ? 'on' : ''}>{t}</Link>;
  return <>
    <header className="topo nao-imprime"><div className="in">
      <Link href="/"><img src="/logotipo-branco.svg" alt="Seletto Seguros" /></Link>
      <nav>{L('/', 'Painel')}{L('/nova', 'Nova cotação')}{L('/produtos', 'Produtos')}</nav>
      {!MODO_DEMO && <button onClick={async () => { await sair(); r.replace('/login'); }}>Sair</button>}
    </div></header>
    {MODO_DEMO && <div className="demo nao-imprime">Modo demonstração: os dados ficam só neste navegador. Para usar de verdade, configure o Supabase.</div>}
    <main>{children}</main>
  </>;
}
