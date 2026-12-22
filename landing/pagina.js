// ===== Ajustes da Seletto =====
const CONFIG = {
  whatsapp: '5571993764292',
  google: '',        // ID do Google (ex.: 'AW-123456789' ou 'G-XXXX'). Vazio = sem rastreamento.
  conversao: '',     // conversão do Google Ads (ex.: 'AW-123456789/AbCdEf'). Dispara no clique que abre o WhatsApp.
};
// Rede de referência em Salvador: mesmo cadastro do sistema de cotações (lib/catalogo-inicial.js).
const PLANOS = [
  ['amil', 'Amil Prata', 'Nacional', 'Bahia,Florence,Jorge Valente,Mater Dei,Santa Izabel,Santo Amaro'],
  ['amil', 'Amil S750 R1', 'Nacional', 'São Rafael,Aliança,Cardiopulmonar,Bahia,Jorge Valente,Mater Dei,Português,Santa Izabel,Santo Amaro,Florence'],
  ['bradesco', 'Bradesco Efetivo Plus', 'Nacional', 'São Rafael*,Agenor Paiva,Bahia,Jorge Valente,Mater Dei,Português,Santa Izabel,São Camilo,Aeroporto'],
  ['sulamerica', 'SulAmérica Direto Nacional', 'Nacional', 'São Rafael*,Agenor Paiva,Cidade,Bahia,Jorge Valente,Português,ProHope,Santa Izabel,Santo Amaro,Aeroporto'],
  ['sulamerica', 'SulAmérica Direto Salvador', 'Regional', 'Aeroporto,Agenor Paiva,Santa Izabel,Português'],
  ['unimed', 'Unimed Compacto', 'Nacional', 'Jorge Valente,Agenor Paiva,Bahia,Cidade,Mater Dei,Português,ProHope,Santa Izabel,Santo Amaro'],
  ['unimed', 'Unimed Completo', 'Nacional', 'São Rafael,Jorge Valente,Agenor Paiva,Bahia,Cidade,Mater Dei,Português,ProHope,Santa Izabel,Santo Amaro'],
  ['unimed', 'Unimed Novo Essencial', 'Regional', 'Jorge Valente,Bahia,Cidade,Mater Dei,ProHope'],
  ['proasa', 'Proasa ADV 300 e 400', 'Regional, por adesão', 'Agenor Paiva,Bahia,Português,Santa Izabel,Santo Amaro'],
].map(([op, nome, abr, r]) => ({ op, nome, abr, rede: r.split(',') }));
const CIDADE = document.body.dataset.cidade, NOME = document.body.dataset.nome, SALVADOR = CIDADE === 'salvador';
const HOSPITAIS = (SALVADOR ? [['São Rafael'], ['Aliança'], ['Português'], ['Santa Izabel'], ['Mater Dei'], ['Bahia', 'Hospital da Bahia'], ['Cardiopulmonar'], ['Jorge Valente'], ['Santo Amaro'], ['Agenor Paiva'], ['Cidade', 'Hospital da Cidade'], ['Aeroporto']]
  : [['Albert Einstein'], ['Sírio-Libanês'], ['Oswaldo Cruz'], ['Beneficência Portuguesa'], ['São Luiz'], ['Samaritano'], ['Santa Catarina'], ['HCor'], ['Nove de Julho'], ['Sabará Infantil'], ['Santa Paula'], ['Edmundo Vasconcelos']]).map(([id, nome]) => ({ id, nome: nome || id }));
// Anúncio: ?foco=mei | empresa | familia | trocar | cpf muda o título, subtítulo e pula a pergunta já respondida.
const FOCOS = {
  mei: { h1: `Plano de saúde para MEI em ${NOME}`, sub: 'Veja quais operadoras aceitam o seu MEI, quem da família pode entrar e quais hospitais cada plano tem.', caso: 'Tenho MEI' },
  empresa: { h1: `Plano de saúde empresarial em ${NOME}`, sub: 'Conte quem entra: sócios, funcionários e dependentes. A gente compara preço, rede e carência.', caso: 'Tenho empresa' },
  familia: { h1: `Plano de saúde familiar em ${NOME}`, sub: 'Conte as idades e o hospital que a família usa. A gente compara preço, rede e carência.', caso: 'É para minha família' },
  trocar: { h1: 'Quer trocar de plano de saúde? Compare antes de cancelar', sub: 'A gente confere carência e portabilidade e compara com o seu plano atual. Não cancele antes disso.', caso: 'Já tenho plano e quero trocar' },
  cpf: { h1: `Plano de saúde sem CNPJ em ${NOME}`, sub: 'Individual ou coletivo por adesão: conte sua idade e profissão e veja os caminhos para o seu caso.', caso: 'Não tenho CNPJ' },
};
const FAIXAS = ['0 a 18 anos', '19 a 33 anos', '34 a 48 anos', '49 a 58 anos', '59 ou mais'];

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const link = t => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`;
const el = (tag, props = {}, ...f) => { const e = Object.assign(document.createElement(tag), props); e.append(...f); return e; };

// ---- Medição (só liga com o ID preenchido) ----
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
if (CONFIG.google) {
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + CONFIG.google; document.head.append(s);
  gtag('js', new Date()); gtag('config', CONFIG.google);
}
const evento = (nome, onde) => { if (!CONFIG.google) return; gtag('event', nome, { onde }); if (nome === 'abrir_whatsapp' && CONFIG.conversao) gtag('event', 'conversion', { send_to: CONFIG.conversao }); };

// ---- Título conforme o anúncio ----
const foco = FOCOS[new URLSearchParams(location.search).get('foco')];
if (foco) {
  const fim = foco.h1.lastIndexOf(foco.h1.includes(' em ') ? ' em ' : ' Compare') + 1;
  $('#titulo').replaceChildren(foco.h1.slice(0, fim), el('mark', { textContent: foco.h1.slice(fim) }));
  $('#sub').textContent = foco.sub;
}

// ---- Links de WhatsApp ----
const oi = `Oi! Vim pelo site e quero cotar plano de saúde em ${NOME}.`;
const TEXTOS = { trocar: `Oi! Vim pelo site e quero mandar meu boleto para comparar. Cidade: ${NOME}.`, perguntas: `Oi! Vim pelo site e tenho uma dúvida sobre plano de saúde em ${NOME}.` };
$$('[data-zap]').forEach(a => { a.href = link(TEXTOS[a.dataset.zap] || oi); a.addEventListener('click', () => evento('abrir_whatsapp', a.dataset.zap)); });

// ---- Diagnóstico ----
const r = { caso: foco?.caso || '', atual: '', idades: FAIXAS.map(() => 0), hosp: [], nome: '' };
const TROCA = FOCOS.trocar.caso;
const roteiro = () => ['caso', ...(r.caso === TROCA ? ['atual'] : []), 'idades', 'hosp', 'nome'];
let passo = r.caso ? 1 : 0, sabido = !!r.caso, iniciou = false;
const total = () => r.idades.reduce((a, b) => a + b, 0);
const nomeHosp = id => HOSPITAIS.find(h => h.id === id)?.nome || id;
const mensagem = () => ['Oi! Quero minha cotação de plano de saúde.', r.nome.trim() && `Nome: ${r.nome.trim()}`, `Cidade: ${NOME}`, `Caso: ${r.caso}`, r.atual && `Plano atual: ${r.atual}`,
  `Pessoas: ${total()} (${FAIXAS.map((f, i) => r.idades[i] && `${r.idades[i]} de ${f}`).filter(Boolean).join(', ')})`, `Hospital: ${r.hosp.length ? r.hosp.map(nomeHosp).join(', ') : 'sem preferência'}`].filter(Boolean).join('\n');
const h2 = t => el('h2', { textContent: t, tabIndex: -1 }), dica = t => el('p', { className: 'dica', textContent: t });

function escolha(campo, titulo, opcoes, em2) {
  return [h2(titulo), el('div', { className: 'opc' + (em2 ? ' em2' : '') }, ...opcoes.map(o => {
    const b = el('button', { type: 'button', textContent: o, onclick: () => { r[campo] = o; if (campo === 'caso' && o !== TROCA) r.atual = ''; sabido = false; avanca(); } });
    b.setAttribute('aria-pressed', r[campo] === o); return b;
  }))];
}
const TELAS = {
  caso: () => escolha('caso', 'Qual é o seu caso?', ['Tenho MEI', 'Tenho empresa', 'É para minha família', 'Não tenho CNPJ', TROCA]),
  atual: () => escolha('atual', 'Qual é o seu plano hoje?', ['Amil', 'Bradesco Saúde', 'SulAmérica', 'Unimed', 'Hapvida', 'Outro'], true),
  idades: () => [h2('Quem vai entrar no plano?'),
    el('div', {}, ...FAIXAS.map((f, i) => {
      const o = el('output', { textContent: r.idades[i] });
      const muda = d => () => { r.idades[i] = Math.min(99, Math.max(0, r.idades[i] + d)); o.textContent = r.idades[i]; $('.vai').disabled = !total(); $('.vai').textContent = rotulo(); };
      const bt = (t, d, nome) => { const b = el('button', { type: 'button', textContent: t, onclick: muda(d) }); b.setAttribute('aria-label', `${nome} ${f}`); return b; };
      return el('div', { className: 'idade' }, el('span', { textContent: f }), el('div', {}, bt('−', -1, 'Tirar uma pessoa de'), o, bt('+', 1, 'Colocar uma pessoa de')));
    }))],
  hosp: () => [h2('Algum hospital não pode faltar?'), dica('Escolha quantos quiser, ou siga sem preferência.'),
    el('div', { className: 'opc em2' }, ...HOSPITAIS.slice(0, 8).map(h => {
      const b = el('button', { type: 'button', textContent: h.nome, onclick: () => { alterna(h.id); b.setAttribute('aria-pressed', r.hosp.includes(h.id)); $('.vai').textContent = rotulo(); } });
      b.setAttribute('aria-pressed', r.hosp.includes(h.id)); return b;
    }))],
  nome: () => {
    const res = el('div', { className: 'resumo', textContent: mensagem() });
    const z = el('a', { className: 'zap', textContent: 'Enviar pelo WhatsApp', href: link(mensagem()), target: '_blank', rel: 'noopener', onclick: () => evento('abrir_whatsapp', 'diagnostico') });
    const inp = el('input', { id: 'nome', autocomplete: 'given-name', value: r.nome, maxLength: 60, oninput: () => { r.nome = inp.value; res.textContent = mensagem(); z.href = link(mensagem()); } });
    return [h2('Pronto! É só enviar.'), el('label', {}, 'Seu nome (opcional)', inp), res, z];
  },
};
function rotulo() { const t = roteiro()[passo]; return t === 'idades' ? (total() ? `Continuar com ${total()} ${total() > 1 ? 'pessoas' : 'pessoa'}` : 'Coloque as idades') : r.hosp.length ? 'Continuar' : 'Sem preferência'; }
function alterna(id) { r.hosp = r.hosp.includes(id) ? r.hosp.filter(x => x !== id) : [...r.hosp, id]; pintaHosp(); }
function avanca() { if (!iniciou) { iniciou = true; evento('iniciar_diagnostico', CIDADE); } passo++; if (roteiro()[passo] === 'nome') evento('concluir_diagnostico', CIDADE); desenha(true); }
function desenha(foca) {
  const etapas = roteiro(), t = etapas[passo], cx = $('#qpasso');
  cx.classList.remove('entra'); cx.replaceChildren(...TELAS[t]()); void cx.offsetWidth; cx.classList.add('entra');
  if (passo === 1 && sabido) cx.prepend(el('div', { className: 'sabe' }, el('span', { textContent: r.caso }), el('button', { type: 'button', className: 'volta', textContent: 'alterar', onclick: () => { passo = 0; desenha(true); } })));
  const pe = el('div', { className: 'qpe' });
  if (passo && !(passo === 1 && sabido)) pe.append(el('button', { type: 'button', className: 'volta', textContent: 'Voltar', onclick: () => { passo--; desenha(true); } }));
  if (t === 'idades' || t === 'hosp') pe.append(el('button', { type: 'button', className: 'vai', textContent: rotulo(), disabled: t === 'idades' && !total(), onclick: avanca }));
  if (pe.childNodes.length) cx.append(pe);
  $('#qbarra').style.width = Math.max(6, passo / (etapas.length - 1) * 100) + '%';
  $('#qconta').textContent = passo ? `${passo + 1} de ${etapas.length}` : 'Menos de 1 minuto';
  if (foca) { cx.querySelector('h2').focus({ preventScroll: true }); const q = $('#diagnostico').getBoundingClientRect(); if (q.top < 70 || (innerWidth < 961 && q.bottom > innerHeight)) $('#diagnostico').scrollIntoView(); }
}
$('#diagnostico').addEventListener('submit', e => e.preventDefault());
$$('[data-foco]').forEach(a => a.addEventListener('click', () => { r.caso = FOCOS[a.dataset.foco].caso || ''; r.atual = ''; sabido = !!r.caso; passo = sabido ? 1 : 0; desenha(); }));

// ---- Hospitais x planos (a rede cadastrada é só de Salvador) ----
if (SALVADOR) $('#hplanos').append(...PLANOS.map(p => el('article', {}, el('img', { src: `img/${p.op}.webp`, alt: '', width: 92, height: 62 }), el('div', {}, el('b', { textContent: p.nome }), el('small')))));
function pintaHosp() {
  const sel = r.hosp, tem = (p, h) => p.rede.some(x => x.replace('*', '') === h), z = $('#hzap');
  $$('#hchips button').forEach(b => b.setAttribute('aria-pressed', sel.includes(b.dataset.id)));
  const nomes = sel.map(nomeHosp).join(' + ');
  z.textContent = sel.length ? 'Cotar com esses hospitais' : 'Me ajude a escolher';
  z.href = link(oi + (sel.length ? ` Hospitais: ${sel.map(nomeHosp).join(', ')}.` : ''));
  if (!SALVADOR) { $('#hachou').textContent = nomes; return; }
  const ok = PLANOS.map(p => sel.every(h => tem(p, h))), n = ok.filter(Boolean).length;
  $('#hachou').textContent = !sel.length ? 'Escolha um hospital para começar.' : n ? `${n} ${n > 1 ? 'planos têm' : 'plano tem'} ${nomes}` : `Nenhum destes planos tem ${nomes}. Pergunte por outros.`;
  $$('#hplanos article').forEach((a, i) => {
    a.className = !sel.length ? '' : ok[i] ? 'sim' : 'nao';
    a.querySelector('small').textContent = sel.includes('São Rafael') && PLANOS[i].rede.includes('São Rafael*') ? 'São Rafael só para pediatria' : `Abrangência ${PLANOS[i].abr.toLowerCase()}`;
  });
  $('#hplanos').classList.toggle('escolheu', sel.length > 0);
}
$('#hchips').append(...HOSPITAIS.map(h => { const b = el('button', { type: 'button', textContent: h.nome, onclick: () => { alterna(h.id); if (roteiro()[passo] === 'hosp') desenha(); } }); b.dataset.id = h.id; return b; }));
pintaHosp();
desenha();

// ---- Medidor de preço: só a tendência, sem valores ----
const painel = $('#painel'), NIVEIS = ['Mensalidade menor', 'Abaixo do meio', 'No meio', 'Acima do meio', 'Mensalidade maior'];
function mede() {
  const d = new FormData(painel), p = (+d.get('idade') / 3 * 3 + +d.get('quarto') + +d.get('copart') + +d.get('area')) / 6;
  $('#agulha').style.transform = `rotate(${-82 + p * 164}deg)`; $('#arco').style.strokeDashoffset = 96 - p * 96;
  $('#nivel').textContent = NIVEIS[Math.min(4, Math.floor(p * 5))];
}
painel.addEventListener('change', mede); painel.addEventListener('submit', e => e.preventDefault()); mede();

// ---- Vídeos: a prévia continua se mexendo até o completo estar pronto para tocar ----
let tocando;
const previas = $$('.tela').map(tela => {
  const id = tela.dataset.video, bt = tela.querySelector('button');
  const previa = el('video', { muted: true, loop: true, playsInline: true, preload: 'none', tabIndex: -1 }); previa.setAttribute('aria-hidden', 'true'); previa.dataset.src = `video/${id}-previa.mp4`; tela.prepend(previa);
  bt.onclick = () => {
    tocando?.pause(); evento('assistir_video', id); tela.classList.add('abrindo'); bt.disabled = true;
    const v = el('video', { src: `video/${id}.mp4`, controls: true, playsInline: true, preload: 'auto' }); v.style.opacity = 0; tela.append(v); tocando = v;
    v.onplay = () => { if (tocando !== v) tocando?.pause(); tocando = v; };
    v.onplaying = () => { v.style.opacity = 1; previa.remove(); bt.remove(); tela.classList.remove('abrindo'); };
    v.play().catch(() => { v.style.opacity = 1; bt.remove(); tela.classList.remove('abrindo'); });
  };
  return previa;
});
if (!calmo) {
  const carrega = v => { if (!v.src) { v.preload = 'auto'; v.src = v.dataset.src; } };
  const perto = new IntersectionObserver(([e]) => { if (e.isIntersecting) { perto.disconnect(); previas.forEach(carrega); } }, { rootMargin: '1800px 0px' }); perto.observe($('#videos'));
  const toca = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: s }) => { if (s) { carrega(v); v.play().catch(() => {}); } else v.pause(); }), { threshold: .3 }); previas.forEach(v => toca.observe(v));
}
const rolo = $('#rolo'), rola = d => rolo.scrollBy({ left: d * ($('.cartao').offsetWidth + 18) * 2, behavior: calmo ? 'auto' : 'smooth' });
$('#vant').onclick = () => rola(-1); $('#vprox').onclick = () => rola(1);
rolo.addEventListener('keydown', e => { if (e.target === rolo && /Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); rola(e.key === 'ArrowLeft' ? -1 : 1); } });
// Depois que o topo está pronto, busca o resto das fotos antes de a pessoa chegar nelas.
addEventListener('load', () => setTimeout(() => $$('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }), 300));

// ---- Conversa que se escreve sozinha e carimbo ----
if (!calmo) {
  const b = [...$('#chat').children]; let i = 2, t;
  b.slice(2).forEach(x => x.classList.add('falta'));
  const roda = () => { if (i < b.length) { b[i++].classList.remove('falta'); t = setTimeout(roda, 1100); } else t = setTimeout(() => { b.slice(2).forEach(x => x.classList.add('falta')); i = 2; t = setTimeout(roda, 700); }, 6000); };
  new IntersectionObserver(([e]) => { clearTimeout(t); if (e.isIntersecting) t = setTimeout(roda, 350); }, { threshold: .3 }).observe($('#chat'));
  const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('espera'); obs.unobserve(e.target); } }), { threshold: .6 });
  $$('h1,[data-carimbo],.comeca').forEach(x => { x.classList.add('espera'); obs.observe(x); });
}

// ---- Cabeçalho e botão fixo do celular ----
const topo = () => $('header').classList.toggle('cheio', scrollY > 30); addEventListener('scroll', topo, { passive: true }); topo();
const visiveis = new Set();
const obsFixo = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)); $('#fixo').classList.toggle('some', visiveis.size > 0); });
[$('#diagnostico'), ...$$('main .zap'), $('#hchips'), $('#painel'), $('.fecho')].forEach(x => obsFixo.observe(x));
