import { useEffect, useMemo, useState } from 'react';
import { usuarioAtual, contatosEquipe, numeroTxt } from '@/lib/dados';
import { CONSULTOR, consultorDe, linkWhats } from '@/lib/contato';
import { nomeArquivo } from '@/lib/gerar-pdf';

// Contato do rodapé (quem fez a cotação), link do WhatsApp e nome do arquivo. Usado na prévia e na tela cheia do PDF.
export function usePdfCotacao(c) {
  const [consultor, setCons] = useState(null), de = c?.criadoPor, tem = !!c;
  useEffect(() => { if (!tem) return; let vivo = true; Promise.all([usuarioAtual(), contatosEquipe()]).then(([u, eq]) => vivo && setCons(consultorDe(eq[de] || eq[u?.id]))).catch(() => vivo && setCons(CONSULTOR)); return () => { vivo = false; }; }, [tem, de]);
  return useMemo(() => {
    if (!c) return { pronto: false, consultor: CONSULTOR };
    const k = consultor || CONSULTOR, n = numeroTxt(c.numero), quem = c.perfil.empresa ? `Sou da ${c.perfil.empresa}` : c.perfil.nome ? `Aqui é ${c.perfil.nome}` : 'Tudo bem?';
    return { pronto: !!consultor, consultor: k, wa: linkWhats(k.whatsapp, `Olá, ${k.nome.split(' ')[0]}! ${quem} e vi a cotação ${n}. Gostei e quero conversar sobre a contratação.`), nome: nomeArquivo('Cotação Seletto', c.perfil.empresa || c.perfil.nome || n) };
  }, [c, consultor]);
}
