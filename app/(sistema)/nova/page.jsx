'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Stepper, Step } from '@astryxdesign/core/Stepper';
import { FileUp, FileCheck2 } from 'lucide-react';
import { Titulo } from '@/components/ui';
import Perfil from '@/components/Perfil';
import Opcoes from '@/components/Opcoes';
import { listarProdutos, criarCotacao, lerContrato, lerContatoSdr, mudarContatoSdr, numeroTxt } from '@/lib/dados';
import { registrar, telTxt } from '@/lib/sdr';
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

  // nova cotação a partir de um contato do SDR; ao salvar, a etapa do contato muda sozinha
  useEffect(() => {
    const id = q.get('sdr'); if (!id) return;
    lerContatoSdr(id).then(c => { if (!c) return; setCli({ empresa: c.ficha.nome || telTxt(c.telefone) }); setPerfil(p => ({ ...p, nome: (c.ficha.nome || '').split(' ')[0], telefone: c.telefone, idades: (c.ficha.idades || []).join(', ') || p.idades })); }).catch(() => {});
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
      const sdr = q.get('sdr');
      if (sdr) await mudarContatoSdr(sdr, x => { const n = registrar(x, 'cotacao', { nota: `Cotação ${numeroTxt(c.numero)} criada no sistema` }); n.dados.cotacao_id = c.id; return n; }).catch(() => {});
      r.push(`/cotacao/${c.id}`);
    } catch (e) { setErro(e.message); setS(false); }
  }
  const n = ops.filter(o => o.incluir !== false).length;
  return <>
    <Titulo sub={cli ? `Para ${cli.empresa}. Os dados do cliente já vêm preenchidos.` : 'Do PDF do Koter até a mensagem pronta, em três passos.'}>Nova cotação</Titulo>
    <div style={{ marginBottom: 20 }}><Stepper activeStep={koter ? 1 : 0} label="Passos da cotação"><Step step={0} label="PDF do Koter" /><Step step={1} label="Opções e cliente" /><Step step={2} label="Mensagem e PDF" /></Stepper></div>
    <div className={`drop${on ? ' on' : ''}${koter && !lendo ? ' lido' : ''}${lendo ? ' lendo' : ''}`} onClick={() => inp.current.click()} onDragOver={e => { e.preventDefault(); setOn(true); }} onDragLeave={() => setOn(false)} onDrop={e => { e.preventDefault(); setOn(false); ler(e.dataTransfer.files[0]); }} role="button" tabIndex={0} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && inp.current.click()}>
      <span className={`ic ${koter && !lendo ? 't-verde' : 't-azul'}`}>{koter && !lendo ? <FileCheck2 size={22} /> : <FileUp size={28} />}</span>
      <span><b>{lendo ? 'Lendo o PDF…' : koter ? arq : 'Arraste aqui o PDF do Koter'}</b><br />
      <span className="nota">{koter && !lendo ? 'PDF lido. Clique para trocar de arquivo.' : 'ou clique para escolher o arquivo'}</span></span>
      <input ref={inp} type="file" accept="application/pdf" hidden onChange={e => ler(e.target.files[0])} />
    </div>
    {erro && <p className="erro" style={{ marginTop: 12 }}>{erro}</p>}
    {koter && <>
      <div className="aviso" style={{ margin: '16px 0' }}>
        Koter nº <b>{koter.cotacao || '—'}</b>{koter.dataCalculo && <> de {koter.dataCalculo}</>}: {koter.planos.length ? `${koter.planos.length} planos, juntados em ${ops.length} opções` : 'PDF só com a rede credenciada'}{koter.rede ? `, rede com ${koter.rede.hospitais.length} prestadores` : ''}.
        {koter.alertas.map((a, i) => <div key={i}>⚠️ {a}</div>)}
      </div>
      <h2 style={{ marginTop: 26 }}>Opções</h2>
      <p className="nota" style={{ marginTop: -8 }}>Desmarque o que não quiser mandar e escolha o seu destaque. Os produtos sem cadastro usam a rede do PDF do Koter; você pode cadastrá-los em Produtos.</p>
      <Opcoes opcoes={ops} set={setOps} destaque={dest} setDestaque={setDest} />
      <h2 style={{ marginTop: 30 }}>Cliente</h2>
      <div className="card"><Perfil perfil={perfil} set={setPerfil} hospitais={hospitaisDe(ops)} /></div>
      <div className="acoes" style={{ marginTop: 18 }}><button className="btn" onClick={salvar} disabled={!n || salvando}>{salvando ? 'Salvando…' : `Salvar e gerar mensagem (${n} ${n === 1 ? 'opção' : 'opções'})`}</button></div>
    </>}
  </>;
}
export default function Page() { return <Suspense><Nova /></Suspense>; }
