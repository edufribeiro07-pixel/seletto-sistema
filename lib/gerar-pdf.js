'use client';
// Gera o PDF no próprio navegador (igual no celular e no computador), com o nome de arquivo certo
// e com os links clicáveis. No celular, abre o menu de compartilhar (WhatsApp, Arquivos...).
const celular = () => typeof window !== 'undefined' && window.matchMedia('(pointer:coarse)').matches;

export async function gerarArquivo(raiz, nome) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);
  await document.fonts?.ready;
  const pgs = [...raiz.querySelectorAll('.pg')];
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (let i = 0; i < pgs.length; i++) {
    const pg = pgs[i];
    const cv = await html2canvas(pg, {
      scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false,
      onclone: d => d.querySelectorAll('.pdfdoc').forEach(e => { e.style.setProperty('--z', '1'); e.classList.add('gerando'); }),
    });
    if (i) doc.addPage();
    doc.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    const r = pg.getBoundingClientRect();
    for (const a of pg.querySelectorAll('a[href]')) {
      const b = a.getBoundingClientRect();
      if (!b.width) continue;
      doc.link((b.left - r.left) / r.width * 210, (b.top - r.top) / r.height * 297, b.width / r.width * 210, b.height / r.height * 297, { url: a.href });
    }
  }
  const blob = doc.output('blob');
  return new File([blob], nome, { type: 'application/pdf' });
}

export function baixar(arq) {
  const url = URL.createObjectURL(arq), a = document.createElement('a');
  a.href = url; a.download = arq.name; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// true se abriu o compartilhar ou baixou; 'gesto' se o celular pediu um novo toque para compartilhar
export async function enviar(arq) {
  if (celular() && navigator.canShare?.({ files: [arq] })) {
    try { await navigator.share({ files: [arq], title: arq.name.replace(/\.pdf$/, '') }); return true; }
    catch (e) { if (e.name === 'AbortError') return true; if (e.name === 'NotAllowedError') return 'gesto'; }
  }
  baixar(arq); return true;
}

export const nomeArquivo = (...partes) => partes.filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
export const ehCelular = celular;
