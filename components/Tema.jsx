'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Theme } from '@astryxdesign/core/theme';
import { LinkProvider } from '@astryxdesign/core/Link';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { ToastViewport, useToast } from '@astryxdesign/core/Toast';
import ptBR from '@astryxdesign/core/locales/pt-BR.generated.js';
import { selettoTheme } from '@/tema/seletto';
import { ouvir } from '@/lib/avisos';

// Mostra os avisos (canto da tela) e as confirmações pedidos em lib/avisos.js
function Avisos() {
  const toast = useToast(), [p, setP] = useState(null), [aberto, setAberto] = useState(false), t = useRef(toast), pend = useRef(null);
  t.current = toast;
  const responde = v => { setAberto(false); pend.current?.(v); pend.current = null; };
  useEffect(() => ouvir({
    aviso: o => t.current({ body: o.texto, type: o.erro ? 'error' : 'info', autoHideDuration: 4500, uniqueID: 'aviso', ...(o.acao ? { endContent: <button className="btn-toast" onClick={o.acao.fazer}>{o.acao.rotulo}</button> } : {}) }),
    confirma: o => new Promise(ok => { pend.current?.(false); pend.current = ok; setP(o); setAberto(true); }),
  }), []);
  return p && <AlertDialog isOpen={aberto} onOpenChange={a => { if (!a) responde(false); }} title={p.titulo} description={p.texto || ''} actionLabel={p.acao || 'Confirmar'} cancelLabel="Voltar" actionVariant={p.perigo === false ? 'primary' : 'destructive'} onAction={() => responde(true)} />;
}

export default function Tema({ children }) {
  return <InternationalizationProvider locale="pt-BR" messages={{ 'pt-BR': ptBR }}>
    <Theme theme={selettoTheme} mode="light"><LinkProvider component={Link}><ToastViewport position="bottomEnd">{children}<Avisos /></ToastViewport></LinkProvider></Theme>
  </InternationalizationProvider>;
}
