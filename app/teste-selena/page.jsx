'use client';
// Página de teste da Selena (só nas prévias da Vercel). Você escreve como cliente e ela responde.
import { useEffect, useRef, useState } from 'react';
import Prova from './Prova';

const verde = '#075e54';

export default function TesteSelena() {
  const [perfil, setPerfil] = useState('Deus acima de tudo 🙏');
  const [anuncio, setAnuncio] = useState(true);
  const [conversa, setConversa] = useState(null);
  const [itens, setItens] = useState([]);
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [resumo, setResumo] = useState('');
  const [aba, setAba] = useState('conversa');
  const fim = useRef(null);
  const status = conversa?.status;
  useEffect(() => { fim.current?.scrollIntoView({ behavior: 'smooth' }); }, [itens, carregando]);

  function inativar() {
    setConversa((c) => c && { ...c, status: 'humano' });
    setItens((x) => [...x, { de: 'info', t: 'IA inativada. A partir daqui só o Eduardo responde.' }]);
  }

  function reiniciar() { setConversa(null); setItens([]); setResumo(''); setTexto(''); }

  async function enviar(e) {
    e.preventDefault();
    const t = texto.trim();
    if (!t || carregando) return;
    setTexto('');
    setItens((x) => [...x, { de: 'cliente', t }]);
    setCarregando(true);
    try {
      const r = await fetch('/api/sdr/teste/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ conversa, texto: t, perfil, anuncio }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro || `Erro ${r.status}`);
      setConversa(d.conversa);
      setResumo(d.resumo);
      const extra = d.mensagens.length === 0 && d.ferramentas.includes('ia_inativa') ? [{ de: 'info', t: 'A Selena não responde mais nesta conversa: o atendimento já está com o Eduardo.' }] : [];
      setItens((x) => [...x, ...d.mensagens.map((m) => ({ de: 'selena', t: m })), ...d.avisos.map((a) => ({ de: 'aviso', t: a })), ...extra]);
    } catch (err) {
      setItens((x) => [...x, { de: 'erro', t: err.message }]);
    }
    setCarregando(false);
  }

  return (
    <div style={{ maxWidth: 520, margin: '0 auto', minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: '#efeae2', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ background: verde, color: '#fff', padding: '12px 16px' }}>
        <div style={{ fontWeight: 700 }}>Seletto Seguros · teste da Selena</div>
        <div style={{ fontSize: 12, opacity: 0.85 }}>Ambiente de teste. Nada aqui vai pro WhatsApp nem pro Eduardo.</div>
        <div role="group" aria-label="O que fazer" style={{ display: 'flex', gap: 8, marginTop: 10 }}>{[['conversa', 'Conversar com ela'], ['prova', 'Prova e correção']].map(([k, t]) => <button key={k} aria-pressed={aba === k} onClick={() => setAba(k)} style={{ padding: '8px 14px', borderRadius: 99, border: '1px solid #fff', background: aba === k ? '#fff' : 'transparent', color: aba === k ? verde : '#fff', fontWeight: 600 }}>{t}</button>)}</div>
      </div>
      <div style={{ display: aba === 'prova' ? 'block' : 'none' }}><Prova /></div>
      <div style={{ display: aba === 'conversa' ? 'contents' : 'none' }}>
      <div style={{ background: '#fff', padding: '10px 16px', fontSize: 13, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #ddd' }}>
        <label>Nome do perfil no WhatsApp:{' '}
          <input value={perfil} onChange={(e) => setPerfil(e.target.value)} disabled={!!conversa} style={{ padding: 4, width: 170 }} />
        </label>
        <label><input type="checkbox" checked={anuncio} onChange={(e) => setAnuncio(e.target.checked)} disabled={!!conversa} /> veio do anúncio</label>
        <button onClick={inativar} disabled={!conversa || status === 'humano'} style={{ marginLeft: 'auto', padding: '4px 10px' }}>Inativar IA</button>
        <button onClick={reiniciar} style={{ padding: '4px 10px' }}>Nova conversa</button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {itens.length === 0 && <div style={{ textAlign: 'center', color: '#555', fontSize: 13, marginTop: 20 }}>Escreva como se fosse um cliente. Ex.: “Olá! Vi o anúncio e gostaria de fazer uma cotação”.</div>}
        {itens.map((m, i) => {
          if (m.de === 'aviso') return <div key={i} style={{ background: '#fff3c4', border: '1px solid #e0c060', borderRadius: 8, padding: 8, fontSize: 13 }}><b>Aviso que iria pro Eduardo</b><br />{m.t}</div>;
          if (m.de === 'info') return <div key={i} style={{ alignSelf: 'center', background: '#e1f3fb', borderRadius: 8, padding: '4px 10px', fontSize: 12, color: '#333' }}>{m.t}</div>;
          if (m.de === 'erro') return <div key={i} style={{ background: '#fdd', borderRadius: 8, padding: 8, fontSize: 13 }}>Erro: {m.t}</div>;
          const cli = m.de === 'cliente';
          return <div key={i} style={{ alignSelf: cli ? 'flex-end' : 'flex-start', background: cli ? '#d9fdd3' : '#fff', borderRadius: 8, padding: '6px 10px', maxWidth: '85%', whiteSpace: 'pre-wrap', fontSize: 15, boxShadow: '0 1px 1px rgba(0,0,0,.1)' }}>{m.t}</div>;
        })}
        {carregando && <div style={{ alignSelf: 'flex-start', background: '#fff', borderRadius: 8, padding: '6px 10px', fontSize: 13, color: '#666' }}>Selena está digitando…</div>}
        <div ref={fim} />
      </div>
      {resumo && <details style={{ background: '#fff', padding: '6px 16px', fontSize: 12, borderTop: '1px solid #ddd' }}><summary>Ficha até agora {status ? `(${status})` : ''}</summary><pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{resumo}</pre></details>}
      <form onSubmit={enviar} style={{ display: 'flex', gap: 8, padding: 10, background: '#f0f0f0' }}>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Mensagem" style={{ flex: 1, padding: 10, borderRadius: 20, border: '1px solid #ccc', fontSize: 15 }} />
        <button disabled={carregando} style={{ background: verde, color: '#fff', border: 0, borderRadius: 20, padding: '0 16px' }}>Enviar</button>
      </form>
      </div>
    </div>
  );
}
