'use client';
import { useEffect, useState } from 'react';
import { gerarArquivo, enviar, ehCelular } from '@/lib/gerar-pdf';

// Botão que gera o PDF das páginas na tela (.pdfdoc) com o nome de arquivo informado
export default function BotaoPdf({ nome, className = 'btn', chave }) {
  const [st, setSt] = useState(''), [arq, setArq] = useState(null), [cel, setCel] = useState(false);
  useEffect(() => setCel(ehCelular()), []);
  useEffect(() => { setArq(null); setSt(''); }, [chave, nome]);
  const rotulo = cel ? 'Enviar PDF' : 'Baixar PDF';
  async function gerar() {
    if (arq) { const r = await enviar(arq); if (r === true) setArq(null); return; }
    setSt('gerando');
    try {
      const f = await gerarArquivo(document.querySelector('.pdfdoc'), nome);
      const r = await enviar(f);
      if (r === 'gesto') { setArq(f); setSt('pronto'); } else setSt('');
    } catch (e) { console.error(e); setSt('erro'); }
  }
  return <>
    <button className={className} onClick={gerar} disabled={st === 'gerando'}>{st === 'gerando' ? 'Gerando o PDF…' : arq ? 'PDF pronto: toque para enviar' : rotulo}</button>
    {st === 'erro' && <span className="nota" role="status" style={{ color: 'var(--vermelho)' }}>Não consegui gerar o PDF. Tente de novo.</span>}
  </>;
}
