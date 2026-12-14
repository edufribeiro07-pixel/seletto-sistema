'use client';
import Link from 'next/link';
import Moldura, { Saudacao } from '@/components/Moldura';
import { useFin, AvisoBanco } from '@/components/fin';
import { brl } from '@/lib/format';
import { aniversariantes, mensagemAniversario } from '@/lib/ficha';
import { fraseDoMomento } from '@/lib/frases';
import { linkWhats, whatsCliente } from '@/lib/contato';
import { caixa, resumoContrato, reajusteDe, dataTxt, diasEntre, hojeISO, resultadoMes, mesNome } from '@/lib/financeiro';

function Admin() {
  const { ok, contratos, despesas, retiradas, cfg, erro } = useFin();
  if (!ok) return null;
  const cx = caixa(contratos, despesas, cfg, retiradas), hoje = hojeISO(), res = resultadoMes(contratos, despesas, retiradas, hoje.slice(0, 7));
  const parcelas = contratos.filter(c => !c.cancelado).flatMap(c => resumoContrato(c).parcelas.filter(p => !p.paga).map(p => ({ c, p }))).sort((a, b) => String(a.p.previsao).localeCompare(String(b.p.previsao)));
  const reaj = contratos.map(c => ({ c, r: reajusteDe(c, hoje, cfg.avisoReajusteDias) })).filter(x => x.r?.alerta).sort((a, b) => a.r.falta - b.r.falta);
  const aniv = aniversariantes(contratos), diaHoje = Number(hoje.slice(8, 10));
  const desp = despesas.filter(d => !d.pagoEm).sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));
  const quando = iso => { if (!iso) return 'sem data'; const d = diasEntre(hoje, iso); return d < 0 ? `atrasada ${-d} ${-d === 1 ? 'dia' : 'dias'}` : d === 0 ? 'hoje' : `em ${d} ${d === 1 ? 'dia' : 'dias'}`; };
  return <>
    <Saudacao acoes={<div className="acoes"><Link className="btn sec" href="/admin/relatorio">Relatórios</Link><Link className="btn" href="/admin/clientes/novo">+ Novo cliente</Link></div>}>{fraseDoMomento({ tela: 'admin', aniversarioHoje: aniv.some(x => x.dia === diaHoje), atrasadas: parcelas.filter(x => x.p.previsao && x.p.previsao < hoje).length, aReceberMes: parcelas.filter(x => x.p.previsao && x.p.previsao.slice(0, 7) === hoje.slice(0, 7) && x.p.previsao >= hoje).reduce((a, x) => a + x.p.liquido, 0) })}</Saudacao>
    <div style={{ height: 16 }} />
    <AvisoBanco erro={erro} />
    {!contratos.length && !erro && <div className="aviso" style={{ marginBottom: 16 }}>Ainda não há clientes no financeiro. Use "+ Novo cliente" ou, numa cotação fechada, "Cadastrar no financeiro".</div>}
    <div className="kpis">
      <div><b>{brl(cx.saldo)}</b><span>saldo em conta{cx.entradas || cx.saidasDesp || cx.retPend ? ` (conferido ${brl(cx.saldoBase)}${cx.dataSaldo ? ` em ${dataTxt(cx.dataSaldo)}` : ''}${cx.entradas ? ` + ${brl(cx.entradas)} recebidos` : ''}${cx.saidasDesp ? ` − ${brl(cx.saidasDesp)} despesas` : ''}${cx.retPend ? ` − ${brl(cx.retPend)} retiradas` : ''})` : cx.dataSaldo ? ` (${dataTxt(cx.dataSaldo)})` : ''} · <Link href="/admin/config">atualizar</Link></span></div>
      <div><b>{brl(cx.recebidas)}</b><span>comissões já recebidas</span></div>
      <div><b>{brl(cx.aReceber)}</b><span>comissões a receber</span></div>
      <div><b>{brl(cx.aPagar)}</b><span>despesas a pagar</span></div>
      <div><b style={{ color: cx.projetado < 0 ? 'var(--vermelho)' : undefined }}>{brl(cx.projetado)}</b><span>saldo projetado (saldo + a receber − a pagar)</span></div>
    </div>
    <div className="card" style={{ marginBottom: 16 }}><div className="entre" style={{ marginBottom: 6 }}><h2 style={{ margin: 0 }}>Resultado de {mesNome(res.mes)}</h2><Link href="/admin/retiradas" className="nota">retiradas ›</Link></div>
      <div className="totais"><span>Comissões recebidas: <b>{brl(res.recebido)}</b></span><span>Despesas pagas: <b>{brl(res.despesas)}</b></span><span>Lucro: <b>{brl(res.lucro)}</b></span><span>Retiradas dos sócios: <b>{brl(res.retiradas)}</b></span><span>Ficou na empresa: <b style={{ color: res.sobra < 0 ? 'var(--vermelho)' : undefined }}>{brl(res.sobra)}</b></span></div></div>
    {reaj.length > 0 && <div className="card" style={{ marginBottom: 16 }}><h2>Reajustes chegando</h2>
      <div className="lista-c">{reaj.map(({ c, r }) => <Link key={c.id} href={`/admin/clientes/${c.id}#reajuste`} className="item-c alerta-r">
        <div><b>{c.empresa}</b><br /><span className="nota">{c.operadora} · {c.plano}</span></div>
        <div className="dir"><b>{dataTxt(r.data)}</b><span className="nota">{r.ano}º aniversário · {r.falta >= 0 ? `faltam ${r.falta} dias` : `passou há ${-r.falta} dias`}</span></div></Link>)}</div></div>}
    {aniv.length > 0 && <div className="card" style={{ marginBottom: 16 }}><h2>Aniversariantes de {mesNome(hoje.slice(0, 7)).split(' ')[0]}</h2>
      <div className="lista-c">{aniv.map((x, i) => { const tel = x.resp && whatsCliente(x.c.telefone); return <div key={i} className={`item-c${x.dia === diaHoje ? ' alerta-r' : ''}`}>
        <div><b>{x.nome}</b>{x.dia === diaHoje && <span className="pill s-fechada" style={{ marginLeft: 6 }}>hoje</span>}<br /><span className="nota">{String(x.dia).padStart(2, '0')}/{hoje.slice(5, 7)} · {x.resp ? 'responsável' : x.parentesco?.toLowerCase()} · <Link href={`/admin/clientes/${x.c.id}`}>{x.c.empresa}</Link></span></div>
        <div className="dir">{tel ? <a className="btn verde pq" href={linkWhats(tel, mensagemAniversario(x.nome))} target="_blank" rel="noreferrer">Dar parabéns</a> : <span className="nota">sem WhatsApp</span>}</div></div>; })}</div></div>}
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="card"><div className="entre" style={{ marginBottom: 8 }}><h2 style={{ margin: 0 }}>Próximas comissões</h2><Link href="/admin/comissoes" className="nota">ver todas ›</Link></div>
        {!parcelas.length ? <div className="vazio">Nada a receber.</div> : <div className="lista-c">{parcelas.slice(0, 8).map(({ c, p }) => <Link key={c.id + p.n} href={`/admin/clientes/${c.id}`} className="item-c">
          <div><b>{c.empresa}</b><br /><span className="nota">{p.rotulo} · {c.operadora}</span></div>
          <div className="dir"><b>{brl(p.liquido)}</b><span className={`nota${p.previsao && p.previsao < hoje ? ' atraso' : ''}`}>{dataTxt(p.previsao)} · {quando(p.previsao)}</span></div></Link>)}</div>}</div>
      <div className="card"><div className="entre" style={{ marginBottom: 8 }}><h2 style={{ margin: 0 }}>Despesas a pagar</h2><Link href="/admin/despesas" className="nota">ver todas ›</Link></div>
        {!desp.length ? <div className="vazio">Nenhuma despesa pendente.</div> : <div className="lista-c">{desp.slice(0, 8).map(d => <div key={d.id} className="item-c">
          <div><b>{d.descricao}</b><br /><span className="nota">{d.categoria}</span></div>
          <div className="dir"><b>{brl(d.valor)}</b><span className={`nota${d.vencimento && d.vencimento < hoje ? ' atraso' : ''}`}>{dataTxt(d.vencimento)} · {quando(d.vencimento)}</span></div></div>)}</div>}</div>
    </div>
  </>;
}
export default function Page() { return <Moldura><Admin /></Moldura>; }
