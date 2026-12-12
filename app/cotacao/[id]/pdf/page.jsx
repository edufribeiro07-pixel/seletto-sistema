'use client';
import '@/components/pdf.css';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { lerCotacao, usuarioAtual, numeroTxt } from '@/lib/dados';
import { montarPaginas } from '@/lib/pdf-layout.jsx';
import { CONSULTOR, linkWhats } from '@/lib/contato';
import PaginasPdf from '@/components/PaginasPdf';
import Link from 'next/link';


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
    <div className="barra-pdf"><div className="in">
      <Link className="volta" href={`/cotacao/${id}`}>‹ Cotação</Link>
      <div className="seg s3" role="group" aria-label="O que vai no PDF">
        {[['vr', 'Valores e rede'], ['vf', 'Valores por faixa'], ['r', 'Só rede']].filter(x => temValores || x[0] === 'r').map(([v, t]) => <button key={v} className={modo === v ? 'on' : ''} aria-pressed={modo === v} onClick={() => setModo(v)}>{t}</button>)}
      </div>
      <div className="chips">
        {modo !== 'r' && temValores && <button className={`chip${tab ? ' on' : ''}`} aria-pressed={tab} onClick={() => setTab(!tab)}>Coparticipação</button>}
        <button className={`chip${car ? ' on' : ''}`} aria-pressed={car} onClick={() => setCar(!car)}>Carências</button>
      </div>
      <button className="btn" onClick={() => window.print()}>Baixar PDF</button>
    </div></div>
    <PaginasPdf paginas={paginas} wa={wa} />
  </div>;
}
export default function Page() { return <Suspense><Doc /></Suspense>; }
