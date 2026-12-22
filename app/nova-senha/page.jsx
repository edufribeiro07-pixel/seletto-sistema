'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { novaSenha } from '@/lib/dados';
export default function NovaSenha() {
  const [s, setS] = useState(''), [e, setE] = useState(''), r = useRouter();
  return <div className="login"><div className="lado"><img className="agua" src="/simbolo-claro.svg" alt="" /><img className="wm" src="/logotipo-branco.svg" alt="Seletto Seguros" /><p>Cotação pronta, <em>cliente bem atendido.</em></p><span>Sistema interno da Seletto</span></div><form className="acesso" onSubmit={async ev => { ev.preventDefault(); try { await novaSenha(s); r.replace('/'); } catch (x) { setE(x.message); } }}>
    <img src="/logotipo-azul.svg" alt="Seletto Seguros" />
    <h1 style={{ marginBottom: 20 }}>Criar nova senha</h1>
    <label htmlFor="ns">Nova senha</label><input id="ns" type="password" minLength={8} value={s} onChange={x => setS(x.target.value)} required autoComplete="new-password" />
    {e && <p className="erro">{e}</p>}
    <div style={{ height: 12 }} /><button className="btn" style={{ width: '100%' }}>Salvar senha</button>
  </form></div>;
}
