'use client';
import '@/components/pdf.css';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Moldura from '@/components/Moldura';
import { useFin, AvisoBanco, Exportar } from '@/components/fin';
import PaginasPdf from '@/components/PaginasPdf';
import BotaoPdf from '@/components/BotaoPdf';
import { nomeArquivo } from '@/lib/gerar-pdf';
import { montarRelatorio, RELATORIOS } from '@/lib/relatorio.jsx';
import { CONSULTOR, linkWhats } from '@/lib/contato';
import { dataTxt, hojeISO } from '@/lib/financeiro';

const DISC = 'Relatório interno da Seletto Seguros, gerado a partir dos lançamentos do sistema. Previsões de comissão são estimativas e dependem do pagamento das operadoras.';

function Rel() {
  const q = useSearchParams(), dados = useFin();
  const [r, setR] = useState(RELATORIOS.some(x => x[0] === q.get('r')) ? q.get('r') : 'geral');
  const nomeR = RELATORIOS.find(x => x[0] === r)[1];
  useEffect(() => { document.title = `Seletto - Relatório ${nomeR}`; }, [nomeR]);
  if (!dados.ok) return null;
  const paginas = montarRelatorio(r, dados), nome = nomeArquivo('Seletto', 'Relatório ' + nomeR, dataTxt(hojeISO()).replace(/\//g, '-'));
  return <>
    <div className="nao-imprime">
      <h1>Relatórios</h1>
      <AvisoBanco erro={dados.erro} />
      <div className="card painel-esc" style={{ marginBottom: 20 }}>
        <div><p className="rot">Qual relatório</p>
          <div className="logos-esc" role="group" aria-label="Relatório" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))' }}>{RELATORIOS.map(([v, t, d]) => <button key={v} className={r === v ? 'on' : ''} aria-pressed={r === v} onClick={() => setR(v)} style={{ height: 'auto', minHeight: 64, textAlign: 'left', placeItems: 'start', display: 'block' }}><span style={{ display: 'block' }}>{t}</span><span className="nota" style={{ fontWeight: 500, fontSize: 12 }}>{d}</span></button>)}</div></div>
        <div className="acoes"><span className="so-desk"><BotaoPdf nome={nome} chave={r} /></span><Exportar tipo={r} dados={dados} pq={false} soExcel /><span className="nota">{paginas.length} {paginas.length === 1 ? 'página' : 'páginas'}</span></div>
      </div>
      <p className="rot">Prévia</p>
    </div>
    <PaginasPdf paginas={paginas} wa={linkWhats(CONSULTOR.whatsapp)} disc={DISC} />
    <div className="fixo-mob nao-imprime"><BotaoPdf nome={nome} chave={r} /></div>
  </>;
}
export default function Page() { return <Moldura><Suspense><Rel /></Suspense></Moldura>; }
