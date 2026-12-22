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
const HOSPITAIS = [['São Rafael'], ['Aliança'], ['Português'], ['Santa Izabel'], ['Mater Dei'], ['Bahia', 'Hospital da Bahia'], ['Cardiopulmonar'], ['Jorge Valente'], ['Santo Amaro'], ['Agenor Paiva'], ['Cidade', 'Hospital da Cidade'], ['Aeroporto']].map(([id, nome]) => ({ id, nome: nome || id }));
const VIDEOS = [['eduardo', 'Quem é o Eduardo e como a Seletto trabalha'], ['cnpj', 'Tenho MEI: plano pelo CNPJ sai mais barato?'], ['carencia', 'O que é carência e como reduzir'], ['sem-cnpj', 'Não tenho CNPJ. Consigo um plano?'], ['coparticipacao', 'Coparticipação: economia ou armadilha?'], ['enfermaria', 'Enfermaria ou apartamento: qual escolher?']];
// Título conforme o anúncio: seletto.../?foco=mei | empresa | familia | trocar | cpf
const FOCOS = {
  mei: ['Plano de saúde para MEI em Salvador, sem complicação', 'Nem toda operadora aceita MEI. A gente filtra as que aceitam e compara preço, hospitais e carência para você e sua família. Gratuito e sem compromisso.', { quem: 'Para mim', cnpj: 'Tenho MEI' }],
  empresa: ['Plano de saúde empresarial em Salvador, comparado para você', 'Conte quem vai entrar no plano. A gente compara as operadoras e mostra preço, hospitais e carência lado a lado. Gratuito e sem compromisso.', { quem: 'Para minha empresa' }],
  familia: ['Plano de saúde para a família em Salvador', 'Diga as idades e o hospital que não pode faltar. A gente compara as operadoras e explica as diferenças. Gratuito e sem compromisso.', { quem: 'Para minha família' }],
  trocar: ['Seu plano de saúde subiu? Compare antes de pagar o próximo', 'A gente analisa seu plano atual, compara com as outras operadoras e te diz se vale trocar, sem você cancelar nada antes. Gratuito e sem compromisso.', { quem: 'Já tenho e quero comparar' }],
  cpf: ['Plano de saúde em Salvador mesmo sem CNPJ', 'Individual ou coletivo por adesão: a gente encontra o caminho para o seu perfil e compara as opções. Gratuito e sem compromisso.', { quem: 'Para mim', cnpj: 'Não tenho' }],
};
const FAIXAS = ['0 a 18 anos', '19 a 33 anos', '34 a 48 anos', '49 a 58 anos', '59 ou mais'];

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const link = t => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`;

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
if (foco) { $('#titulo').textContent = foco[0]; $('#sub').textContent = foco[1]; }

// ---- Links de WhatsApp ----
const TEXTOS = { topo: 'Oi! Vim pelo site e quero comparar planos de saúde.', conversa: 'Oi! Vim pelo site e quero enviar meu boleto para o Diagnóstico Seletto.', perguntas: 'Oi! Vim pelo site e tenho uma dúvida sobre plano de saúde.' };
$$('[data-zap]').forEach(a => { a.href = link(TEXTOS[a.dataset.zap] || TEXTOS.topo); a.addEventListener('click', () => evento('abrir_whatsapp', a.dataset.zap)); });

// ---- Diagnóstico ----
const vazio = () => ({ quem: '', cnpj: '', atual: '', idades: FAIXAS.map(() => 0), hosp: [], nome: '' });
const r = Object.assign(vazio(), foco?.[2]);
let passo = 0, iniciou = false;
const roteiro = () => ['quem', ...(r.quem.startsWith('Já') ? ['atual'] : []), 'cnpj', 'idades', 'hosp', 'nome'];
const total = () => r.idades.reduce((a, b) => a + b, 0);
const nomeHosp = id => HOSPITAIS.find(h => h.id === id)?.nome || id;
const mensagem = () => ['Oi! Quero meu Diagnóstico Seletto gratuito.', r.nome.trim() && `Nome: ${r.nome.trim()}`, `Plano: ${r.quem}`, r.atual && `Plano atual: ${r.atual}`, `CNPJ: ${r.cnpj}`,
  `Pessoas: ${total()} (${FAIXAS.map((f, i) => r.idades[i] && `${r.idades[i]} de ${f}`).filter(Boolean).join(', ')})`, `Hospital: ${r.hosp.length ? r.hosp.map(nomeHosp).join(', ') : 'sem preferência'}`].filter(Boolean).join('\n');
const el = (tag, props = {}, ...f) => { const e = Object.assign(document.createElement(tag), props); e.append(...f); return e; };

function escolha(campo, titulo, opcoes, dica, em2) {
  return [el('h2', { textContent: titulo, tabIndex: -1 }), dica && el('p', { className: 'dica', textContent: dica }),
    el('div', { className: 'ops' + (em2 ? ' em2' : '') }, ...opcoes.map(o => {
      const b = el('button', { type: 'button', textContent: o, onclick: () => { r[campo] = o; if (campo === 'quem' && !o.startsWith('Já')) r.atual = ''; avanca(); } });
      b.setAttribute('aria-pressed', r[campo] === o); return b;
    }))];
}
const TELAS = {
  quem: () => escolha('quem', 'Para quem é o plano?', ['Para mim', 'Para minha família', 'Para minha empresa', 'Já tenho e quero comparar']),
  atual: () => escolha('atual', 'Qual é o seu plano hoje?', ['Amil', 'Bradesco Saúde', 'SulAmérica', 'Unimed', 'Hapvida', 'Proasa', 'Outro'], '', true),
  cnpj: () => escolha('cnpj', 'Você tem CNPJ?', ['Tenho MEI', 'Tenho empresa', 'Não tenho'], 'Com CNPJ, abre o caminho do plano empresarial, que costuma custar menos.'),
  idades: () => [el('h2', { textContent: 'Quem vai entrar?', tabIndex: -1 }), el('p', { className: 'dica', textContent: 'A idade é o que mais muda o preço.' }),
    el('div', {}, ...FAIXAS.map((f, i) => {
      const o = el('output', { textContent: r.idades[i] });
      const muda = d => () => { r.idades[i] = Math.min(99, Math.max(0, r.idades[i] + d)); o.textContent = r.idades[i]; $('.vai').disabled = !total(); $('.vai').textContent = rotulo(); };
      const bt = (t, d, nome) => { const b = el('button', { type: 'button', textContent: t, onclick: muda(d) }); b.setAttribute('aria-label', `${nome} ${f}`); return b; };
      return el('div', { className: 'idade' }, el('span', { textContent: f }), el('div', {}, bt('−', -1, 'Tirar uma pessoa de'), o, bt('+', 1, 'Colocar uma pessoa de')));
    }))],
  hosp: () => [el('h2', { textContent: 'Algum hospital não pode faltar?', tabIndex: -1 }), el('p', { className: 'dica', textContent: 'Escolha quantos quiser ou pule.' }),
    el('div', { className: 'ops em2' }, ...HOSPITAIS.slice(0, 8).map(h => {
      const b = el('button', { type: 'button', textContent: h.nome, onclick: () => { alterna(h.id); b.setAttribute('aria-pressed', r.hosp.includes(h.id)); $('.vai').textContent = rotulo(); } });
      b.setAttribute('aria-pressed', r.hosp.includes(h.id)); return b;
    }))],
  nome: () => {
    const res = el('div', { className: 'resumo', textContent: mensagem() });
    const z = el('a', { className: 'zap', textContent: 'Receber no WhatsApp', href: link(mensagem()), target: '_blank', rel: 'noopener', onclick: () => evento('abrir_whatsapp', 'diagnostico') });
    const inp = el('input', { id: 'nome', autocomplete: 'given-name', value: r.nome, maxLength: 60, oninput: () => { r.nome = inp.value; res.textContent = mensagem(); z.href = link(mensagem()); } });
    return [el('h2', { textContent: 'Pronto! É só enviar.', tabIndex: -1 }), el('label', {}, 'Seu nome', inp), res, z, el('p', { className: 'dica', textContent: 'Abre o seu WhatsApp com esta mensagem. Nada é enviado antes de você tocar em enviar.' })];
  },
};
function rotulo() { const t = roteiro()[passo]; return t === 'idades' ? (total() ? `Continuar com ${total()} ${total() > 1 ? 'pessoas' : 'pessoa'}` : 'Escolha as idades') : r.hosp.length ? 'Continuar' : 'Sem preferência'; }
function alterna(id) { r.hosp = r.hosp.includes(id) ? r.hosp.filter(x => x !== id) : [...r.hosp, id]; pintaHosp(); }
function avanca() { if (!iniciou) { iniciou = true; evento('iniciar_diagnostico', 'topo'); } passo++; desenha(true); }
function desenha(foca) {
  const etapas = roteiro(), t = etapas[passo], cx = $('#qpasso');
  cx.classList.remove('entra'); cx.replaceChildren(...TELAS[t]().filter(Boolean)); void cx.offsetWidth; cx.classList.add('entra');
  const pe = el('div', { className: 'qpe' });
  if (passo) pe.append(el('button', { type: 'button', className: 'volta', textContent: 'Voltar', onclick: () => { passo--; desenha(true); } }));
  if (t === 'idades' || t === 'hosp') pe.append(el('button', { type: 'button', className: 'vai', textContent: rotulo(), disabled: t === 'idades' && !total(), onclick: avanca }));
  if (pe.childNodes.length) cx.append(pe);
  $('#qbarra').style.width = Math.max(8, passo / (etapas.length - 1) * 100) + '%';
  $('#qconta').textContent = passo ? `${passo + 1} de ${etapas.length}` : 'Menos de 1 minuto';
  if (foca) { cx.querySelector('h2').focus({ preventScroll: true }); if ($('#diagnostico').getBoundingClientRect().top < 70) $('#diagnostico').scrollIntoView(); }
}
$('#diagnostico').addEventListener('submit', e => e.preventDefault());
$$('[data-foco]').forEach(a => a.addEventListener('click', () => {
  const f = a.dataset.foco; Object.assign(r, { quem: '', cnpj: '', atual: '' }, f === 'trocar' ? FOCOS.trocar[2] : f === 'cpf' ? { cnpj: 'Não tenho' } : {}); passo = f === 'trocar' ? 1 : 0; desenha();
}));

// ---- Hospitais x planos ----
function pintaHosp() {
  const sel = r.hosp, tem = (p, h) => p.rede.some(x => x.replace('*', '') === h);
  $$('#hchips button').forEach(b => b.setAttribute('aria-pressed', sel.includes(b.dataset.id)));
  let n = 0;
  $$('#hplanos article').forEach((a, i) => {
    const p = PLANOS[i], ok = sel.length && sel.every(h => tem(p, h)); if (ok) n++;
    a.className = !sel.length ? '' : ok ? 'sim' : 'nao';
    a.querySelector('small').textContent = ok && sel.includes('São Rafael') && p.rede.includes('São Rafael*') ? 'São Rafael só para pediatria' : `Abrangência: ${p.abr.toLowerCase()}`;
  });
  $('#hachou').textContent = !sel.length ? 'Escolha um hospital para começar.' : n ? `${n} ${n > 1 ? 'planos têm' : 'plano tem'} ${sel.map(nomeHosp).join(' + ')}` : 'Nenhum destes tem todos. Fale com a gente: há outros produtos.';
  $('#hzap').href = link(`Oi! Vim pelo site e quero cotar planos${sel.length ? ' com ' + sel.map(nomeHosp).join(', ') : ''}.`);
}
$('#hchips').append(...HOSPITAIS.map(h => { const b = el('button', { type: 'button', textContent: h.nome, onclick: () => { alterna(h.id); if (roteiro()[passo] === 'hosp') desenha(); } }); b.dataset.id = h.id; return b; }));
$('#hplanos').append(...PLANOS.map(p => el('article', {}, el('img', { src: `img/${p.op}.webp`, alt: '', loading: 'lazy' }), el('div', {}, el('b', { textContent: p.nome }), el('small')))));
pintaHosp(); desenha();

// ---- Logos em movimento ----
const LOGOS = [['amil', 'Amil'], ['bradesco', 'Bradesco Saúde'], ['sulamerica', 'SulAmérica'], ['unimed', 'Seguros Unimed'], ['hapvida', 'Hapvida'], ['proasa', 'Proasa Saúde']];
for (let k = 0; k < (calmo ? 1 : 4); k++) $('#trilho').append(...LOGOS.map(([f, n]) => el('img', { src: `img/${f}.webp`, alt: k ? '' : n })));

// ---- Conversa que se escreve sozinha ----
if (!calmo) {
  const b = [...$('#chat').children]; let i = 0, t, vendo = false;
  const roda = () => { clearTimeout(t); if (!vendo) return; if (i >= b.length) { t = setTimeout(() => { b.forEach(x => x.classList.add('falta')); i = 0; t = setTimeout(roda, 500); }, 5000); return; } b[i++].classList.remove('falta'); t = setTimeout(roda, 1300); };
  let primeira = true;
  const obsChat = new IntersectionObserver(([e]) => { vendo = e.isIntersecting; if (vendo) { if (primeira) { primeira = false; b.forEach(x => x.classList.add('falta')); } roda(); } else clearTimeout(t); }, { threshold: .35 });
  obsChat.observe($('#chat'));
}

// ---- Vídeos: prévia muda em movimento, vídeo completo só quando a pessoa toca ----
let tocando;
$('#rolo').append(...VIDEOS.map(([id, nome]) => {
  const previa = el('video', { muted: true, loop: true, playsInline: true, preload: 'none' }); previa.dataset.src = `video/${id}-previa.mp4`; previa.setAttribute('aria-hidden', 'true'); previa.tabIndex = -1;
  const bt = el('button', { type: 'button' }); bt.setAttribute('aria-label', `Assistir: ${nome}`);
  const tela = el('div', { className: 'tela' }, previa, bt); tela.style.backgroundImage = `url(img/capa-${id}.webp)`;
  bt.onclick = () => {
    tocando?.pause(); evento('assistir_video', id); previa.remove(); bt.remove();
    const v = el('video', { src: `video/${id}.mp4`, controls: true, playsInline: true, poster: `img/capa-${id}.webp` }); tela.append(v); tocando = v;
    v.onplay = () => { if (tocando !== v) tocando?.pause(); tocando = v; }; v.play().catch(() => {}); v.focus();
  };
  return el('article', { className: 'cartao' }, tela, el('h3', { textContent: nome }));
}));
if (!calmo) { const obsVid = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: s }) => { if (s) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { threshold: .4 }); $$('#rolo video').forEach(v => obsVid.observe(v)); }
const rola = d => $('#rolo').scrollBy({ left: d * ($('.cartao').offsetWidth + 18) * 2, behavior: calmo ? 'auto' : 'smooth' });
$('#vant').onclick = () => rola(-1); $('#vprox').onclick = () => rola(1);
$('#rolo').addEventListener('keydown', e => { if (e.target.id === 'rolo' && /Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); rola(e.key === 'ArrowLeft' ? -1 : 1); } });

// ---- Cabeçalho e botão fixo ----
const topo = () => $('header').classList.toggle('cheio', scrollY > 30); addEventListener('scroll', topo, { passive: true }); topo();
const visiveis = new Set(), fixo = $('#fixo');
const obsFixo = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)); fixo.classList.toggle('some', visiveis.size > 0); });
[$('#diagnostico'), ...$$('section .zap[data-zap]'), $('.fecho')].forEach(x => obsFixo.observe(x));
