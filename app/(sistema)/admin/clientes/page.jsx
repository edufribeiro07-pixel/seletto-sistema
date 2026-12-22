'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useFin, AvisoBanco, SITUACAO_CLS, Exportar } from '@/components/fin';
import { Titulo, Carregando, Iniciais, Vazio, Seg, Kpi } from '@/components/ui';
import { brl, norm } from '@/lib/format';
import { resumoContrato, reajusteDe, dataTxt, modalidadeNome, relatorioContratos, baixarCsv, hojeISO } from '@/lib/financeiro';
import { Users, Wallet, HandCoins, Hourglass } from 'lucide-react';
import { logoDe } from '@/lib/operadoras';

function Clientes() {
  const fin = useFin(), { ok, contratos, cfg, erro } = fin;
  const [q, setQ] = useState(''), [sit, setSit] = useState('');
  if (!ok) return <Carregando kpis={0} />;
  const l = contratos.map(c => ({ c, r: resumoContrato(c), a: reajusteDe(c, hojeISO(), cfg.avisoReajusteDias) }))
    .filter(({ c, r }) => (!q || norm([c.empresa, c.cnpj, c.responsavel, c.plano, c.operadora, c.telefone, c.cidade, c.proposta, c.indicadoPor, ...(c.beneficiarios || []).map(b => b.nome + ' ' + b.cpf)].join(' ')).includes(norm(q))) && (!sit || r.situacao === sit))
    .sort((a, b) => a.c.empresa.localeCompare(b.c.empresa, 'pt-BR'));
  const tot = l.reduce((a, x) => ({ rec: a.rec + x.r.recebido, falta: a.falta + x.r.falta, fat: a.fat + (x.c.cancelado ? 0 : Number(x.c.fatura) || 0) }), { rec: 0, falta: 0, fat: 0 });
  return <>
    <Titulo acoes={<><Exportar tipo="clientes" dados={fin} /><Link className="btn" href="/admin/clientes/novo">+ Novo cliente</Link></>}>Clientes</Titulo>
    <AvisoBanco erro={erro} />
    <div className="kpis"><Kpi icone={Users} valor={l.length} rotulo={l.length === 1 ? 'Cliente' : 'Clientes'} /><Kpi icone={Wallet} valor={brl(tot.fat)} rotulo="Faturas por mês" /><Kpi icone={HandCoins} tom="verde" valor={brl(tot.rec)} rotulo="Comissão recebida" /><Kpi icone={Hourglass} tom="ciano" valor={brl(tot.falta)} rotulo="Comissão a receber" /></div>
    <div className="card" style={{ marginBottom: 14 }}><div className="campos">
      <div><label htmlFor="bq">Buscar</label><input id="bq" value={q} onChange={e => setQ(e.target.value)} placeholder="Nome, CNPJ, beneficiário, telefone ou plano" /></div>
      <div><label htmlFor="bs">Situação</label><select id="bs" value={sit} onChange={e => setSit(e.target.value)}><option value="">Todas</option>{['A receber', 'Quitada', 'Cancelado'].map(s => <option key={s}>{s}</option>)}</select></div>
    </div></div>
    {!l.length ? <Vazio icone={Users} titulo="Nenhum cliente encontrado" /> : <div className="lista-c">{l.map(({ c, r, a }) => <Link key={c.id} href={`/admin/clientes/${c.id}`} className="item-c">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0 }}>
        <Iniciais nome={c.empresa} />
        <div style={{ minWidth: 0 }}><b>{c.empresa}</b><br /><span className="nota">{modalidadeNome(c.modalidade)} · {c.plano || c.operadora} · {c.vidas || '?'} vidas · {brl(c.fatura)}/mês</span>
          {a?.alerta && <div><span className="pill s-negociacao">Reajuste em {dataTxt(a.data)}</span></div>}</div></div>
      <div className="dir" style={{ display: 'flex', alignItems: 'center', gap: 22 }}>{logoDe(c.operadora) && <img className="so-desk" src={logoDe(c.operadora)} alt={c.operadora} style={{ height: 20, width: 66, objectFit: 'contain' }} />}<div><span className={`pill ${SITUACAO_CLS[r.situacao] || ''}`}>{r.situacao}</span><span className="nota" style={{ display: 'block', marginTop: 4 }}>{r.falta ? `falta ${brl(r.falta)}` : `recebido ${brl(r.recebido)}`}</span></div></div>
    </Link>)}</div>}
  </>;
}
export default function Page() { return <Clientes />; }
