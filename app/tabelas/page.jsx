'use client';
import '@/components/pdf.css';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Moldura, { useAcesso } from '@/components/Moldura';
import { montarTabelas } from '@/lib/pdf-layout.jsx';
import { TABELAS_COPART, TABELAS_CARENCIA } from '@/lib/coparticipacao';
import { logoDe } from '@/lib/operadoras';
import { consultorDe, linkWhats } from '@/lib/contato';
import { contatosEquipe } from '@/lib/dados';
import PaginasPdf from '@/components/PaginasPdf';
import BotaoPdf from '@/components/BotaoPdf';
import { nomeArquivo } from '@/lib/gerar-pdf';

const DISC_TAB = 'Tabelas estabelecidas pelas operadoras e sujeitas a alteração. Os valores e prazos que valem são os do contrato e das condições gerais do produto contratado.';
const TIPOS = [['ambos', 'As duas'], ['cop', 'Coparticipação'], ['car', 'Carências']];

// Material avulso (sem cliente): coparticipação e/ou carências de uma ou de todas as operadoras
function Doc() {
  const q = useSearchParams(), eu = useAcesso(), [eq, setEq] = useState({});
  useEffect(() => { contatosEquipe().then(setEq); }, []);
  const k = consultorDe(eq[eu.id]);
  const [conteudo, setConteudo] = useState(q.get('c') || 'ambos'), [op, setOp] = useState(q.get('op') || '');
  const lista = conteudo === 'cop' ? TABELAS_COPART : conteudo === 'car' ? TABELAS_CARENCIA : [...TABELAS_COPART, ...TABELAS_CARENCIA];
  const todas = [...new Set([...TABELAS_COPART, ...TABELAS_CARENCIA].map(t => t.operadora))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const tem = new Set(lista.map(t => t.operadora));
  const opValida = !op || tem.has(op) ? op : '';
  useEffect(() => {
    const t = { cop: 'Coparticipação', car: 'Carências', ambos: 'Coparticipação e carências' }[conteudo];
    document.title = `Seletto - ${t} - ${opValida || 'Todas as operadoras'}`;
  }, [conteudo, opValida]);
  const nome = nomeArquivo('Seletto', { cop: 'Tabela de coparticipação', car: 'Tabela de carências', ambos: 'Coparticipação e carências' }[conteudo], opValida || 'Todas as operadoras');
  const paginas = montarTabelas({ conteudo, operadora: opValida });
  const wa = linkWhats(k.whatsapp, `Olá, ${k.nome.split(' ')[0]}! Vi as tabelas da Seletto e quero tirar uma dúvida sobre plano de saúde.`);
  return <>
    <div className="nao-imprime">
      <h1>Tabelas</h1>
      <p className="nota" style={{ marginTop: -6 }}>Material para enviar sem cotação e sem nome de cliente.</p>
      <div className="card painel-esc" style={{ marginBottom: 20 }}>
        <div><p className="rot">O que enviar</p>
          <div className="seg s3" role="group" aria-label="O que enviar">{TIPOS.map(([v, t]) => <button key={v} className={conteudo === v ? 'on' : ''} aria-pressed={conteudo === v} onClick={() => setConteudo(v)}>{t}</button>)}</div></div>
        <div><p className="rot">Operadora</p>
          <div className="logos-esc" role="group" aria-label="Operadora">
            <button className={!opValida ? 'on' : ''} aria-pressed={!opValida} onClick={() => setOp('')}>Todas</button>
            {todas.map(o => <button key={o} className={opValida === o ? 'on' : ''} aria-pressed={opValida === o} disabled={!tem.has(o)} title={tem.has(o) ? o : `${o}: sem tabela de carências`} onClick={() => setOp(o)} style={tem.has(o) ? {} : { opacity: .35, cursor: 'default' }}>
              {logoDe(o) ? <img src={logoDe(o)} alt={o} /> : o}</button>)}
          </div></div>
        <div className="acoes"><span className="so-desk"><BotaoPdf nome={nome} chave={conteudo + opValida} /></span><span className="nota">{paginas.length} {paginas.length === 1 ? 'página' : 'páginas'}.</span></div>
      </div>
      <p className="rot">Prévia</p>
    </div>
    <PaginasPdf paginas={paginas} wa={wa} disc={DISC_TAB} consultor={k} />
    <div className="fixo-mob nao-imprime"><BotaoPdf nome={nome} chave={conteudo + opValida} /></div>
  </>;
}
export default function Page() { return <Moldura><Suspense><Doc /></Suspense></Moldura>; }
