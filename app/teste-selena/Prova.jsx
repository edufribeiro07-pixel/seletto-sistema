'use client';
// Prova da Selena: ela responde perguntas difíceis e o Eduardo marca certo ou escreve como ele responderia. As correções ficam no aparelho e saem por "Copiar correções".
import { useEffect, useRef, useState } from 'react';
import { PROVA } from '@/lib/agente/prova';

const K = 'seletto:prova-selena', cx = { background: '#fff', borderRadius: 10, padding: 14, boxShadow: '0 1px 1px rgba(0,0,0,.1)' };
const bt = { padding: '9px 14px', borderRadius: 8, border: '1px solid #b9c2c0', background: '#fff', font: 'inherit', cursor: 'pointer', color: '#111' };
export default function Prova() {
  const [r, setR] = useState({}), [rodando, setRodando] = useState(''), [erro, setErro] = useState(''), [so, setSo] = useState(false), [copiado, setCopiado] = useState(false), parar = useRef(false);
  useEffect(() => { try { setR(JSON.parse(localStorage.getItem(K)) || {}); } catch {} }, []);
  const grava = (id, p) => setR(v => { const n = { ...v, [id]: { ...v[id], ...p } }; try { localStorage.setItem(K, JSON.stringify(n)); } catch {} return n; });
  async function pergunta(q) {
    setRodando(q.id); setErro('');
    try {
      const x = await fetch('/api/sdr/teste/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ conversa: null, texto: q.cliente, perfil: 'Cliente Teste', anuncio: false }) }), d = await x.json();
      if (!x.ok) throw new Error(d.erro || `Erro ${x.status}`);
      grava(q.id, { resposta: d.mensagens.join('\n\n'), passou: d.ferramentas.includes('passar_para_eduardo'), nota: '', correcao: '' }); return true;
    } catch (e) { setErro(/credit balance/i.test(e.message) ? 'O crédito da Anthropic acabou. Coloque mais crédito e toque em "Continuar a prova": ela segue de onde parou.' : `Não consegui falar com a Selena: ${e.message}`); return false; } finally { setRodando(''); }
  }
  async function todas() { parar.current = false; for (const q of PROVA) { if (parar.current) break; if (!r[q.id]?.resposta && !await pergunta(q)) break; } }
  const n = k => PROVA.filter(q => r[q.id]?.nota === k).length, resp = PROVA.filter(q => r[q.id]?.resposta).length;
  const texto = PROVA.filter(q => r[q.id]?.nota === 'errado').map(q => `Cliente: ${q.cliente}\nSelena: ${r[q.id].resposta}\nComo o Eduardo responderia: ${r[q.id].correcao || '(não escreveu)'}`).join('\n\n');
  const lista = PROVA.filter(q => !so || (r[q.id]?.resposta && !r[q.id]?.nota));
  return <div style={{ padding: 12, display: 'grid', gap: 12, fontSize: 15 }}>
    <div style={cx}><b>{resp} de {PROVA.length} respondidas</b> · {n('certo')} certas · {n('errado')} para corrigir
      <p style={{ margin: '8px 0 12px', fontSize: 14 }}>Leia a resposta dela. Se você falaria assim, marque certo. Se não, escreva do seu jeito.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {rodando ? <button style={bt} onClick={() => { parar.current = true; }}>Parar</button> : resp < PROVA.length && <button style={{ ...bt, background: '#075e54', color: '#fff', borderColor: '#075e54' }} onClick={todas}>{resp ? 'Continuar a prova' : 'Fazer a prova'}</button>}
        <button style={bt} aria-pressed={so} onClick={() => setSo(!so)}>{so ? 'Mostrar todas' : 'Só as que falta avaliar'}</button>
        {texto && <button style={bt} onClick={() => navigator.clipboard?.writeText(texto).then(() => setCopiado(true)).catch(() => setErro('Não consegui copiar.'))}>{copiado ? 'Copiado' : 'Copiar correções'}</button>}
      </div>{erro && <p role="alert" style={{ color: '#a3141b', margin: '10px 0 0' }}>{erro}</p>}</div>
    {lista.map(q => { const x = r[q.id] || {}; return <div key={q.id} style={cx}>
      <div style={{ background: '#d9fdd3', borderRadius: 8, padding: '8px 10px' }}>{q.cliente}</div>
      {rodando === q.id ? <p style={{ color: '#555' }}>Selena está respondendo…</p> : x.resposta || x.passou ? <div style={{ border: '1px solid #dde3e1', borderRadius: 8, padding: '8px 10px', marginTop: 8, whiteSpace: 'pre-wrap' }}>{x.resposta}{x.passou && <div style={{ fontSize: 13, color: '#6b5200', marginTop: 6 }}>Passou para o Eduardo</div>}</div> : null}
      <p style={{ fontSize: 13, color: '#444', margin: '8px 0' }}><b>Esperado:</b> {q.deve}. <b>Não pode:</b> {q.nao_pode}.</p>
      {x.resposta ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{[['certo', 'Certo', '#d3f3df'], ['errado', 'Eu falaria diferente', '#ffe3d6']].map(([k, t, c]) => <button key={k} aria-pressed={x.nota === k} style={{ ...bt, background: x.nota === k ? c : '#fff', fontWeight: x.nota === k ? 700 : 400 }} onClick={() => { setCopiado(false); grava(q.id, { nota: k }); }}>{t}</button>)}<button style={bt} disabled={!!rodando} onClick={() => pergunta(q)}>Perguntar de novo</button></div>
        : !rodando && <button style={bt} onClick={() => pergunta(q)}>Perguntar</button>}
      {x.nota === 'errado' && <textarea aria-label="Como você responderia" placeholder="Como você responderia?" rows={3} value={x.correcao || ''} onChange={e => { setCopiado(false); grava(q.id, { correcao: e.target.value }); }} style={{ width: '100%', marginTop: 10, padding: 10, font: 'inherit', fontSize: 16, borderRadius: 8, border: '1px solid #b9c2c0', boxSizing: 'border-box' }} />}
    </div>; })}
  </div>;
}
