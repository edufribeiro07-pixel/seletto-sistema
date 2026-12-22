'use client';
import '@/components/pdf.css';
import { cloneElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CONSULTOR, whatsTxt } from '@/lib/contato';

const ICONE = <svg viewBox="0 0 32 32" fill="#fff" aria-hidden="true"><path d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.2.6 4.4 1.7 6.3L3.2 29l7.3-1.9c1.8 1 3.9 1.5 5.9 1.5 7 0 12.7-5.7 12.7-12.6S23 3 16 3zm0 23.4c-1.9 0-3.7-.5-5.3-1.5l-.4-.2-4.3 1.1 1.2-4.2-.3-.4c-1.1-1.7-1.6-3.6-1.6-5.6C5.3 9.8 10.1 5 16 5s10.7 4.8 10.7 10.6S21.9 26.4 16 26.4zm5.9-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z" /></svg>;
export const DISC = 'Valores e rede credenciada são estabelecidos pelas operadoras e podem mudar a qualquer momento. Os preços dependem da análise cadastral e da validação da operadora no momento da proposta.';

// Divide os blocos nas páginas conforme a altura real de cada um na tela, para nada ficar embaixo do rodapé.
// Um plano é uma lista de páginas, e cada página é uma lista de { i: bloco, de, ate: linhas da tabela }.
const nLinhas = b => b.props?.linhas || 0;
const assinatura = blocos => blocos.map(nLinhas).join();
const planoInicial = paginas => { let i = 0; return paginas.map(p => p.blocos.map(b => ({ i: i++, de: 0, ate: nLinhas(b) }))); };
const MIN_LINHAS = 3;

function medir(doc, blocos) {
  const M = blocos.map(b => ({ h: 0, linhas: Array(nLinhas(b)).fill(0), cab: 0, cont: 0, pe: 0 })), util = {};
  let mm = 1;
  for (const pg of doc.querySelectorAll('.pg')) {
    const R = pg.getBoundingClientRect(), z = R.height / pg.offsetHeight || 1, y = e => e.getBoundingClientRect().top / z;
    mm = pg.offsetHeight / 297;
    const itens = [...pg.querySelector('.in').children]; // o último é só o marcador do fim
    util[pg.dataset.capa ? 'capa' : 'resto'] ??= y(pg.querySelector('.ft')) - y(itens[0]);
    itens.slice(0, -1).forEach((e, k) => {
      const m = M[e.dataset.b], fim = y(itens[k + 1]), ls = [...e.querySelectorAll('tr[data-linha]')];
      if (!m.linhas.length) { m.h = fim - y(e); return; }
      ls.forEach(l => { m.linhas[l.dataset.linha] = l.getBoundingClientRect().height / z; });
      const t0 = y(ls[0]); m.cont ||= t0 - y(e.querySelector('.tt') || e.querySelector('table'));
      if (ls[0].dataset.linha === '0') m.cab = t0 - y(e);
      const ult = ls.at(-1); if (+ult.dataset.linha === m.linhas.length - 1) m.pe = fim - ult.getBoundingClientRect().bottom / z;
    });
  }
  const resto = util.resto ?? util.capa + 60 * mm, plano = [[]]; let usado = 0;
  const cap = () => (plano.length === 1 ? util.capa : resto) - 3 * mm, // folga antes do rodapé
     nova = () => { plano.push([]); usado = 0; };
  M.forEach((m, i) => {
    if (!m.linhas.length) { if (plano.at(-1).length && usado + m.h > cap()) nova(); plano.at(-1).push({ i, de: 0, ate: 0 }); usado += m.h; return; }
    let de = 0; const n = m.linhas.length;
    while (de < n) {
      const cab = de ? m.cont : m.cab, livre = cap() - usado, soma = m.linhas.slice(de).reduce((a, h) => a + h, 0);
      if (cab + soma + m.pe <= livre) { plano.at(-1).push({ i, de, ate: n }); usado += cab + soma + m.pe; break; }
      let ate = de, h = cab; while (ate < n && h + m.linhas[ate] <= livre) h += m.linhas[ate++];
      ate = Math.min(ate, n - MIN_LINHAS); // não deixa uma ou duas linhas sozinhas na página seguinte
      const vazia = !plano.at(-1).length;
      // só começa a tabela no fim da página se couber um bom pedaço dela
      if (!vazia && (ate - de < MIN_LINHAS || livre < 80 * mm)) { nova(); continue; }
      ate = Math.max(ate, de + 1); plano.at(-1).push({ i, de, ate }); de = ate; nova();
    }
  });
  return plano;
}

// Páginas A4 com o cabeçalho e o rodapé da Seletto
export default function PaginasPdf({ paginas: previstas, wa, disc = DISC, consultor = CONSULTOR, aoContar }) {
  const ref = useRef(null), vp = useRef(null);
  const [medido, setMedido] = useState(null), [, setFontes] = useState(false), voltas = useRef({});
  const blocos = previstas.flatMap(p => p.blocos), sig = assinatura(blocos);
  const plano = medido?.sig === sig ? medido.plano : planoInicial(previstas);
  const paginas = plano.map((itens, k) => ({ ...(k ? { grande: false, ref: previstas[0].ref } : previstas[0]), itens }));
  useEffect(() => { document.fonts?.ready.then(() => setFontes(true)); }, []);
  useLayoutEffect(() => {
    const v = voltas.current; if (v.de !== previstas) { v.de = previstas; v.n = 0; }
    const novo = medir(ref.current, blocos);
    if (v.n++ < 6 && JSON.stringify(novo) !== JSON.stringify(plano)) setMedido({ sig, plano: novo });
  });
  useEffect(() => { aoContar?.(plano.length); }, [plano.length]); // eslint-disable-line react-hooks/exhaustive-deps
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
  // botões de WhatsApp que ficam dentro das páginas
  useEffect(() => { ref.current?.querySelectorAll('a[data-wa]').forEach(a => { a.href = wa; }); });
  return <div className="pdfvp" ref={vp}><div className={`pdfdoc${consultor.whatsapp === CONSULTOR.whatsapp ? ' com-edu' : ''}`} ref={ref}>
    {paginas.map((p, i) => <section className="pg" key={i} data-capa={p.grande ? 1 : undefined}>
      {p.grande && p.foto ? <div className={`hd foto${p.sobe ? ' sobe' : ''}`}><div className="img" /><div className="veu" /><img className="wm" src="/logotipo-branco.svg" alt="Seletto Seguros" /><span className="num">{p.numero}</span>
        <div className="base"><p className="oque">{p.oque}</p><h1 className={p.nome.length > 44 ? 'pp' : p.nome.length > 24 ? 'p' : ''}>{p.nome}</h1><p>{p.linha}</p></div></div>
        : p.grande ? <div className="hd"><img className="sym" src="/simbolo-claro.svg" alt="" /><img className="wm" src="/logotipo-branco.svg" alt="Seletto Seguros" />
        <h1 dangerouslySetInnerHTML={{ __html: p.titulo }} /><p>{p.sub}</p>
        <div className="meta">{p.meta.map(([a, b]) => <div key={a}><span>{a}</span><b>{b}</b></div>)}</div></div>
        : <div className="hd pq"><img className="wm" src="/logotipo-azul.svg" alt="Seletto Seguros" /><span>{p.ref}</span></div>}
      <div className="in">{p.itens.map(({ i: b, de, ate }) => <div key={b + '-' + de} data-b={b}>{ate ? cloneElement(blocos[b], { de, ate }) : blocos[b]}</div>)}<div className="fim-in" /></div>
      <div className="ft"><div className="dc">{disc}</div>
        <span className="quem-ft"><b>{consultor.nome}</b>{consultor.cargo}<br /><a className="wa" href={wa}><i>{ICONE}</i>{whatsTxt(consultor.whatsapp)}</a></span><span className="np">{i + 1}/{paginas.length}</span></div>
    </section>)}
  </div></div>;
}
