'use client';
import '@/components/pdf.css';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { lerCotacao, usuarioAtual, numeroTxt } from '@/lib/dados';
import { montarPaginas } from '@/lib/pdf-layout.jsx';
import { CONSULTOR, linkWhats, whatsTxt } from '@/lib/contato';

const ICONE = <svg viewBox="0 0 32 32" fill="#fff" aria-hidden="true"><path d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.2.6 4.4 1.7 6.3L3.2 29l7.3-1.9c1.8 1 3.9 1.5 5.9 1.5 7 0 12.7-5.7 12.7-12.6S23 3 16 3zm0 23.4c-1.9 0-3.7-.5-5.3-1.5l-.4-.2-4.3 1.1 1.2-4.2-.3-.4c-1.1-1.7-1.6-3.6-1.6-5.6C5.3 9.8 10.1 5 16 5s10.7 4.8 10.7 10.6S21.9 26.4 16 26.4zm5.9-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z" /></svg>;
const DISC = 'Valores e rede credenciada são estabelecidos pelas operadoras e podem mudar a qualquer momento. Os preços dependem da análise cadastral e da validação da operadora no momento da proposta.';

function Doc() {
  const { id } = useParams(), q = useSearchParams(), r = useRouter();
  const [c, setC] = useState(null), [erro, setErro] = useState(''), [modo, setModo] = useState(q.get('modo') || 'vr'), [tab, setTab] = useState(q.get('tab') !== '0'), [car, setCar] = useState(q.get('car') === '1');
  useEffect(() => { usuarioAtual().then(u => { if (!u) return r.replace('/login'); lerCotacao(id).then(x => x ? setC(x) : setErro('Cotação não encontrada.')); }); }, [id, r]);
  useEffect(() => { if (c) document.title = `Seletto - Cotação ${numeroTxt(c.numero)}${c.perfil.empresa || c.perfil.nome ? ' - ' + (c.perfil.empresa || c.perfil.nome) : ''}`; }, [c]);
  if (erro) return <p style={{ padding: 20 }}>{erro}</p>;
  if (!c) return null;
  const quem = c.perfil.empresa ? `Sou da ${c.perfil.empresa}` : c.perfil.nome ? `Aqui é ${c.perfil.nome}` : 'Tudo bem?';
  const wa = linkWhats(CONSULTOR.whatsapp, `Olá, ${CONSULTOR.nome.split(' ')[0]}! ${quem} e vi a cotação ${numeroTxt(c.numero)}. Gostei e quero conversar sobre a contratação.`);
  const paginas = montarPaginas(c, modo, { tabelaCopart: tab, tabelaCarencia: car });
  const temValores = c.opcoes.some(o => o.mods.length && o.incluir !== false);
  return <div className="fundo-pdf">
    <div className="barra-pdf">
      <label htmlFor="md" style={{ fontWeight: 700 }}>Conteúdo:</label>
      <select id="md" value={modo} onChange={e => setModo(e.target.value)}>
        {temValores && <option value="vr">Valores e rede credenciada</option>}
        {temValores && <option value="vf">Só valores por faixa etária</option>}
        <option value="r">Só rede credenciada</option>
      </select>
      {modo !== 'r' && <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={tab} onChange={e => setTab(e.target.checked)} />Tabela de coparticipação</label>}
      <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={car} onChange={e => setCar(e.target.checked)} />Carências</label>
      <button onClick={() => window.print()}>Baixar PDF</button>
      <span style={{ fontSize: 13, opacity: .85 }}>Na janela que abrir, escolha "Salvar como PDF".</span>
    </div>
    <div className="pdfdoc">
      {paginas.map((p, i) => <section className="pg" key={i}>
        {p.grande ? <div className="hd"><img className="sym" src="/simbolo-claro.svg" alt="" /><img className="wm" src="/logotipo-branco.svg" alt="Seletto Seguros" />
          <h1 dangerouslySetInnerHTML={{ __html: p.titulo }} /><p>{p.sub}</p>
          <div className="meta">{p.meta.map(([a, b]) => <div key={a}>{a}<b>{b}</b></div>)}</div></div>
          : <div className="hd pq"><img className="sym" src="/simbolo-claro.svg" alt="" /><img className="wm" src="/logotipo-branco.svg" alt="Seletto Seguros" /></div>}
        <div className="in">{p.blocos}</div>
        <div className="ft"><div className="dc">{DISC}</div>
          <span style={{ whiteSpace: 'nowrap' }}><b>{CONSULTOR.nome}</b> · {CONSULTOR.cargo}<br /><a className="wa" href={wa}><i>{ICONE}</i>WhatsApp {whatsTxt(CONSULTOR.whatsapp)}</a></span></div>
      </section>)}
    </div>
  </div>;
}
export default function Page() { return <Suspense><Doc /></Suspense>; }
