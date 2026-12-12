'use client';
import { brl, faixaTxt } from '@/lib/format';
import { COPART_CURTO } from '@/lib/opcoes';
import { logoDe } from '@/lib/operadoras';
import { nomeProduto } from '@/lib/pdf-layout.jsx';

// Lista das opções lidas do Koter: incluir ou não, destaque, nome e acomodação
export default function Opcoes({ opcoes, set, destaque, setDestaque }) {
  const u = (i, patch) => set(opcoes.map((o, j) => j === i ? { ...o, ...patch } : o));
  return <div className="grid g2">
    {opcoes.map((o, i) => <div key={o.key} className={`op${o.incluir === false ? ' fora' : ''}${destaque === o.key ? ' dest' : ''}`}>
      <div className="cab">
        <div style={{ flex: 1 }}>
          {logoDe(o.operadora) && <img src={logoDe(o.operadora)} alt={o.operadora} style={{ height: 24, display: 'block', marginBottom: 4 }} />}<small>{o.operadora}{o.abrangencia ? ' · ' + (o.abrangencia === 'nacional' ? 'Nacional' : 'Regional') : ''}</small>
          <div><b style={{ color: 'var(--azul)', fontSize: 16 }}>{logoDe(o.operadora) ? nomeProduto(o) : o.nome}</b>{o.acomodacao && ' – ' + o.acomodacao}</div>
        </div>
        <label className="sr" htmlFor={'in' + i}>Incluir {o.nome}</label>
        <input id={'in' + i} type="checkbox" checked={o.incluir !== false} onChange={e => u(i, { incluir: e.target.checked })} title="Incluir na cotação" />
      </div>
      {!!o.mods.length && <div className="mods">{o.mods.map((m, k) => <span key={k}>{COPART_CURTO[m.tipo]}<b>{brl(m.total)}</b></span>)}</div>}
      {!!o.mods.length && <details><summary className="nota" style={{ cursor: 'pointer' }}>Valores por faixa</summary>
        <table className="tabela" style={{ fontSize: 13 }}><tbody>{o.mods[0].faixas.map((f, k) => <tr key={k}><td>{faixaTxt(f.faixa)}{f.vidas > 1 ? ` (${f.vidas})` : ''}</td>{o.mods.map((m, z) => <td key={z}>{brl(m.faixas[k]?.valor)}</td>)}</tr>)}</tbody></table>
      </details>}
      <div className="flex" style={{ fontSize: 13 }}>
        {!o.produtoId && <span className="tag am">Produto sem cadastro: rede veio do Koter</span>}
        {o.produtoId && o.redeDoKoter && <span className="tag am">Rede veio do Koter</span>}
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', margin: 0, fontWeight: 500, color: 'var(--tinta)', cursor: 'pointer' }}>
          <input type="radio" name="dest" checked={destaque === o.key} onChange={() => setDestaque(o.key)} style={{ width: 'auto', accentColor: 'var(--azul)' }} />Meu destaque</label>
        {destaque === o.key && <button type="button" className="btn sec pq" onClick={() => setDestaque(null)}>Tirar destaque</button>}
      </div>
    </div>)}
  </div>;
}
