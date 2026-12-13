'use client';
import '@/components/pdf.css';
import { useEffect, useRef } from 'react';
import { CONSULTOR, whatsTxt } from '@/lib/contato';

const ICONE = <svg viewBox="0 0 32 32" fill="#fff" aria-hidden="true"><path d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.2.6 4.4 1.7 6.3L3.2 29l7.3-1.9c1.8 1 3.9 1.5 5.9 1.5 7 0 12.7-5.7 12.7-12.6S23 3 16 3zm0 23.4c-1.9 0-3.7-.5-5.3-1.5l-.4-.2-4.3 1.1 1.2-4.2-.3-.4c-1.1-1.7-1.6-3.6-1.6-5.6C5.3 9.8 10.1 5 16 5s10.7 4.8 10.7 10.6S21.9 26.4 16 26.4zm5.9-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z" /></svg>;
export const DISC = 'Valores e rede credenciada são estabelecidos pelas operadoras e podem mudar a qualquer momento. Os preços dependem da análise cadastral e da validação da operadora no momento da proposta.';

// Páginas A4 com o cabeçalho e o rodapé da Seletto
export default function PaginasPdf({ paginas, wa, disc = DISC, consultor = CONSULTOR }) {
  const ref = useRef(null), vp = useRef(null);
  // no celular a página A4 é reduzida (transform) para ocupar toda a largura da tela, igual ao PDF
  useEffect(() => {
    const el = ref.current, box = vp.current; if (!el || !box) return;
    const ajusta = () => {
      const z = Math.min(1, box.clientWidth / el.offsetWidth);
      el.style.transform = z < 1 ? `scale(${z})` : '';
      el.style.marginLeft = z < 1 ? '0' : '';
      box.style.height = z < 1 ? el.offsetHeight * z + 'px' : '';
    };
    ajusta(); const ro = new ResizeObserver(ajusta); ro.observe(box); ro.observe(el); return () => ro.disconnect();
  }, []);
  return <div className="pdfvp" ref={vp}><div className="pdfdoc" ref={ref}>
    {paginas.map((p, i) => <section className="pg" key={i}>
      {p.grande ? <div className="hd"><img className="sym" src="/simbolo-claro.svg" alt="" /><img className="wm" src="/logotipo-branco.svg" alt="Seletto Seguros" />
        <h1 dangerouslySetInnerHTML={{ __html: p.titulo }} /><p>{p.sub}</p>
        <div className="meta">{p.meta.map(([a, b]) => <div key={a}>{a}<b>{b}</b></div>)}</div></div>
        : <div className="hd pq"><img className="sym" src="/simbolo-claro.svg" alt="" /><img className="wm" src="/logotipo-branco.svg" alt="Seletto Seguros" /></div>}
      <div className="in">{p.blocos}</div>
      <div className="ft"><div className="dc">{disc}</div>
        <span style={{ whiteSpace: 'nowrap' }}><b>{consultor.nome}</b> · {consultor.cargo}<br /><a className="wa" href={wa}><i>{ICONE}</i>WhatsApp {whatsTxt(consultor.whatsapp)}</a></span></div>
    </section>)}
  </div></div>;
}
