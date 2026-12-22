// Avisos e confirmações do sistema. Qualquer tela chama avisar('Salvo') ou await confirmar({...}); quem desenha é components/Tema.jsx.
let quem = null;
export const ouvir = q => { quem = q; return () => { if (quem === q) quem = null; }; };
export const avisar = (texto, o = {}) => quem?.aviso({ texto, ...o });
export const avisarErro = texto => avisar(texto, { erro: true });
// true se a pessoa confirmou
export const confirmar = o => quem ? quem.confirma(o) : Promise.resolve(window.confirm([o.titulo, o.texto].filter(Boolean).join('\n')));
