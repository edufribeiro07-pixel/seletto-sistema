'use client';
import '@/components/pdf.css';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { lerCotacao, usuarioAtual, numeroTxt } from '@/lib/dados';
import { montarPaginas } from '@/lib/pdf-layout.jsx';
import { usePdfCotacao } from '@/components/usePdfCotacao';
import { Seg } from '@/components/ui';
import PaginasPdf from '@/components/PaginasPdf';
import Link from 'next/link';
import BotaoPdf from '@/components/BotaoPdf';


function Doc() {
  const { id } = useParams(), q = useSearchParams(), r = useRouter();
  const [c, setC] = useState(null), [erro, setErro] = useState(''), [modo, setModo] = useState(q.get('modo') || 'vr'), [tab, setTab] = useState(q.get('tab') !== '0'), [car, setCar] = useState(q.get('car') === '1');
  const pdf = usePdfCotacao(c);
  useEffect(() => { usuarioAtual().then(u => u ? lerCotacao(id).then(x => x ? setC(x) : setErro('Cotação não encontrada.')) : r.replace('/login')).catch(e => setErro(e.message)); }, [id, r]);
  useEffect(() => { if (c) document.title = `Cotação Seletto - ${c.perfil.empresa || c.perfil.nome || numeroTxt(c.numero)}`; }, [c]);
  if (erro) return <p style={{ padding: 20 }}>{erro}</p>;
  if (!c) return null;
  const paginas = montarPaginas(c, modo, { tabelaCopart: tab, tabelaCarencia: car });
  const temValores = c.opcoes.some(o => o.mods.length && o.incluir !== false);
  return <div className="fundo-pdf">
    <div className="barra-pdf"><div className="in">
      <Link className="volta" href={`/cotacao/${id}`}>‹ Cotação</Link>
      <Seg rotulo="O que vai no PDF" valor={modo} onChange={setModo} itens={[['vr', 'Valores e rede'], ['vf', 'Por faixa etária'], ['r', 'Só rede']].filter(x => temValores || x[0] === 'r')} />
      <div className="chips">
        {modo !== 'r' && temValores && <button className={`chip${tab ? ' on' : ''}`} aria-pressed={tab} onClick={() => setTab(!tab)}>Coparticipação</button>}
        <button className={`chip${car ? ' on' : ''}`} aria-pressed={car} onClick={() => setCar(!car)}>Carências</button>
      </div>
      {pdf.pronto && <BotaoPdf nome={pdf.nome} chave={modo + tab + car} />}
    </div></div>
    <PaginasPdf paginas={paginas} wa={pdf.wa} consultor={pdf.consultor} />
  </div>;
}
export default function Page() { return <Suspense><Doc /></Suspense>; }
