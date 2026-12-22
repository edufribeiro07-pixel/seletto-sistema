'use client';
import { useState } from 'react';
import { resumoContrato, addMeses, r2 } from '@/lib/financeiro';
import { brl } from '@/lib/format';

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// Comissões por mês: três meses para trás, o atual e três para a frente. Atrasadas aparecem no mês atual.
export function mesesCaixa(contratos, hoje) {
  const k0 = hoje.slice(0, 7), ms = [-3, -2, -1, 0, 1, 2, 3].map(n => ({ k: addMeses(k0 + '-01', n).slice(0, 7), rec: 0, pend: 0 })), m = new Map(ms.map(x => [x.k, x]));
  for (const c of contratos) for (const p of resumoContrato(c).parcelas) {
    if (p.paga) { const x = m.get(String(p.recebidoEm).slice(0, 7)); if (x) x.rec = r2(x.rec + p.recebidoVal); }
    else if (!c.cancelado && p.previsao) { const k = p.previsao.slice(0, 7), x = m.get(k < k0 ? k0 : k); if (x) x.pend = r2(x.pend + p.liquido); }
  }
  return ms;
}

export function GraficoCaixa({ contratos, hoje }) {
  const ms = mesesCaixa(contratos, hoje), [i, setI] = useState(3), a = ms[i], W = 560, H = 190, base = 162, max = Math.max(1, ...ms.map(m => m.rec + m.pend)), passo = W / ms.length, bw = 40, y = v => 132 * v / max;
  const nome = k => `${MES[k.slice(5) - 1]}/${k.slice(2, 4)}`;
  if (!ms.some(m => m.rec + m.pend)) return null;
  return <div className="graf">
    <div className="leg"><span><i style={{ background: '#4fe3f0' }} />Recebido</span><span><i style={{ background: 'rgba(255,255,255,.42)' }} />A receber</span></div>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={'Comissões por mês. ' + ms.map(m => `${nome(m.k)}: recebido ${brl(m.rec)}, a receber ${brl(m.pend)}`).join('; ')}>
      <line x1="0" x2={W} y1={base} y2={base} stroke="rgba(255,255,255,.3)" />
      {ms.map((m, j) => { const x = j * passo + (passo - bw) / 2, hr = y(m.rec), hp = y(m.pend), g = hr && hp ? 3 : 0; return <g key={m.k} onMouseEnter={() => setI(j)} onClick={() => setI(j)} style={{ cursor: 'pointer' }}>
        <rect className="alvo" x={j * passo} y="0" width={passo} height={H} fill="transparent" />
        {hr > 0 && <rect className="bar" x={x} y={base - hr} width={bw} height={hr} rx="5" fill="#4fe3f0" />}
        {hp > 0 && <rect className="bar" x={x} y={base - hr - g - hp} width={bw} height={hp} rx="5" fill="rgba(255,255,255,.42)" />}
        <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="14" fontWeight={j === i ? 700 : 500} fill={j === i ? '#fff' : '#d5daff'}>{nome(m.k)}</text></g>; })}
    </svg>
    <p style={{ marginTop: 6 }} aria-live="polite"><b style={{ color: '#fff' }}>{nome(a.k)}</b>: {brl(a.rec)} recebidos e {brl(a.pend)} a receber</p>
  </div>;
}
