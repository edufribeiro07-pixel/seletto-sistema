'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Moldura from '@/components/Moldura';
import Perfil from '@/components/Perfil';
import Opcoes from '@/components/Opcoes';
import { listarProdutos, criarCotacao, lerContrato } from '@/lib/dados';
import { idadesTexto } from '@/lib/ficha';
import { montaOpcoes, opcoesSoRede, hospitaisDe } from '@/lib/opcoes';
import { PERFIL_PADRAO, CFG_PADRAO, idadesDe } from '@/lib/mensagem';

function Nova() {
  const [cat, setCat] = useState([]), [koter, setKoter] = useState(null), [ops, setOps] = useState([]), [dest, setDest] = useState(null);
  const [perfil, setPerfil] = useState(PERFIL_PADRAO), [lendo, setLendo] = useState(false), [erro, setErro] = useState(''), [arq, setArq] = useState(''), [on, setOn] = useState(false), [salvando, setS] = useState(false);
  const inp = useRef(), r = useRouter(), q = useSearchParams(), [cli, setCli] = useState(null);
  useEffect(() => { listarProdutos().then(setCat).catch(e => setErro(e.message)); }, []);
  // nova cotação a partir da ficha do cliente: já vem com nome, empresa, WhatsApp e idades
  useEffect(() => {
    const id = q.get('cliente'); if (!id) return;
    lerContrato(id).then(c => { if (!c) return; setCli(c); setPerfil(p => ({ ...p, nome: (c.responsavel || '').split(' ')[0], empresa: c.empresa || '', telefone: c.telefone || '', idades: idadesTexto(c.beneficiarios) || p.idades })); }).catch(() => {});
  }, [q]);

  async function ler(file) {
    if (!file) return; setErro(''); setLendo(true); setArq(file.name);
    try {
      const { lerPdfKoter } = await import('@/lib/koter-browser');
      const k = await lerPdfKoter(file);
      if (!k.planos.length && !k.rede) throw new Error('Não encontrei planos nem rede neste PDF. Ele foi baixado do Koter?');
      const o = k.planos.length ? montaOpcoes(k, cat) : opcoesSoRede(k, cat);
      setKoter(k); setOps(o); setDest(null);
    } catch (e) { setErro(e.message); setKoter(null); }
    setLendo(false);
  }
  async function salvar() {
    setS(true);
    try {
      const p = { ...perfil, criancas: perfil.criancas || idadesDe(perfil.idades).some(a => a <= 12) };
      const c = await criarCotacao({ perfil: p, cfg: { ...CFG_PADRAO, tipo: koter.planos.length ? 'cot' : 'rede' }, opcoes: ops, destaque: dest, koter: { cotacao: koter.cotacao, dataCalculo: koter.dataCalculo, alertas: koter.alertas, arquivo: arq } });
      r.push(`/cotacao/${c.id}`);
    } catch (e) { setErro(e.message); setS(false); }
  }
  const n = ops.filter(o => o.incluir !== false).length;
  return <>
    <h1>Nova cotação{cli && <span className="nota" style={{ fontSize: 16, fontFamily: 'var(--f-corpo)' }}> para {cli.empresa}</span>}</h1>
    <div className="passos"><span className={!koter ? 'on' : ''}>1. PDF do Koter</span><span className={koter ? 'on' : ''}>2. Opções e cliente</span><span>3. Mensagem e PDF</span></div>
    <div className={`drop${on ? ' on' : ''}`} onClick={() => inp.current.click()} onDragOver={e => { e.preventDefault(); setOn(true); }} onDragLeave={() => setOn(false)} onDrop={e => { e.preventDefault(); setOn(false); ler(e.dataTransfer.files[0]); }} role="button" tabIndex={0} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && inp.current.click()}>
      <b>{lendo ? 'Lendo o PDF…' : koter ? `${arq} lido` : 'Arraste aqui o PDF que você baixou do Koter'}</b>
      <span className="nota">{koter ? 'Clique para trocar de arquivo' : 'ou clique para escolher o arquivo'}</span>
      <input ref={inp} type="file" accept="application/pdf" hidden onChange={e => ler(e.target.files[0])} />
    </div>
    {erro && <p className="erro" style={{ marginTop: 12 }}>{erro}</p>}
    {koter && <>
      <div className="aviso" style={{ margin: '16px 0' }}>
        Koter nº <b>{koter.cotacao || '—'}</b>{koter.dataCalculo && <> de {koter.dataCalculo}</>}: {koter.planos.length ? `${koter.planos.length} planos, juntados em ${ops.length} opções` : 'PDF só com a rede credenciada'}{koter.rede ? `, rede com ${koter.rede.hospitais.length} prestadores` : ''}.
        {koter.alertas.map((a, i) => <div key={i}>⚠️ {a}</div>)}
      </div>
      <h2>Opções</h2>
      <p className="nota" style={{ marginTop: -6 }}>Desmarque o que não quiser mandar e escolha o seu destaque. Os produtos sem cadastro usam a rede do PDF do Koter; você pode cadastrá-los em Produtos.</p>
      <Opcoes opcoes={ops} set={setOps} destaque={dest} setDestaque={setDest} />
      <h2 style={{ marginTop: 24 }}>Cliente</h2>
      <div className="card"><Perfil perfil={perfil} set={setPerfil} hospitais={hospitaisDe(ops)} /></div>
      <div className="acoes" style={{ marginTop: 18 }}><button className="btn" onClick={salvar} disabled={!n || salvando}>{salvando ? 'Salvando…' : `Salvar e gerar mensagem (${n} ${n === 1 ? 'opção' : 'opções'})`}</button></div>
    </>}
  </>;
}
export default function Page() { return <Moldura><Suspense><Nova /></Suspense></Moldura>; }
