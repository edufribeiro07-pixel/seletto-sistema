'use client';
import { useState } from 'react';
import { MessageCircle, Copy } from 'lucide-react';
import { linkWhats } from '@/lib/contato';
import { avisar, avisarErro } from '@/lib/avisos';
import { ETAPAS_SDR, etapaNome, mensagemPara, RESULTADOS } from '@/lib/sdr';

export const corEtapa = k => (ETAPAS_SDR.find(e => e[0] === k) || [])[2] || '#a3abc2';
export const Etapa = ({ k }) => <span className="pill et"><i style={{ background: corEtapa(k) }} />{etapaNome(k)}</span>;
export const Temp = ({ t }) => <span className={`pill tp-${t.toLowerCase()}`}>{t}</span>;
export const copiar = t => (navigator.clipboard?.writeText(t) ?? Promise.reject()).then(() => avisar('Texto copiado.'), () => avisarErro('Não consegui copiar. Selecione o texto e copie.'));

// Mensagem pronta: dá para mudar antes de abrir. Quem envia é a pessoa, no WhatsApp dela.
export function Mensagem({ c, texto, setTexto }) {
  return <div><label htmlFor={'m' + c.id}>Mensagem (mude como quiser antes de abrir)</label>
    <textarea id={'m' + c.id} rows={7} value={texto} onChange={e => setTexto(e.target.value)} />
    <div className="acoes" style={{ marginTop: 10 }}><a className="btn verde" href={linkWhats(c.telefone, texto)} target="_blank" rel="noreferrer"><MessageCircle size={18} />Abrir no WhatsApp</a><button className="btn sec" onClick={() => copiar(texto)}><Copy size={16} />Copiar</button></div></div>;
}
export const useMensagem = c => { const [t, setT] = useState(null); return [t ?? (c ? mensagemPara(c) : ''), setT]; };

// O que aconteceu no contato: um toque registra, muda a etapa e marca o próximo retorno
export const Resultados = ({ onEscolher, ocupado, so }) => <div className="resultados" role="group" aria-label="O que aconteceu">{RESULTADOS.filter(r => !so || so.includes(r[0])).map(([k, t]) => <button key={k} className="btn sec pq" disabled={ocupado} onClick={() => onEscolher(k)}>{t}</button>)}</div>;
