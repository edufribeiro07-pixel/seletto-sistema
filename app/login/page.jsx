'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { entrar, esqueciSenha } from '@/lib/dados';
import { MODO_DEMO } from '@/lib/supabase';

export default function Login() {
  const [email, setEmail] = useState(''), [senha, setSenha] = useState(''), [msg, setMsg] = useState(null), [carregando, setC] = useState(false);
  const r = useRouter();
  async function enviar(e) {
    e.preventDefault(); setC(true); setMsg(null);
    try { await entrar(email.trim(), senha); r.replace('/'); }
    catch (x) { setMsg({ erro: /invalid/i.test(x.message) ? 'E-mail ou senha incorretos.' : x.message }); setC(false); }
  }
  async function esqueci() {
    if (!email.trim()) return setMsg({ erro: 'Digite o seu e-mail acima e clique de novo em "Esqueci minha senha".' });
    try { await esqueciSenha(email.trim()); setMsg({ ok: 'Enviamos um link para criar uma nova senha no seu e-mail.' }); } catch (x) { setMsg({ erro: x.message }); }
  }
  return <div className="login"><div className="lado"><img className="agua" src="/simbolo-claro.svg" alt="" /><img className="wm" src="/logotipo-branco.svg" alt="Seletto Seguros" /><p>Cotação pronta, <em>cliente bem atendido.</em></p><span>Sistema interno da Seletto</span></div><form className="acesso" onSubmit={enviar}>
    <img src="/logotipo-azul.svg" alt="Seletto Seguros" />
    <h1 style={{ marginBottom: 20 }}>Entrar no sistema</h1>
    {MODO_DEMO && <p className="aviso am">Modo demonstração: é só clicar em Entrar.</p>}
    <div style={{ display: 'grid', gap: 12 }}>
      <div><label htmlFor="em">E-mail</label><input id="em" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required={!MODO_DEMO} /></div>
      <div><label htmlFor="pw">Senha</label><input id="pw" type="password" autoComplete="current-password" value={senha} onChange={e => setSenha(e.target.value)} required={!MODO_DEMO} /></div>
      {msg?.erro && <p className="erro" role="alert">{msg.erro}</p>}
      {msg?.ok && <p className="aviso">{msg.ok}</p>}
      <button className="btn" disabled={carregando}>{carregando ? 'Entrando…' : 'Entrar'}</button>
      {!MODO_DEMO && <button type="button" className="btn sec pq" onClick={esqueci}>Esqueci minha senha</button>}
    </div>
  </form></div>;
}
