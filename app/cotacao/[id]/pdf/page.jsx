'use client';
import '@/components/pdf.css';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { lerCotacao, usuarioAtual, contatosEquipe, numeroTxt } from '@/lib/dados';
import { montarPaginas } from '@/lib/pdf-layout.jsx';
import { CONSULTOR, consultorDe, linkWhats } from '@/lib/contato';
import PaginasPdf from '@/components/PaginasPdf';
import Link from 'next/link';
import BotaoPdf from '@/components/BotaoPdf';
import { nomeArquivo } from '@/lib/gerar-pdf';


function Doc() {
  const { id } = useParams(), q = useSearchParams(), r = useRouter();
  const [c, setC] = useState(null), [erro, setErro] = useState(''), [modo, setModo] = useState(q.get('modo') || 'vr'), [tab, setTab] = useState(q.get('tab') !== '0'), [car, setCar] = useState(q.get('car') === '1');
  const [cons, setCons] = useState(null);
  useEffect(() => { usuarioAtual().then(u => { if (!u) return r.replace('/login'); Promise.all([lerCotacao(id), contatosEquipe()]).then(([x, eq]) => { if (!x) return setErro('Cotação não encontrada.'); setCons(consultorDe(eq[x.criadoPor] || eq[u.id])); setC(x); }).catch(e => setErro(e.message)); }); }, [id, r]);
  useEffect(() => { if (c) document.title = `Cotação Seletto - ${c.perfil.empresa || c.perfil.nome || numeroTxt(c.numero)}`; }, [c]);
  if (erro) return <p style={{ padding: 20 }}>{erro}</p>;
  if (!c) return null;
  const quem = c.perfil.empresa ? `Sou da ${c.perfil.empresa}` : c.perfil.nome ? `Aqui é ${c.perfil.nome}` : 'Tudo bem?';
  const k = cons || CONSULTOR;
  const wa = linkWhats(k.whatsapp, `Olá, ${k.nome.split(' ')[0]}! ${quem} e vi a cotação ${numeroTxt(c.numero)}. Gostei e quero conversar sobre a contratação.`);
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
      <BotaoPdf nome={nomeArquivo('Cotação Seletto', c.perfil.empresa || c.perfil.nome || numeroTxt(c.numero))} chave={modo + tab + car} />
    </div></div>
    <PaginasPdf paginas={paginas} wa={wa} consultor={k} />
  </div>;
}
export default function Page() { return <Suspense><Doc /></Suspense>; }
