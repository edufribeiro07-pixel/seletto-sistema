'use client';
import Link from 'next/link';
import { Saudacao } from '@/components/Moldura';
import { useFin, AvisoBanco } from '@/components/fin';
import { brl } from '@/lib/format';
import { aniversariantes, mensagemAniversario } from '@/lib/ficha';
import { fraseDoMomento } from '@/lib/frases';
import { linkWhats, whatsCliente } from '@/lib/contato';
import { caixa, resumoContrato, reajusteDe, dataTxt, diasEntre, hojeISO, resultadoMes, mesNome } from '@/lib/financeiro';
import { Plus, HandCoins, Hourglass, Receipt } from 'lucide-react';
import { Kpi, Iniciais, Carregando, Vazio } from '@/components/ui';
import { GraficoCaixa } from '@/components/GraficoCaixa';

function Admin() {
  const { ok, contratos, despesas, retiradas, cfg, erro } = useFin();
  if (!ok) return <><Saudacao>Carregando o financeiro…</Saudacao><Carregando /></>;
  const cx = caixa(contratos, despesas, cfg, retiradas), hoje = hojeISO(), res = resultadoMes(contratos, despesas, retiradas, hoje.slice(0, 7));
  const parcelas = contratos.filter(c => !c.cancelado).flatMap(c => resumoContrato(c).parcelas.filter(p => !p.paga).map(p => ({ c, p }))).sort((a, b) => String(a.p.previsao).localeCompare(String(b.p.previsao)));
  const reaj = contratos.map(c => ({ c, r: reajusteDe(c, hoje, cfg.avisoReajusteDias) })).filter(x => x.r?.alerta).sort((a, b) => a.r.falta - b.r.falta);
  const aniv = aniversariantes(contratos), diaHoje = Number(hoje.slice(8, 10));
  const desp = despesas.filter(d => !d.pagoEm).sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));
  const quando = iso => { if (!iso) return 'sem data'; const d = diasEntre(hoje, iso); return d < 0 ? `atrasada ${-d} ${-d === 1 ? 'dia' : 'dias'}` : d === 0 ? 'hoje' : `em ${d} ${d === 1 ? 'dia' : 'dias'}`; };
  return <>
    <Saudacao acoes={<div className="acoes"><Link className="btn sec" href="/admin/relatorio">Relatórios</Link><Link className="btn" href="/admin/clientes/novo"><Plus size={18} />Novo cliente</Link></div>}>{fraseDoMomento({ tela: 'admin', aniversarioHoje: aniv.some(x => x.dia === diaHoje), atrasadas: parcelas.filter(x => x.p.previsao && x.p.previsao < hoje).length, aReceberMes: parcelas.filter(x => x.p.previsao && x.p.previsao.slice(0, 7) === hoje.slice(0, 7) && x.p.previsao >= hoje).reduce((a, x) => a + x.p.liquido, 0) })}</Saudacao>
    <AvisoBanco erro={erro} />
    {!contratos.length && !erro && <div className="aviso" style={{ marginBottom: 16 }}>Ainda não há clientes no financeiro. Use "Novo cliente" ou, numa cotação fechada, "Cadastrar no financeiro".</div>}
    <section className="heroi" aria-label="Saldo"><img src="/simbolo-claro.svg" alt="" />
      <div style={{ position: 'relative' }}><span className="rk">Saldo em conta</span><div className="maior">{brl(cx.saldo)}</div>
        <p>{cx.dataSaldo ? `Conferido em ${dataTxt(cx.dataSaldo)}. ` : ''}<Link href="/admin/config">Atualizar saldo</Link></p>
        <div className="conta-s">{(cx.entradas || cx.saidasDesp || cx.retPend) ? <><span>Conferido no banco</span><b>{brl(cx.saldoBase)}</b>{!!cx.entradas && <><span>Recebido depois</span><b>+ {brl(cx.entradas)}</b></>}{!!cx.saidasDesp && <><span>Despesas pagas</span><b>− {brl(cx.saidasDesp)}</b></>}{!!cx.retPend && <><span>Retiradas</span><b>− {brl(cx.retPend)}</b></>}</> : null}</div></div>
      <GraficoCaixa contratos={contratos} hoje={hoje} />
    </section>
    <div className="kpis">
      <Kpi icone={Hourglass} tom="ciano" valor={brl(cx.aReceber)} rotulo="Comissões a receber" />
      <Kpi icone={HandCoins} tom="verde" valor={brl(cx.recebidas)} rotulo="Já recebidas" nota="desde o início" />
      <Kpi icone={Receipt} tom="amarelo" valor={brl(cx.aPagar)} rotulo="Despesas a pagar" />
      <Kpi valor={<span className={cx.projetado < 0 ? 'atraso' : ''}>{brl(cx.projetado)}</span>} icone={HandCoins} rotulo="Saldo projetado" nota="saldo + a receber − a pagar" />
    </div>
    <div className="card" style={{ marginBottom: 18 }}><div className="entre"><h2 style={{ margin: 0 }}>Resultado de {mesNome(res.mes)}</h2><Link href="/admin/retiradas" className="nota">Ver retiradas</Link></div>
      <div className="degraus"><div><span>Recebido</span><b>{brl(res.recebido)}</b></div><div><span>Despesas pagas</span><b>{brl(res.despesas)}</b></div><div><span>Lucro</span><b>{brl(res.lucro)}</b></div><div><span>Retiradas</span><b>{brl(res.retiradas)}</b></div><div><span>Ficou na empresa</span><b className={res.sobra < 0 ? 'atraso' : ''}>{brl(res.sobra)}</b></div></div></div>
    {(reaj.length > 0 || aniv.length > 0) && <div className="grid g2" style={{ alignItems: 'start', marginBottom: 18 }}>
    {reaj.length > 0 && <div className="card"><h2>Reajustes chegando</h2>
      <div className="lista-c lisa">{reaj.map(({ c, r }) => <Link key={c.id} href={`/admin/clientes/${c.id}#reajuste`} className="item-c">
        <div className="quem"><Iniciais nome={c.empresa} /><span><b>{c.empresa}</b><small>{c.plano || c.operadora}</small></span></div>
        <div className="dir"><b>{dataTxt(r.data)}</b><span className="nota">{r.ano}º aniversário · {r.falta >= 0 ? `faltam ${r.falta} dias` : `passou há ${-r.falta} dias`}</span></div></Link>)}</div></div>}
    {aniv.length > 0 && <div className="card"><h2>Aniversariantes de {mesNome(hoje.slice(0, 7)).split(' ')[0]}</h2>
      <div className="lista-c lisa">{aniv.map((x, i) => { const tel = x.resp && whatsCliente(x.c.telefone); return <div key={i} className="item-c">
        <div><b>{x.nome}</b>{x.dia === diaHoje && <span className="pill s-fechada" style={{ marginLeft: 6 }}>hoje</span>}<br /><span className="nota">{String(x.dia).padStart(2, '0')}/{hoje.slice(5, 7)} · {x.resp ? 'responsável' : x.parentesco?.toLowerCase()} · <Link href={`/admin/clientes/${x.c.id}`}>{x.c.empresa}</Link></span></div>
        <div className="dir">{tel ? <a className="btn verde pq" href={linkWhats(tel, mensagemAniversario(x.nome))} target="_blank" rel="noreferrer">Dar parabéns</a> : <span className="nota">sem WhatsApp</span>}</div></div>; })}</div></div>}</div>}
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="card"><div className="entre" style={{ marginBottom: 8 }}><h2 style={{ margin: 0 }}>Próximas comissões</h2><Link href="/admin/comissoes" className="nota">Ver todas</Link></div>
        {!parcelas.length ? <Vazio icone={HandCoins} titulo="Nada a receber" /> : <div className="lista-c lisa">{parcelas.slice(0, 8).map(({ c, p }) => <Link key={c.id + p.n} href={`/admin/clientes/${c.id}`} className="item-c">
          <div className="quem"><Iniciais nome={c.empresa} /><span><b>{c.empresa}</b><small>{p.rotulo} · {c.operadora}</small></span></div>
          <div className="dir"><b>{brl(p.liquido)}</b><span className={`nota${p.previsao && p.previsao < hoje ? ' atraso' : ''}`}>{dataTxt(p.previsao)} · {quando(p.previsao)}</span></div></Link>)}</div>}</div>
      <div className="card"><div className="entre" style={{ marginBottom: 8 }}><h2 style={{ margin: 0 }}>Despesas a pagar</h2><Link href="/admin/despesas" className="nota">Ver todas</Link></div>
        {!desp.length ? <Vazio icone={Receipt} titulo="Nenhuma despesa pendente" /> : <div className="lista-c lisa">{desp.slice(0, 8).map(d => <div key={d.id} className="item-c">
          <div><b>{d.descricao}</b><br /><span className="nota">{d.categoria}</span></div>
          <div className="dir"><b>{brl(d.valor)}</b><span className={`nota${d.vencimento && d.vencimento < hoje ? ' atraso' : ''}`}>{dataTxt(d.vencimento)} · {quando(d.vencimento)}</span></div></div>)}</div>}</div>
    </div>
  </>;
}
export default function Page() { return <Admin />; }
