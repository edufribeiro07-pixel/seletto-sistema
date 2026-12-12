'use client';
import { useCallback, useEffect, useState } from 'react';
import { listarContratos, listarDespesas, lerConfigFin } from '@/lib/dados';
import { CONFIG_PADRAO } from '@/lib/financeiro';

// Carrega contratos, despesas e configurações do financeiro
export function useFin() {
  const [st, setSt] = useState({ ok: false, contratos: [], despesas: [], retiradas: [], cfg: CONFIG_PADRAO, erro: '' });
  const carregar = useCallback(async () => {
    try {
      const [contratos, despesas, cfg] = await Promise.all([listarContratos(), listarDespesas(), lerConfigFin()]);
      setSt({ ok: true, contratos, despesas: despesas.filter(d => d.tipo !== 'retirada'), retiradas: despesas.filter(d => d.tipo === 'retirada'), cfg: { ...CONFIG_PADRAO, ...(cfg || {}) }, erro: '' });
    } catch (e) { setSt(s => ({ ...s, ok: true, erro: e.message })); }
  }, []);
  useEffect(() => { carregar(); }, [carregar]);
  return { ...st, recarregar: carregar };
}

// Campo de porcentagem: mostra 6,5 e guarda 0.065
export function Pct({ id, value, onChange, placeholder }) {
  const [t, setT] = useState(value == null || value === '' ? '' : String(Math.round(value * 100000) / 1000).replace('.', ','));
  useEffect(() => { const n = parseFloat(String(t).replace(',', '.')); if ((isNaN(n) ? null : n / 100) !== (value == null || value === '' ? null : value)) setT(value == null || value === '' ? '' : String(Math.round(value * 100000) / 1000).replace('.', ',')); }, [value]); // eslint-disable-line
  return <div className="sufixo"><input id={id} inputMode="decimal" value={t} placeholder={placeholder} onChange={e => { setT(e.target.value); const n = parseFloat(e.target.value.replace(',', '.')); onChange(e.target.value.trim() === '' ? null : isNaN(n) ? value : n / 100); }} /><span>%</span></div>;
}

// Campo de dinheiro (aceita 1.234,56 ou 1234.56)
export function Dinheiro({ id, value, onChange, placeholder }) {
  const fmt = v => v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const [t, setT] = useState(fmt(value)), [foco, setFoco] = useState(false);
  useEffect(() => { if (!foco) setT(fmt(value)); }, [value, foco]);
  const parse = s => { const x = String(s).trim(); if (!x) return null; const n = parseFloat(x.includes(',') ? x.replace(/\./g, '').replace(',', '.') : x); return isNaN(n) ? null : n; };
  return <div className="prefixo"><span>R$</span><input id={id} inputMode="decimal" value={t} placeholder={placeholder} onFocus={() => setFoco(true)} onBlur={() => { setFoco(false); setT(fmt(parse(t))); }} onChange={e => { setT(e.target.value); onChange(parse(e.target.value)); }} /></div>;
}

export const SITUACAO_CLS = { 'Quitada': 's-fechada', 'A receber': 's-negociacao', 'Cancelado': 's-perdida', 'Sem parcelas': 's-perdida' };
export function AvisoBanco({ erro }) { return erro ? <div className="erro" style={{ marginBottom: 16 }}>{erro}</div> : null; }

// Botões de exportação: PDF (abre o relatório visual) e Excel
export function Exportar({ tipo, dados, pq = true, soExcel = false, opts = {} }) {
  const [st, setSt] = useState('');
  async function excel() { setSt('…'); try { const { baixarExcel } = await import('@/lib/excel'); await baixarExcel(tipo, dados, opts); setSt(''); } catch (e) { console.error(e); setSt(e.message === 'Escolha um cliente.' ? e.message : 'Erro ao gerar o Excel'); } }
  return <span className="acoes" style={{ gap: 8 }}>
    {!soExcel && <a className={`btn sec${pq ? ' pq' : ''}`} href={`/admin/relatorio?r=${tipo}`}>PDF</a>}
    <button className={`btn sec${pq ? ' pq' : ''}`} onClick={excel} disabled={st === '…'}>{st === '…' ? 'Gerando…' : soExcel ? 'Baixar Excel' : 'Excel'}</button>
    {st && st !== '…' && <span className="nota">{st}</span>}
  </span>;
}
