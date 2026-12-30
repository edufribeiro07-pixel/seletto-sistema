'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CommandPalette, CommandPaletteInput } from '@astryxdesign/core/CommandPalette';
import { FileSpreadsheet, Building2, Target } from 'lucide-react';
import { listarCotacoes, listarContratos, listarContatosSdr, numeroTxt, statusNome } from '@/lib/dados';
import { nomeDe, etapaNome, telTxt } from '@/lib/sdr';
import { norm } from '@/lib/format';

// Busca rápida (Ctrl K): telas, cotações e clientes
export default function Busca({ aberto, setAberto, admin, telas }) {
  const r = useRouter(), [dados, setDados] = useState([]), achados = useRef([]);
  const abre = v => { setAberto(false); if (v) r.push(v); };
  // Enter sem escolher com as setas abre o primeiro resultado
  const tecla = e => { if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.target.getAttribute('aria-activedescendant') || !e.target.value || !achados.current.length) return; e.preventDefault(); e.stopPropagation(); abre(achados.current[0].id); };
  useEffect(() => {
    if (!aberto) return; let vivo = true;
    Promise.all([listarCotacoes().catch(() => []), admin ? listarContratos().catch(() => []) : [], listarContatosSdr().catch(() => [])]).then(([cs, ks, ss]) => vivo && setDados([
      ...cs.map(c => ({ id: `/cotacao/${c.id}`, label: c.perfil.nome || c.perfil.empresa || 'Sem nome', auxiliaryData: { sub: [numeroTxt(c.numero), c.perfil.empresa, statusNome(c.status)].filter(Boolean).join(' · '), I: FileSpreadsheet, busca: `${c.perfil.telefone || ''}` } })),
      ...ks.map(c => ({ id: `/admin/clientes/${c.id}`, label: c.empresa || 'Sem nome', auxiliaryData: { sub: ['Cliente', c.operadora, c.plano].filter(Boolean).join(' · '), I: Building2, busca: `${c.cnpj || ''} ${c.responsavel || ''} ${c.telefone || ''}` } })),
      ...ss.map(c => ({ id: `/sdr/${c.id}`, label: nomeDe(c), auxiliaryData: { sub: ['SDR', etapaNome(c.etapa), telTxt(c.telefone)].join(' · '), I: Target, busca: `${c.telefone} ${c.ficha.cnpj || ''}` } })),
    ]));
    return () => { vivo = false; };
  }, [aberto, admin]);
  const fonte = useMemo(() => {
    const ts = telas.map(([h, t, I]) => ({ id: h, label: t, auxiliaryData: { sub: h.startsWith('/admin') ? 'Administrativo' : 'Comercial', I, busca: '' } }));
    const tudo = [...ts, ...dados];
    return { bootstrap: () => [...ts.slice(0, 5), ...dados.slice(0, 5)], search: q => { const n = norm(q); return achados.current = tudo.filter(x => norm(`${x.label} ${x.auxiliaryData.sub} ${x.auxiliaryData.busca}`).includes(n)).slice(0, 30); } };
  }, [telas, dados]);
  return <CommandPalette isOpen={aberto} onOpenChange={setAberto} label="Busca rápida" searchSource={fonte} onValueChange={abre}
    input={<div onKeyDownCapture={tecla}><CommandPaletteInput placeholder="Buscar cliente, cotação ou tela" /></div>} emptySearchText="Nada encontrado." emptyBootstrapText="Digite para buscar"
    renderItem={it => { const { I, sub } = it.auxiliaryData; return <span className="achado"><i><I size={17} /></i><span><b>{it.label}</b><small>{sub}</small></span></span>; }} />;
}
