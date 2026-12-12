'use client';
import '@/components/pdf.css';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { usuarioAtual } from '@/lib/dados';
import { montarTabelas } from '@/lib/pdf-layout.jsx';
import { TABELAS_COPART, TABELAS_CARENCIA } from '@/lib/coparticipacao';
import { CONSULTOR, linkWhats } from '@/lib/contato';
import PaginasPdf from '@/components/PaginasPdf';

const DISC_TAB = 'Tabelas estabelecidas pelas operadoras e sujeitas a alteração. Os valores e prazos que valem são os do contrato e das condições gerais do produto contratado.';

// Material avulso (sem cliente): coparticipação e/ou carências de uma ou de todas as operadoras
function Doc() {
  const q = useSearchParams(), r = useRouter();
  const [ok, setOk] = useState(false), [conteudo, setConteudo] = useState(q.get('c') || 'ambos'), [op, setOp] = useState(q.get('op') || '');
  useEffect(() => { usuarioAtual().then(u => u ? setOk(true) : r.replace('/login')); }, [r]);
  const lista = conteudo === 'cop' ? TABELAS_COPART : conteudo === 'car' ? TABELAS_CARENCIA : [...TABELAS_COPART, ...TABELAS_CARENCIA];
  const ops = [...new Set(lista.map(t => t.operadora))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const opValida = !op || ops.includes(op) ? op : '';
  useEffect(() => {
    const t = { cop: 'Coparticipação', car: 'Carências', ambos: 'Coparticipação e carências' }[conteudo];
    document.title = `Seletto - ${t}${opValida ? ' - ' + opValida : ''}`;
  }, [conteudo, opValida]);
  if (!ok) return null;
  const paginas = montarTabelas({ conteudo, operadora: opValida });
  const wa = linkWhats(CONSULTOR.whatsapp, `Olá, ${CONSULTOR.nome.split(' ')[0]}! Vi as tabelas da Seletto e quero tirar uma dúvida sobre plano de saúde.`);
  return <div className="fundo-pdf">
    <div className="barra-pdf">
      <Link href="/" style={{ color: 'inherit' }}>‹ Voltar</Link>
      <label htmlFor="ct" style={{ fontWeight: 700 }}>Tabela:</label>
      <select id="ct" value={conteudo} onChange={e => setConteudo(e.target.value)}>
        <option value="ambos">Coparticipação e carências</option>
        <option value="cop">Só coparticipação</option>
        <option value="car">Só carências</option>
      </select>
      <label htmlFor="op" style={{ fontWeight: 700 }}>Operadora:</label>
      <select id="op" value={opValida} onChange={e => setOp(e.target.value)}>
        <option value="">Todas</option>
        {ops.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <button onClick={() => window.print()}>Baixar PDF</button>
      <span style={{ fontSize: 13, opacity: .85 }}>Na janela que abrir, escolha "Salvar como PDF".</span>
    </div>
    <PaginasPdf paginas={paginas} wa={wa} disc={DISC_TAB} />
  </div>;
}
export default function Page() { return <Suspense><Doc /></Suspense>; }
