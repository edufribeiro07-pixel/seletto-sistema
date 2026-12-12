'use client';
import { useEffect } from 'react';

// Depois de uma atualização do sistema, uma aba que já estava aberta pode não achar os arquivos antigos.
// Nesse caso recarrega sozinho; nos outros, mostra o erro e um botão para recarregar.
const ehVersaoAntiga = e => /ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module|Failed to fetch/i.test(`${e?.name} ${e?.message}`);

export default function Erro({ error, reset }) {
  useEffect(() => {
    console.error(error);
    if (ehVersaoAntiga(error) && !sessionStorage.getItem('seletto:recarregou')) { sessionStorage.setItem('seletto:recarregou', '1'); location.reload(); }
    else setTimeout(() => sessionStorage.removeItem('seletto:recarregou'), 5000);
  }, [error]);
  return <div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: 20, fontFamily: 'system-ui, sans-serif' }}>
    <div style={{ background: '#fff', border: '1px solid #dfe4f5', borderRadius: 12, padding: 24, maxWidth: 460, textAlign: 'center' }}>
      <h2 style={{ color: '#1b22a7', margin: '0 0 8px' }}>Ops, algo deu errado</h2>
      <p style={{ color: '#55607f', fontSize: 15 }}>Recarregue a página. Se continuar, mande um print desta tela.</p>
      <p style={{ color: '#8a1f24', fontSize: 12, wordBreak: 'break-word' }}>{String(error?.message || error).slice(0, 300)}</p>
      <button onClick={() => location.reload()} style={{ background: '#1b22a7', color: '#fff', border: 0, borderRadius: 10, padding: '11px 18px', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>Recarregar</button>
      {reset && <button onClick={() => reset()} style={{ marginLeft: 8, background: '#fff', color: '#1b22a7', border: '1px solid #1b22a7', borderRadius: 10, padding: '10px 16px', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>Tentar de novo</button>}
    </div>
  </div>;
}
