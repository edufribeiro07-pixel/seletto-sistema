'use client';
// Formulário com o perfil do cliente: muda saudação, avisos e argumentos da mensagem
export const TRAT = [['amigo', 'Meu amigo'], ['amiga', 'Minha amiga'], ['nome', 'Só pelo nome'], ['sr', 'Senhor'], ['sra', 'Senhora'], ['dr', 'Doutor'], ['dra', 'Doutora']];
export const PLANOS = [['nao', 'Não informou'], ['nenhum', 'Não tem plano'], ['sulamerica', 'SulAmérica'], ['panserv', 'Panserv'], ['hapvida', 'Hapvida'], ['proasa', 'Proasa'], ['amil', 'Amil'], ['bradesco', 'Bradesco Saúde'], ['unimed', 'Unimed'], ['outro', 'Outro plano']];

export default function Perfil({ perfil, set, hospitais = [] }) {
  const u = (k, v) => set({ ...perfil, [k]: v });
  const t = k => e => u(k, e.target.value);
  return <div>
    <div className="campos">
      <div><label htmlFor="pn">Nome do cliente</label><input id="pn" value={perfil.nome} onChange={t('nome')} placeholder="Como você chama no WhatsApp" /></div>
      <div><label htmlFor="pe">Empresa ou família (vai no PDF)</label><input id="pe" value={perfil.empresa} onChange={t('empresa')} placeholder="Ex.: Família Andrade" /></div>
      <div><label htmlFor="pt">WhatsApp do cliente</label><input id="pt" inputMode="tel" value={perfil.telefone} onChange={t('telefone')} placeholder="(71) 99999-9999" /></div>
      <div><label htmlFor="ptr">Tratamento</label><select id="ptr" value={perfil.trat} onChange={t('trat')}>{TRAT.map(x => <option key={x[0]} value={x[0]}>{x[1]}</option>)}</select></div>
      <div><label htmlFor="pi">Idades (opcional)</label><input id="pi" value={perfil.idades} onChange={t('idades')} placeholder="Ex.: 1, 46, 49, 68" /></div>
      <div><label htmlFor="pp">Plano atual</label><select id="pp" value={perfil.plano} onChange={t('plano')}>{PLANOS.map(x => <option key={x[0]} value={x[0]}>{x[1]}</option>)}</select></div>
      <div><label htmlFor="ph">Hospital de preferência</label><select id="ph" value={perfil.pref} onChange={t('pref')}><option value="">Nenhum</option>{hospitais.map(h => <option key={h} value={h}>{h}</option>)}</select></div>
    </div>
    <div className="chips" style={{ marginTop: 16 }}>{[['cnpjNovo', 'CNPJ com menos de 6 meses'], ['outroCnpj', 'Simulado com outro CNPJ'], ['aprox', 'Valores aproximados'], ['criancas', 'Tem criança (até 12 anos)']].map(([k, r]) => <button key={k} type="button" className={`chip${perfil[k] ? ' on' : ''}`} aria-pressed={!!perfil[k]} onClick={() => u(k, !perfil[k])}>{r}</button>)}</div>
  </div>;
}
