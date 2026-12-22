'use client';
import { useEffect, useState } from 'react';
import { listarProdutos, salvarProduto, excluirProduto } from '@/lib/dados';
import { avisar, avisarErro, confirmar } from '@/lib/avisos';
import { Plus } from 'lucide-react';
import { Titulo, Carregando } from '@/components/ui';
import { logoDe } from '@/lib/operadoras';

const VAZIO = { nome: '', operadora: '', abrangencia: 'nacional', apelidos: [], rede: [], diferencial: '', curto: '', cnpjMinMeses: 0, ativo: true };

function Editor({ p, fechar, salvo }) {
  const [f, setF] = useState({ ...p, apelidosTxt: (p.apelidos || []).join(', '), redeTxt: (p.rede || []).join('\n') }), [erro, setErro] = useState(''), [s, setS] = useState(false);
  const t = k => e => setF({ ...f, [k]: e.target.value });
  async function salvar(e) {
    e.preventDefault(); setS(true);
    try {
      const { apelidosTxt, redeTxt, ...resto } = f;
      const n = await salvarProduto({ ...resto, conferir: false, apelidos: apelidosTxt.split(',').map(x => x.trim()).filter(Boolean), rede: redeTxt.split('\n').map(x => x.trim()).filter(Boolean) });
      salvo(n);
    } catch (x) { setErro(x.message); setS(false); }
  }
  return <form className="card" onSubmit={salvar} >
    <h2>{p.id ? 'Editar produto' : 'Novo produto'}</h2>
    <div className="campos">
      <div><label htmlFor="fn">Nome</label><input id="fn" value={f.nome} onChange={t('nome')} required placeholder="Ex.: Amil Prata" /></div>
      <div><label htmlFor="fo">Operadora</label><input id="fo" value={f.operadora} onChange={t('operadora')} required placeholder="Ex.: Amil" /></div>
      <div><label htmlFor="fa">Abrangência</label><select id="fa" value={f.abrangencia} onChange={t('abrangencia')}><option value="nacional">Nacional</option><option value="regional">Regional</option></select></div>
      <div><label htmlFor="fk">Nomes no Koter (separe com vírgula)</label><input id="fk" value={f.apelidosTxt} onChange={t('apelidosTxt')} placeholder="Ex.: Efetivo Plus" /></div>
    </div>
    <div className="grid g2" style={{ marginTop: 12 }}>
      <div><label htmlFor="fr">Hospitais principais (um por linha)</label><textarea id="fr" rows={10} value={f.redeTxt} onChange={t('redeTxt')} placeholder={'⭐ Hospital São Rafael — apenas pediatria\nHospital da Bahia'} />
        <span className="nota">Comece com ⭐ para destacar. Use " — apenas pediatria" para observações. Se deixar vazio, o sistema usa a rede do PDF do Koter.</span></div>
      <div className="grid" style={{ alignContent: 'start' }}>
        <div><label htmlFor="fd">Diferencial (vai na mensagem e no PDF)</label><textarea id="fd" rows={4} value={f.diferencial} onChange={t('diferencial')} /></div>
        <div><label htmlFor="fc">Frase curta para o "meu destaque"</label><input id="fc" value={f.curto} onChange={t('curto')} placeholder="Ex.: aceitação no São Rafael para pediatria" /><span className="nota">Completa a frase "Eu daria uma atenção especial ao …, principalmente por …"</span></div>
        <div className="marcas">
          <label><input type="checkbox" checked={f.cnpjMinMeses >= 6} onChange={e => setF({ ...f, cnpjMinMeses: e.target.checked ? 6 : 0 })} />Não aceita CNPJ com menos de 6 meses</label>
          <label><input type="checkbox" checked={f.ativo !== false} onChange={e => setF({ ...f, ativo: e.target.checked })} />Ativo</label>
        </div>
      </div>
    </div>
    {erro && <p className="erro">{erro}</p>}
    <div className="acoes" style={{ marginTop: 14 }}><button className="btn" disabled={s}>Salvar</button><button type="button" className="btn sec" onClick={fechar}>Cancelar</button>
      {p.id && <button type="button" className="btn perigo pq" style={{ marginLeft: 'auto' }} onClick={async () => { if (await confirmar({ titulo: `Excluir ${p.nome}?`, texto: 'O produto sai do cadastro. As cotações já feitas continuam iguais.', acao: 'Excluir' })) { await excluirProduto(p.id); salvo(null, p.id); } }}>Excluir</button>}</div>
  </form>;
}

function Produtos() {
  const [l, setL] = useState(null), [ed, setEd] = useState(null);
  useEffect(() => { listarProdutos().then(setL); }, []);
  const ops = l ? [...new Set(l.map(p => p.operadora))].sort() : [];
  const salvo = (n, removido) => { setL(x => removido ? x.filter(p => p.id !== removido) : x.some(p => p.id === n.id) ? x.map(p => p.id === n.id ? n : p) : [...x, n]); setEd(null); };
  return <>
    <Titulo acoes={<button className="btn" onClick={() => setEd(VAZIO)}><Plus size={18} />Novo produto</button>} sub="O que você cadastra aqui entra em todas as cotações: hospitais principais, diferencial e regras. Os valores sempre vêm do PDF do Koter.">Produtos</Titulo>
    {ed && !ed.id && <Editor p={ed} fechar={() => setEd(null)} salvo={salvo} />}
    {!l ? <Carregando kpis={0} /> : ops.map(op => <div key={op} style={{ marginTop: 28 }}>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 14 }}>{logoDe(op) && <img src={logoDe(op)} alt="" style={{ height: 26, maxWidth: 96, objectFit: 'contain' }} />}{op}</h2>
      <div className="grid g3">{l.filter(p => p.operadora === op).map(p => ed?.id === p.id ? <div key={p.id} style={{ gridColumn: '1/-1' }}><Editor p={ed} fechar={() => setEd(null)} salvo={salvo} /></div> :
        <button key={p.id} className="op" style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit', opacity: p.ativo === false ? .5 : 1 }} onClick={() => setEd(p)}>
          <b style={{ fontSize: 16 }}>{p.nome}</b>
          <small>{p.abrangencia === 'regional' ? 'Regional' : 'Nacional'} · {p.rede.length ? `${p.rede.length} hospitais` : 'rede do Koter'}{p.cnpjMinMeses >= 6 ? ' · CNPJ 6 meses' : ''}{p.ativo === false ? ' · inativo' : ''}</small>
          {p.conferir && <span className="tag am" style={{ justifySelf: 'start' }}>Confira e complete</span>}
        </button>)}</div>
    </div>)}
  </>;
}
export default function Page() { return <Produtos />; }
