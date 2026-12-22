'use client';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { logoDe } from '@/lib/operadoras';

// Cabeçalho das telas: título, explicação e botões
export function Titulo({ children, sub, acoes, volta }) {
  return <div className="cabec">{volta}<div className="entre"><div><h1>{children}</h1>{sub && <p className="nota">{sub}</p>}</div>{acoes && <div className="acoes">{acoes}</div>}</div></div>;
}

// Número grande com rótulo. tom: azul, verde, amarelo ou cinza
export function Kpi({ icone: I, valor, rotulo, nota, tom = 'azul' }) {
  return <div className="kpi"><span className={`ic t-${tom}`} aria-hidden="true">{I && <I size={18} strokeWidth={2.2} />}</span><span className="rk">{rotulo}</span><b>{valor}</b>{nota && <small>{nota}</small>}</div>;
}

// Iniciais do cliente, com uma cor que não muda para o mesmo nome
const TONS = 6;
export function Iniciais({ nome, g }) {
  const p = String(nome || '?').replace(/^(dr|dra|sr|sra)\.?\s+/i, '').trim().split(/\s+/), t = [...String(nome || '?')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) % TONS;
  return <span className={`inic i${t}${g ? ' g' : ''}`} aria-hidden="true">{((p[0]?.[0] || '?') + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase()}</span>;
}

// Logos das operadoras de uma cotação, sem repetir
export function Logos({ ops }) {
  const u = [...new Set(ops.filter(Boolean))];
  return <span className="logos">{u.slice(0, 3).map(o => logoDe(o) ? <img key={o} src={logoDe(o)} alt={o} title={o} /> : <small key={o}>{o}</small>)}{u.length > 3 && <small>+{u.length - 3}</small>}</span>;
}

// Desenho da tela enquanto os dados chegam
export function Carregando({ kpis = 4, linhas = 5 }) {
  return <div role="status" aria-label="Carregando">
    {kpis > 0 && <div className="kpis">{Array.from({ length: kpis }, (_, i) => <div key={i} className="kpi"><Skeleton width={34} height={34} index={i} /><Skeleton width="60%" height={12} index={i} /><Skeleton width="80%" height={26} index={i} /></div>)}</div>}
    <div className="card" style={{ display: 'grid', gap: 18 }}>{Array.from({ length: linhas }, (_, i) => <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center' }}><Skeleton width={38} height={38} radius="rounded" index={i} /><div style={{ flex: 1, display: 'grid', gap: 8 }}><Skeleton width="38%" height={13} index={i} /><Skeleton width="22%" height={11} index={i} /></div><Skeleton width={90} height={16} index={i} /></div>)}</div>
  </div>;
}

export function Vazio({ icone: I, titulo, texto, acao }) {
  return <div className="vazio"><EmptyState isCompact title={titulo} description={texto} icon={I ? <I size={26} /> : undefined} actions={acao} /></div>;
}

// Escolha entre poucas opções, com a marca deslizando
export function Seg({ rotulo, valor, onChange, itens, cheio }) {
  return <div className={`seg${cheio ? ' cheio' : ''}`} role="group" aria-label={rotulo}>{itens.map(([v, t, n]) => <button key={v} type="button" className={valor === v ? 'on' : ''} aria-pressed={valor === v} onClick={() => onChange(v)}>{t}{n != null && <i>{n}</i>}</button>)}</div>;
}
