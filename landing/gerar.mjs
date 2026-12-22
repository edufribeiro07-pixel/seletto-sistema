// Gera index.html (Salvador) e sao-paulo.html a partir deste modelo: node gerar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { BUSCAS } from './buscas.mjs';
const CSS = readFileSync(new URL('estilo.css', import.meta.url), 'utf8');
const ZAP = '5571993764292';
const SITE = 'https://selettoseguros.com';
const CIDADES = [
  { arq: 'index.html', url: '/', id: 'salvador', nome: 'Salvador', titulo: 'Plano de Saúde em Salvador: Cotação Online | Seletto',
    desc: 'Compare planos de saúde em Salvador por preço, hospital e carência. Para MEI, empresa, família ou sem CNPJ. Cotação gratuita pelo WhatsApp.',
    h1: 'Plano de saúde em Salvador. A letra miúda, <mark>a gente lê.</mark>',
    ops: [['amil', 'Amil'], ['bradesco', 'Bradesco Saúde'], ['sulamerica', 'SulAmérica'], ['unimed', 'Seguros Unimed'], ['hapvida', 'Hapvida'], ['proasa', 'Proasa Saúde']],
    local: 'Consultoria especializada em planos de saúde. Salvador, BA, com atendimento online.' },
  // indexar: false = fora da busca gratuita até o Edu confirmar as operadoras que vende em São Paulo. Os anúncios funcionam igual.
  { arq: 'sao-paulo.html', url: '/sao-paulo', indexar: false, id: 'sao-paulo', nome: 'São Paulo', titulo: 'Plano de Saúde em São Paulo: Cotação Online | Seletto',
    desc: 'Compare planos de saúde em São Paulo para MEI, empresa e família. Veja preço, hospitais e carência. Cotação gratuita pelo WhatsApp.',
    h1: 'Plano de saúde em São Paulo. A letra miúda, <mark>a gente lê.</mark>',
    ops: [['amil', 'Amil'], ['bradesco', 'Bradesco Saúde'], ['sulamerica', 'SulAmérica'], ['unimed', 'Seguros Unimed'], ['hapvida', 'Hapvida']],
    // Outras que vendem em São Paulo: [arquivo em img/, nome, largura com 48 de altura]. Arquivo vazio = o nome entra escrito.
    atuam: [['sp-notredame', 'NotreDame Intermédica', 125], ['sp-porto-seguro-saude', 'Porto Saúde', 104], ['sp-alice', 'Alice', 82], ['sp-omint', 'Omint', 102], ['sp-care-plus', 'Care Plus', 125], ['sp-prevent-senior', 'Prevent Senior', 99], ['sp-blue-med', 'Blue Med', 125], ['sp-medsenior', 'MedSênior', 106], ['sp-sao-cristovao', 'São Cristóvão Saúde', 98], ['sp-trasmontano', 'Trasmontano', 121], ['sp-ameplan', 'Ameplan', 125], ['sp-sao-miguel', 'São Miguel Saúde', 118], ['sp-biovida', 'Biovida', 125], ['sp-go-care', 'Go Care', 105], ['sp-plena-saude', 'Plena Saúde', 72], ['sp-select', 'Select Saúde', 122], ['sp-ampla-saude', 'Ampla Saúde', 104], ['sp-elite-saude', 'Elite Saúde', 88], ['sp-gs-garantia', 'GS Garantia de Saúde', 118], ['sp-sagrada-familia', 'Sagrada Família Saúde', 107], ['proasa', 'Proasa Saúde']],
    local: 'Consultoria especializada em planos de saúde. Atendimento online em São Paulo, a partir de Salvador, BA.' },
];
const marca = ([f, n, w]) => f ? `<img src="img/${f}.webp" alt="" width="${w || 150}" height="${w ? 48 : 54}">` : `<b>${n}</b>`;
const trilho = (ops, vezes, c = '') => `<div class="trilho${c}" aria-hidden="true">${ops.map(marca).join('').repeat(vezes)}</div>`;
// Com muitas operadoras, a faixa vira duas linhas em sentidos opostos.
const faixa = c => {
  if (!c.atuam) return trilho(c.ops, 4);
  const l = [[], []];
  c.ops.forEach((o, i) => l[i % 2].push(o));
  c.atuam.forEach((o, i) => l[(i + c.ops.length) % 2].splice(((i >> 1) * 2) + 1, 0, o));
  return trilho(l[0], 2) + trilho(l[1], 2, ' oposta');
};
const conta = c => c.atuam ? 'Várias operadoras' : `${c.ops.length} operadoras`;
const zap = (onde, txt, extra = '') => `<a class="zap" data-zap="${onde}" href="https://wa.me/${ZAP}"${extra}>${txt}</a>`;
const seta = (d, c = '') => `<svg class="seta ${c}" viewBox="0 0 120 70" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path pathLength="1" d="${d}"/></svg>`;
const video = (id, nome) => `<div class="tela" data-video="${id}" style="background-image:url(img/capa-${id}.webp)"><button type="button" aria-label="Assistir: ${nome}"></button></div>`;

const VIDEOS = [['eduardo', 'Quem é o Eduardo e como a Seletto trabalha'], ['cnpj', 'Tenho MEI: plano pelo CNPJ compensa?'], ['sem-cnpj', 'Não tenho CNPJ. Consigo um plano?'], ['coparticipacao', 'Coparticipação: economia ou armadilha?'], ['enfermaria', 'Enfermaria ou apartamento?']];
const risco = (c = '') => `<svg class="risco ${c}" viewBox="0 0 200 60" preserveAspectRatio="none" fill="none" aria-hidden="true"><path pathLength="1" d="M22 38C4 20 60 4 112 5c58 1 88 14 82 30-7 18-78 23-128 20C28 53 2 44 12 27 20 14 62 8 96 9"/></svg>`;
const historias = [
  ['mei', 'mei', 'tem MEI', 'Plano pelo CNPJ', 'Dá para incluir a família. Para MEI, a ANS pede 6 meses de atividade.', 'Mulher rindo no salão de beleza dela'],
  ['familia', 'familia', 'quer todo mundo junto', 'Plano para a família', 'A idade de cada um e o hospital das crianças entram na conta.', 'Família cozinhando junta na cozinha de casa'],
  ['cpf', 'sem-cnpj', 'não tem CNPJ', 'Plano pela profissão ou no CPF', 'Tem caminho individual e tem o coletivo por adesão.', 'Rapaz de mochila encostado em um muro'],
];
// Diferenciais, na ordem em que o estudo é percorrido. O conteúdo espelha o PDF que o sistema da Seletto gera (lib/pdf-layout.jsx).
const PASSOS = [
  ['Você não recebe uma tabela de preço. <mark>Recebe um estudo.</mark>', 'Feito para o seu caso, com o seu nome.'],
  ['As opções, lado a lado.', 'Mensalidade, quarto, abrangência e coparticipação no mesmo papel.'],
  ['O seu hospital, conferido antes.', 'Você diz qual não pode faltar. A gente mostra quais planos têm.'],
  ['A letra miúda, traduzida.', 'Carência, coparticipação e limites aparecem antes de você assinar.'],
  ['E a gente diz qual escolheria.', 'Com o motivo por escrito. A decisão é sua.'],
];
const MESES = 'JFMAMJJASOND'.split(''), USO = [0, 14, 0, 52, 0, 0, 30, 0, 74, 0, 18, 0];

const faq = c => [
  [`Quanto custa um plano de saúde em ${c.nome}?`, 'Depende das idades, do tipo de contrato, dos hospitais, do quarto e da coparticipação. As tabelas mudam, então a gente passa o valor do dia na sua cotação.'],
  ['A cotação custa alguma coisa?', 'Não. É gratuita, e você só contrata se quiser.'],
  ['MEI pode contratar plano de saúde sozinho?', 'Depende da operadora: algumas pedem um mínimo de pessoas, e nem todas aceitam MEI. A gente mostra quais atendem ao seu caso.'],
  ['Posso trocar de plano sem cumprir carência de novo?', 'Em muitos casos, sim. Pela portabilidade da ANS, em regra é preciso ter o plano ativo, em dia e com pelo menos 2 anos (3, se cumpriu cobertura parcial temporária). Em planos empresariais, algumas operadoras também aproveitam carências.'],
  ['Como funciona o reajuste do plano de saúde?', 'No individual, o reajuste anual tem teto da ANS. No empresarial e no por adesão, não há esse teto. Também há mudança por faixa de idade.'],
  ['A Seletto é uma operadora?', 'Não. É uma consultoria especializada em planos de saúde: compara várias operadoras, acompanha a contratação e continua com você depois.'],
];
const negocio = area => ({ '@type': 'ProfessionalService', '@id': `${SITE}/#seletto`, name: 'Seletto Seguros', description: 'Consultoria especializada em planos de saúde', url: `${SITE}/`, image: `${SITE}/img/compartilhar.jpg`, telephone: '+55 71 99376-4292', email: 'selettoseguros@gmail.com', areaServed: area, address: { '@type': 'PostalAddress', addressLocality: 'Salvador', addressRegion: 'BA', addressCountry: 'BR' }, sameAs: ['https://instagram.com/selettoseg'] });
const guias = atual => `<nav class="guias" aria-label="Planos de saúde em Salvador">${BUSCAS.filter(b => b.arq !== atual).map(b => `<a href="/${b.arq}">${b.curto}</a>`).join('')}</nav>`;
const pagina = c => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${c.titulo}</title>
<meta name="claude:search" content="Landing page da Seletto Seguros, consultoria especializada em planos de saúde. A pessoa responde um diagnóstico rápido, percorre um estudo ilustrativo marcado à caneta, vê os diferenciais e os vídeos e abre o WhatsApp com a mensagem pronta. Visual azul e ciano, com fotos, vídeos e bastante movimento.">
<meta name="description" content="${c.desc}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#10157a">
<meta property="og:title" content="${c.titulo}"><meta property="og:description" content="${c.desc}"><meta property="og:locale" content="pt_BR"><meta property="og:type" content="website"><meta property="og:site_name" content="Seletto Seguros"><meta property="og:url" content="${SITE}${c.url}"><meta property="og:image" content="${SITE}/img/compartilhar.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE}${c.url}">${c.indexar === false ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="img/favicon-32.png">
<link rel="preload" href="fontes/anton.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fontes/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="img/edu-foto-cel.webp" as="image" fetchpriority="high">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
  negocio(c.nome), { '@type': 'WebSite', name: 'Seletto Seguros', url: `${SITE}/` },
  { '@type': 'FAQPage', mainEntity: faq(c).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] })}</script>
</head>
<body data-cidade="${c.id}" data-nome="${c.nome}">
<a class="pular" href="#diagnostico">Ir para o diagnóstico</a>
<header>
  <a class="marca" href="#topo" aria-label="Seletto Seguros"><img src="img/simbolo-claro.svg" alt="" width="46" height="44"><img src="img/logotipo-branco.svg" alt="" width="114" height="43"></a>
  <nav aria-label="Seções"><a href="#estudo">O estudo</a><a href="#trocar">Trocar de plano</a><a href="#casos">MEI e família</a><a href="#videos">Vídeos</a><a href="#perguntas">Perguntas</a></nav>
  <a class="zap peq" data-zap="topo" href="https://wa.me/${ZAP}"><span>Falar no&nbsp;</span>WhatsApp</a>
</header>
<main>
<section id="topo" class="hero">
  <div class="foto"><img src="img/edu-foto-cel.webp" width="800" height="852" alt="Eduardo Ribeiro, da Seletto Seguros, sorrindo de braços cruzados"></div>
  <div class="grade">
    <div class="fala">
      <h1 id="titulo">${c.h1}</h1>
      <p id="sub">Conte seu caso em 4 toques. A gente compara as operadoras e te entrega um estudo explicado.</p>
      <ul><li>Cotação gratuita</li><li>${conta(c)}</li></ul>
    </div>
    <p class="mao assina">prazer, Edu!</p>
    <form id="diagnostico" class="quiz" novalidate aria-label="Diagnóstico Seletto gratuito">
      <p class="mao comeca">começa por aqui ${seta('M8 12C40 4 84 14 92 56M76 44l16 14 12-18')}</p>
      <div class="qtopo"><strong>Seu estudo gratuito</strong><span id="qconta">Menos de 1 minuto</span></div>
      <div class="barra"><i id="qbarra"></i></div>
      <p class="linha1">${c.atuam ? "Grátis" : "Cotação gratuita"} · ${conta(c).toLowerCase()} · no WhatsApp</p>
      <div id="qpasso"><h2 tabindex="-1">Qual é o seu caso?</h2><div class="opc">${['Tenho MEI', 'Tenho empresa', 'É para minha família', 'Não tenho CNPJ', 'Já tenho plano e quero trocar'].map(o => `<button type="button">${o}</button>`).join('')}</div></div>
      <p class="priv">Suas respostas só vão para a gente quando você envia a mensagem. <a href="privacidade.html">Privacidade</a></p>
    </form>
  </div>
</section>

<section class="faixa" aria-label="${c.atuam ? `Operadoras que atuam em ${c.nome}` : 'Operadoras comparadas'}: ${[...c.ops, ...(c.atuam || [])].map(o => o[1]).join(', ')}">${faixa(c)}</section>

<section class="estudo" id="estudo" aria-label="O que a Seletto faz de diferente">
  <div class="palco">
    <div class="dizeres">${PASSOS.map(([h, p], i) => `<div class="diz${i ? '' : ' ativo'}"><h2>${h}</h2><p>${p}</p>${i === PASSOS.length - 1 ? zap('estudo', 'Quero o meu estudo') : ''}</div>`).join('')}</div>
    <div class="mesa" id="mesa" aria-hidden="true"><div class="camera" id="camera"><div class="papel" id="papel">
      <div class="ptopo"><img src="img/simbolo-claro.svg" alt="" width="40" height="38"><span><b>Sua cotação de plano de saúde</b><small>Preparada para você · exemplo ilustrativo</small></span></div>
      <div class="bloco" data-p="1">${risco('r1')}<h4>Comparativo das opções</h4><table><tr><td></td><th>Opção A</th><th>Opção B</th><th>Opção C</th></tr><tr><td>Quarto</td><td>Enfermaria</td><td>Apartamento</td><td>Apartamento</td></tr><tr><td>Abrangência</td><td>Nacional</td><td>Nacional</td><td>Regional</td></tr><tr><td>Coparticipação</td><td>Com</td><td>Com</td><td>Sem</td></tr><tr class="val"><td>Mensalidade</td><td><i>R$ 000,00</i></td><td><i>R$ 000,00</i></td><td><i>R$ 000,00</i></td></tr></table></div>
      <div class="bloco" data-p="2"><h4>Rede credenciada</h4><table><tr><td><b>O seu hospital</b></td><td class="nao">não tem</td><td class="sim">tem</td><td class="sim">tem</td></tr><tr><td>Hospital infantil</td><td class="sim">tem</td><td class="sim">tem</td><td class="nao">não tem</td></tr><tr><td>Maternidade</td><td class="sim">tem</td><td class="sim">tem</td><td class="sim">tem</td></tr></table>${risco('r2')}<p class="mao nota">esse era o que não podia faltar!</p></div>
      <div class="bloco miudo" data-p="3"><h4>Carências e coparticipação</h4><p>As coberturas ficam sujeitas aos períodos de carência previstos em contrato, contados do início da vigência, observados os <u>limites legais</u>, e o beneficiário participará das despesas por <u>evento realizado</u>.</p><p class="mao trad">ou seja: urgência em até 24 h, parto em até 300 dias, e cada consulta pode ter um valor à parte</p></div>
      <div class="bloco dest" data-p="4"><h4>Meu destaque para você</h4><p><b>Opção B.</b> Tem o seu hospital, o hospital das crianças e vale no Brasil todo.</p>${risco('r4')}<p class="mao assinado">Edu</p></div>
    </div></div></div>
    <div class="pontos" aria-hidden="true">${PASSOS.map((_, i) => `<i${i ? '' : ' class="ativo"'}></i>`).join('')}</div>
  </div>
</section>

<section class="ano corte" id="ano">
  <div class="dentro lado">
    <div class="sobe"><h2>O gasto do ano. Não só o da mensalidade.</h2>
      <p class="lead">Um plano mais barato por mês pode sair mais caro no fim. A gente faz a previsão de um ano para o seu jeito de usar.</p>
      ${zap('ano', 'Comparar o meu caso')}</div>
    <div class="grafico" id="grafico" role="img" aria-label="Exemplo ilustrativo: com coparticipação, a mensalidade é menor, mas alguns meses sobem com o uso. Sem coparticipação, o valor é igual todo mês.">
      <p><b>Com coparticipação</b><span class="mao">o mês do exame pesa</span></p><div class="barras">${USO.map((u, i) => `<i style="--b:38;--u:${u};--n:${i}"><s></s><em>${MESES[i]}</em></i>`).join('')}</div>
      <p><b>Sem coparticipação</b><span class="mao">todo mês igual</span></p><div class="barras">${USO.map((_, i) => `<i style="--b:62;--u:0;--n:${i}"><s></s><em>${MESES[i]}</em></i>`).join('')}</div>
      <small>Exemplo ilustrativo, sem valores reais</small>
    </div>
  </div>
</section>

<section class="boleto corte" id="trocar">
  <img class="tampo" src="img/mesa.webp" alt="" width="1500" height="1125" loading="lazy">
  <div class="dentro lado">
    <div class="papelb" id="papelb" role="img" aria-label="Boleto ilustrativo com o reajuste circulado à caneta">
      <div class="bl1"><b>Plano de saúde</b><span>boleto ilustrativo</span></div>
      <dl><div><dt>Vencimento</dt><dd>todo mês</dd></div><div class="rj"><dt>Reajuste</dt><dd>subiu</dd>${risco()}</div><div><dt>Valor</dt><dd><i>R$ 0.000,00</i></dd></div></dl>
      <svg viewBox="0 0 300 50" preserveAspectRatio="none" aria-hidden="true"><path d="M0 25h300" stroke="#0b0f3a" stroke-width="50" stroke-dasharray="3 3 6 2 2 4 5 3 2 2 7 4"/></svg>
      <p class="carimbo" data-carimbo>Não cancele antes</p>
    </div>
    <div class="cartaob"><h2>Subiu? Antes de cancelar, manda pra cá.</h2>
      <p class="lead">Uma foto do boleto já basta para começar. A gente confere a carência que você já cumpriu e compara com outras operadoras.</p>
      ${zap('trocar', 'Mandar meu boleto')}<small>Pode cobrir o CPF e o código de barras.</small></div>
  </div>
</section>

<section class="historias corte" id="casos">
  <div class="dentro"><h2>Plano de saúde para quem...</h2>
  <div class="fotos">${historias.map(([id, f, mao, h, p, alt]) => `<a class="foto3 f-${id}" data-foco="${id}" href="#diagnostico"><span class="imp"><img src="img/${f}.webp" alt="${alt}" width="${id === 'familia' ? 1100 : 750}" height="${id === 'familia' ? 825 : 1000}" loading="lazy"></span><span class="mao">...${mao}</span><b>${h}</b><span class="tx">${p}</span><span class="ir">Começar por aqui&nbsp;→</span></a>`).join('')}</div></div>
</section>

<section id="videos" class="videos corte">
  <div class="dentro cab"><div><h2 class="sobe">Pergunta pro Edu.</h2></div>
    <div class="setas"><button type="button" id="vant" aria-label="Vídeos anteriores">←</button><button type="button" id="vprox" aria-label="Próximos vídeos">→</button></div></div>
  <div class="rolo" id="rolo" tabindex="0" aria-label="Vídeos de dúvidas">${VIDEOS.map(([id, nome]) => `<article class="cartao">${video(id, nome)}<h3>${nome}</h3></article>`).join('')}</div>
</section>

<section class="edu" id="quem">
  <div class="cena" aria-hidden="true"><img class="fundo" src="img/edu-foto.webp" srcset="img/edu-foto-900.webp 900w, img/edu-foto.webp 1400w" sizes="(max-width:960px) 150vw, 100vw" alt="" width="1400" height="1560" loading="lazy"><b class="nome">EDUARDO</b><img class="frente" src="img/edu-frente.webp" srcset="img/edu-frente-900.webp 900w, img/edu-frente.webp 1400w" sizes="(max-width:960px) 150vw, 100vw" alt="" width="1400" height="1560" loading="lazy"></div>
  <div class="dentro">
    <div class="carta">
      <h2>Muito mais do que uma corretora.</h2>
      <p><strong>Somos uma consultoria especializada em planos de saúde.</strong> Eu comparo, explico e continuo por perto depois que o plano começa: boleto, rede, dúvida de uso. Sem custo para você.</p>
      ${zap('eduardo', 'Falar com a Seletto')}
    </div>
  </div>
</section>

<section id="perguntas" class="faq corte">
  <div class="dentro lado"><div><h2 class="sobe">Ficou dúvida?</h2>${zap('perguntas', 'Perguntar no WhatsApp')}</div>
  <div>${faq(c).map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>
</section>

<section class="fecho corte">
  <img src="img/simbolo-claro.svg" alt="" width="300" height="286">
  <h2>Bora passar o seu plano a limpo?</h2>
  <a class="zap" href="#diagnostico">Pedir meu estudo gratuito</a>
</section>
</main>
<footer><div class="dentro">
  <p><b>Seletto Seguros</b><br>${c.local}<br>WhatsApp (71) 99376-4292<br>selettoseguros@gmail.com<br><a href="https://instagram.com/selettoseg">@selettoseg no Instagram</a></p>
  <p>A Seletto não é operadora de plano de saúde. Preços, rede credenciada, carências e aceitação dependem da operadora, do produto e da análise da proposta. As marcas pertencem às suas operadoras.<br><a href="privacidade.html">Política de privacidade</a></p>
  ${c.indexar === false ? '' : guias()}
</div></footer>
<div class="fixo some" id="fixo"><a class="zap" href="#diagnostico">Cotação gratuita</a></div>
<script src="pagina.js"></script>
</body>
</html>
`;
for (const c of CIDADES) writeFileSync(new URL(c.arq, import.meta.url), pagina(c));

// ---- Páginas para a busca gratuita (textos em buscas.mjs) ----
const S = CIDADES[0];
const linha = (l, i, todas) => { const cab = !todas[0][0]; return `<tr>${l.map((x, k) => cab && !i ? (x ? `<th scope="col">${x}</th>` : '<td></td>') : k ? `<td${cab ? ` data-c="${todas[0][k]}"` : ''}>${x}</td>` : `<th scope="row">${x}</th>`).join('')}</tr>`; };
const busca = b => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${b.titulo}</title>
<meta name="description" content="${b.desc}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#10157a">
<meta property="og:title" content="${b.titulo}"><meta property="og:description" content="${b.desc}"><meta property="og:locale" content="pt_BR"><meta property="og:type" content="website"><meta property="og:site_name" content="Seletto Seguros"><meta property="og:url" content="${SITE}/${b.arq}"><meta property="og:image" content="${SITE}/img/compartilhar.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE}/${b.arq}">
<link rel="icon" href="img/favicon-32.png">
<link rel="preload" href="fontes/anton.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fontes/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="img/edu-foto-cel.webp" as="image" fetchpriority="high">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [negocio('Salvador'),
  { '@type': 'Service', name: `${b.curto} em Salvador`, serviceType: b.curto, areaServed: 'Salvador', provider: { '@id': `${SITE}/#seletto` }, url: `${SITE}/${b.arq}` },
  { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Plano de saúde em Salvador', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: b.curto, item: `${SITE}/${b.arq}` }] },
  { '@type': 'FAQPage', mainEntity: b.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] })}</script>
</head>
<body data-cidade="salvador" data-nome="Salvador" data-foco-pagina="${b.foco}">
<a class="pular" href="#diagnostico">Ir para o diagnóstico</a>
<header>
  <a class="marca" href="/" aria-label="Seletto Seguros, página inicial"><img src="img/simbolo-claro.svg" alt="" width="46" height="44"><img src="img/logotipo-branco.svg" alt="" width="114" height="43"></a>
  <nav aria-label="Páginas"><a href="/">Início</a>${BUSCAS.filter(x => x !== b && x.foco).map(x => `<a href="/${x.arq}">${({ mei: 'MEI', empresa: 'Empresa', familia: 'Família', trocar: 'Trocar de plano' })[x.foco]}</a>`).join('')}</nav>
  <a class="zap peq" data-zap="topo" href="https://wa.me/${ZAP}"><span>Falar no&nbsp;</span>WhatsApp</a>
</header>
<main>
<section id="topo" class="hero">
  <div class="foto"><img src="img/edu-foto-cel.webp" width="800" height="852" alt="Eduardo Ribeiro, da Seletto Seguros, sorrindo de braços cruzados"></div>
  <div class="grade">
    <div class="fala"><h1 id="titulo">${b.h1}</h1><p id="sub">${b.sub}</p><ul><li>Cotação gratuita</li><li>${conta(S)}</li></ul></div>
    <form id="diagnostico" class="quiz" novalidate aria-label="Diagnóstico Seletto gratuito">
      <p class="mao comeca">começa por aqui ${seta('M8 12C40 4 84 14 92 56M76 44l16 14 12-18')}</p>
      <div class="qtopo"><strong>Seu estudo gratuito</strong><span id="qconta">Menos de 1 minuto</span></div>
      <div class="barra"><i id="qbarra"></i></div>
      <p class="linha1">Cotação gratuita · ${conta(S).toLowerCase()} · no WhatsApp</p>
      <div id="qpasso"></div>
      <p class="priv">Suas respostas só vão para a gente quando você envia a mensagem. <a href="privacidade.html">Privacidade</a></p>
    </form>
  </div>
</section>
<section class="faixa" aria-label="Operadoras comparadas: ${S.ops.map(o => o[1]).join(', ')}">${faixa(S)}</section>
<section class="abre"><div class="dentro lado"><h2>${b.abre[0]}</h2><p class="lead">${b.abre[1]}</p></div></section>
<section class="regra corte"><div class="dentro"><h2>${b.tabela[0]}</h2>
  <table class="${b.tabela[1][0][0] ? 'duas' : 'varias'}">${b.tabela[1].map(linha).join('')}</table>
  <p class="fonte">${b.fonte ? `Regras gerais. A operadora pode ter condições próprias. Fonte: <a href="${b.fonte[1]}" target="_blank" rel="noopener">${b.fonte[0]}</a>.` : 'Preço, rede e aceitação dependem da operadora e do plano escolhido.'}</p></div></section>
<section class="veja corte" id="videos"><div class="dentro lado"><div class="cartao">${video(b.video[0], b.video[1])}</div>
  <div class="sobe"><h2>${b.video[2]}</h2><p class="lead">${b.video[3]}</p>${zap(b.zap || 'pagina', b.zap ? 'Mandar meu boleto' : 'Falar com o Edu')}</div></div></section>
<section id="perguntas" class="faq corte">
  <div class="dentro lado"><div><h2 class="sobe">Ficou dúvida?</h2>${zap('perguntas', 'Perguntar no WhatsApp')}</div>
  <div>${b.faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>
</section>
<section class="fecho corte"><img src="img/simbolo-claro.svg" alt="" width="300" height="286"><h2>Bora comparar o seu caso?</h2><a class="zap" href="#diagnostico">Pedir meu estudo gratuito</a></section>
</main>
<footer><div class="dentro">
  <p><b>Seletto Seguros</b><br>${S.local}<br>WhatsApp (71) 99376-4292<br>selettoseguros@gmail.com<br><a href="https://instagram.com/selettoseg">@selettoseg no Instagram</a></p>
  <p>A Seletto não é operadora de plano de saúde. Preços, rede credenciada, carências e aceitação dependem da operadora, do produto e da análise da proposta. As marcas pertencem às suas operadoras.<br><a href="privacidade.html">Política de privacidade</a></p>
  ${guias(b.arq)}
</div></footer>
<div class="fixo some" id="fixo"><a class="zap" href="#diagnostico">Cotação gratuita</a></div>
<script src="pagina.js"></script>
</body>
</html>
`;
for (const b of BUSCAS) writeFileSync(new URL(`${b.arq}.html`, import.meta.url), busca(b));
const urls = ['/', ...BUSCAS.map(b => `/${b.arq}`)];
writeFileSync(new URL('sitemap.xml', import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
