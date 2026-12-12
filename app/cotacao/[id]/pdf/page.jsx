'use client';
import '@/components/pdf.css';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { lerCotacao, usuarioAtual, numeroTxt } from '@/lib/dados';
import { montarPaginas } from '@/lib/pdf-layout.jsx';
import { CONSULTOR, linkWhats } from '@/lib/contato';
import PaginasPdf from '@/components/PaginasPdf';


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
      {modo !== 'r' && temValores && <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={tab} onChange={e => setTab(e.target.checked)} />Tabela de coparticipação</label>}
      <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={car} onChange={e => setCar(e.target.checked)} />Carências</label>
      <button onClick={() => window.print()}>Baixar PDF</button>
      <span style={{ fontSize: 13, opacity: .85 }}>Na janela que abrir, escolha "Salvar como PDF".</span>
    </div>
    <PaginasPdf paginas={paginas} wa={wa} />
  </div>;
}
export default function Page() { return <Suspense><Doc /></Suspense>; }
