// Gera index.html (Salvador) e sao-paulo.html a partir deste modelo: node gerar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const CSS = readFileSync(new URL('estilo.css', import.meta.url), 'utf8');
const ZAP = '5571993764292';
const CIDADES = [
  { arq: 'index.html', id: 'salvador', nome: 'Salvador', titulo: 'Plano de Saúde em Salvador: Cotação Online | Seletto',
    desc: 'Compare planos de saúde em Salvador por preço, hospital e carência. Para MEI, empresa, família ou sem CNPJ. Cotação gratuita pelo WhatsApp.',
    h1: 'Plano de saúde em Salvador: compare por <mark>preço e hospital</mark>', hosp: 'Santa Izabel',
    ops: [['amil', 'Amil'], ['bradesco', 'Bradesco Saúde'], ['sulamerica', 'SulAmérica'], ['unimed', 'Seguros Unimed'], ['hapvida', 'Hapvida'], ['proasa', 'Proasa Saúde']],
    hospLead: 'Toque em um ou mais. Os planos que têm todos eles acendem na hora.', local: 'Corretora em Salvador, BA, com atendimento online.' },
  { arq: 'sao-paulo.html', id: 'sao-paulo', nome: 'São Paulo', titulo: 'Plano de Saúde em São Paulo: Cotação Online | Seletto',
    desc: 'Compare planos de saúde em São Paulo para MEI, empresa e família. Veja preço, hospitais e carência. Cotação gratuita pelo WhatsApp.',
    h1: 'Plano de saúde em São Paulo: compare <mark>antes de contratar</mark>', hosp: 'São Luiz',
    ops: [['amil', 'Amil'], ['bradesco', 'Bradesco Saúde'], ['sulamerica', 'SulAmérica'], ['unimed', 'Seguros Unimed'], ['hapvida', 'Hapvida']],
    hospLead: 'Escolha os seus. A gente confirma quais planos têm cada um hoje.', local: 'Corretora de Salvador, BA, com atendimento online em São Paulo.' },
];
const zap = (onde, txt, extra = '') => `<a class="zap" data-zap="${onde}" href="https://wa.me/${ZAP}"${extra}>${txt}</a>`;
const seta = (d, c = '') => `<svg class="seta ${c}" viewBox="0 0 120 70" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path pathLength="1" d="${d}"/></svg>`;
const video = (id, nome) => `<div class="tela" data-video="${id}" style="background-image:url(img/capa-${id}.webp)"><button type="button" aria-label="Assistir: ${nome}"></button></div>`;

const VIDEOS = [['eduardo', 'Quem é o Eduardo e como a Seletto trabalha'], ['cnpj', 'Tenho MEI: plano pelo CNPJ compensa?'], ['sem-cnpj', 'Não tenho CNPJ. Consigo um plano?'], ['coparticipacao', 'Coparticipação: economia ou armadilha?'], ['enfermaria', 'Enfermaria ou apartamento?']];
const casos = c => [
  ['mei', 'Tenho MEI ou empresa', '<img src="img/mei.webp" width="618" height="676" alt="Empreendedora sorrindo no balcão da padaria" loading="lazy">', 'Dá para contratar pelo CNPJ e incluir a família. Para MEI, a ANS pede 6 meses de atividade, e nem toda operadora aceita.', 'Cotar com meu CNPJ'],
  ['familia', 'É para minha família', '<img src="img/familia.webp" width="900" height="458" alt="Pai, mãe e dois filhos rindo juntos no sofá" loading="lazy">', 'A idade de cada um pesa no preço, e o hospital das crianças também entra na conta. A gente confere os dois.', 'Cotar para a família'],
  ['cpf', 'Não tenho CNPJ', '<b class="cpf" aria-hidden="true">CPF</b>', 'Você pode ter um plano individual ou entrar pela sua profissão, no coletivo por adesão. A gente acha o caminho.', 'Cotar sem CNPJ'],
];
const faq = c => [
  [`Quanto custa um plano de saúde em ${c.nome}?`, 'Depende das idades, do tipo de contrato, dos hospitais, do quarto e da coparticipação. As tabelas mudam, então a gente passa o valor do dia na sua cotação.'],
  ['A cotação custa alguma coisa?', 'Não. É gratuita, e você só contrata se quiser.'],
  ['MEI pode contratar plano de saúde sozinho?', 'Depende da operadora: algumas pedem um mínimo de pessoas, e nem todas aceitam MEI. A gente mostra quais atendem ao seu caso.'],
  ['Posso trocar de plano sem cumprir carência de novo?', 'Em muitos casos, sim. Pela portabilidade da ANS, em regra é preciso ter o plano ativo, em dia e com pelo menos 2 anos (3, se cumpriu cobertura parcial temporária). Em planos empresariais, algumas operadoras também aproveitam carências.'],
  ['Como funciona o reajuste do plano de saúde?', 'No individual, o reajuste anual tem teto da ANS. No empresarial e no por adesão, não há esse teto. Também há mudança por faixa de idade.'],
  ['A Seletto é uma operadora?', 'Não. É uma corretora: compara planos de várias operadoras, cuida da contratação e continua com você depois.'],
];
const seg = (id, nome, ops, sel) => `<fieldset><legend>${nome}</legend><div class="seg">${ops.map(([v, r], i) => `<label><input type="radio" name="${id}" value="${v}"${i === sel ? ' checked' : ''}><span>${r}</span></label>`).join('')}</div></fieldset>`;

const pagina = c => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${c.titulo}</title>
<meta name="claude:search" content="Landing page da Seletto Seguros, corretora de planos de saúde. A pessoa responde um diagnóstico rápido, mexe no medidor de preço, compara hospitais, vê vídeos e abre o WhatsApp com a mensagem pronta. Visual azul e ciano, com fotos, vídeos e bastante movimento.">
<meta name="description" content="${c.desc}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#10157a">
<meta property="og:title" content="${c.titulo}"><meta property="og:description" content="${c.desc}"><meta property="og:locale" content="pt_BR">
<link rel="icon" href="img/favicon-32.png">
<link rel="preload" href="fontes/anton.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fontes/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="img/edu-foto-cel.webp" as="image" fetchpriority="high">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'InsuranceAgency', name: 'Seletto Seguros', telephone: '+55 71 99376-4292', areaServed: c.nome, address: { '@type': 'PostalAddress', addressLocality: 'Salvador', addressRegion: 'BA', addressCountry: 'BR' }, sameAs: ['https://instagram.com/selettoseg'] },
  { '@type': 'FAQPage', mainEntity: faq(c).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] })}</script>
</head>
<body data-cidade="${c.id}" data-nome="${c.nome}">
<a class="pular" href="#diagnostico">Ir para o diagnóstico</a>
<header>
  <a class="marca" href="#topo" aria-label="Seletto Seguros"><img src="img/simbolo-claro.svg" alt="" width="46" height="44"><img src="img/logotipo-branco.svg" alt="" width="114" height="43"></a>
  <nav aria-label="Seções"><a href="#preco">Preço</a><a href="#hospitais">Hospitais</a><a href="#videos">Vídeos</a><a href="#casos">MEI e família</a><a href="#perguntas">Perguntas</a></nav>
  <a class="zap peq" data-zap="topo" href="https://wa.me/${ZAP}"><span>Falar no&nbsp;</span>WhatsApp</a>
</header>
<main>
<section id="topo" class="hero">
  <div class="foto"><img src="img/edu-foto-cel.webp" width="800" height="852" alt="Eduardo Ribeiro, da Seletto Seguros, sorrindo de braços cruzados"></div>
  <div class="grade">
    <div class="fala">
      <h1 id="titulo">${c.h1}</h1>
      <p id="sub">Conte seu caso em 4 toques. A gente compara as operadoras e te explica tudo no WhatsApp.</p>
      <ul><li>Cotação gratuita</li><li>${c.ops.length} operadoras</li></ul>
    </div>
    <p class="mao assina">prazer, Edu!</p>
    <form id="diagnostico" class="quiz" novalidate aria-label="Diagnóstico Seletto gratuito">
      <p class="mao comeca">começa por aqui ${seta('M8 12C40 4 84 14 92 56M76 44l16 14 12-18')}</p>
      <div class="qtopo"><strong>Diagnóstico gratuito</strong><span id="qconta">Menos de 1 minuto</span></div>
      <div class="barra"><i id="qbarra"></i></div>
      <p class="linha1">Cotação gratuita · ${c.ops.length} operadoras · no WhatsApp</p>
      <div id="qpasso"><h2 tabindex="-1">Qual é o seu caso?</h2><div class="opc">${['Tenho MEI', 'Tenho empresa', 'É para minha família', 'Não tenho CNPJ', 'Já tenho plano e quero trocar'].map(o => `<button type="button">${o}</button>`).join('')}</div></div>
      <p class="priv">Suas respostas só vão para a gente quando você envia a mensagem. <a href="privacidade.html">Privacidade</a></p>
    </form>
  </div>
</section>

<section class="faixa" aria-label="Operadoras comparadas: ${c.ops.map(o => o[1]).join(', ')}"><div class="trilho" aria-hidden="true">${[0, 1, 2, 3].map(() => c.ops.map(([f]) => `<img src="img/${f}.webp" alt="" width="150" height="54">`).join('')).join('')}</div></section>

<section class="conversa" id="trocar">
  <div class="dentro lado">
    <div class="sobe">
      <h2>Seu plano subiu? Manda o boleto.</h2>
      <p class="lead">A gente compara com outras operadoras e te mostra se vale trocar. Se o seu ainda for o melhor, a gente fala.</p>
      ${zap('trocar', 'Mandar meu boleto')}
      <p class="carimbo" data-carimbo>Não cancele antes</p>
    </div>
    <figure>
      <div class="celular"><div class="ctopo"><img src="img/simbolo-claro.svg" alt="" width="36" height="34"><span><b>Seletto Seguros</b><small>online</small></span></div>
        <div class="chat" id="chat">
          <p class="eu">Oi! Meu plano subiu de novo. Dá pra ver se tem algo melhor?</p>
          <p class="eu doc"><svg viewBox="0 0 220 96" role="img" aria-label="Foto de um boleto"><rect width="220" height="96" rx="6" fill="#fff"/><path d="M12 18h90M12 34h140M12 46h110" stroke="#c9cddf" stroke-width="7" stroke-linecap="round"/><path d="M150 18h54" stroke="#ff5a5f" stroke-width="11" stroke-linecap="round"/><path d="M14 74h192" stroke="#0b0f3a" stroke-width="26" stroke-dasharray="3 3 6 2 2 4 5 3"/></svg></p>
          <p>Recebi! Quem usa o plano e qual hospital não pode faltar?</p>
          <p class="eu">Eu, minha esposa e 2 filhos. ${c.hosp}.</p>
          <p>Há quanto tempo vocês têm esse plano? É para ver a carência.</p>
          <p class="eu">Uns 3 anos</p>
          <p>Ótimo! Vou comparar e te mando as opções lado a lado.</p>
        </div></div>
      <figcaption>Conversa ilustrativa</figcaption>
    </figure>
  </div>
</section>

<section class="preco dobra" id="preco">
  <div class="dentro">
    <h2 class="sobe">Quanto custa um plano de saúde em ${c.nome}?</h2>
    <p class="lead">Mexa aqui e veja o que faz a mensalidade subir ou descer.</p>
    <form class="painel" id="painel">
      <div class="botoes">
        ${seg('idade', 'Idade', [[0, 'até 18'], [1, '19 a 43'], [2, '44 a 58'], [3, '59+']], 1)}
        ${seg('quarto', 'Quarto', [[0, 'Enfermaria'], [1, 'Apartamento']], 0)}
        ${seg('copart', 'Coparticipação', [[0, 'Com'], [1, 'Sem']], 0)}
        ${seg('area', 'Onde atende', [[0, 'Na região'], [1, 'No Brasil todo']], 0)}
      </div>
      <div class="medidor">
        <svg viewBox="0 0 300 172" aria-hidden="true"><path d="M30 150a120 120 0 0 1 240 0" fill="none" stroke="#ffffff2e" stroke-width="34" stroke-linecap="round"/><path id="arco" d="M30 150a120 120 0 0 1 240 0" fill="none" stroke="#4fe3f0" stroke-width="34" stroke-linecap="round" pathLength="100" stroke-dasharray="100 200"/><g id="agulha"><path d="M144 150L150 52l6 98z" fill="#fff"/></g><circle cx="150" cy="150" r="15" fill="#fff"/></svg>
        <p id="nivel" aria-live="polite">Mensalidade menor</p>
        <small>Mostra a tendência. O preço certo depende da operadora e das idades.</small>
        ${zap('preco', 'Ver meu preço')}
      </div>
    </form>
  </div>
</section>

<section id="hospitais" class="hosp dobra">
  <div class="dentro">
    <h2 class="sobe">Qual hospital não pode faltar?</h2>
    <p class="lead">${c.hospLead}</p>
    <div class="chips" id="hchips"></div>
    <p class="achou" id="hachou" aria-live="polite"></p>
    <div class="planos" id="hplanos"></div>
    <div class="fim">${zap('hospitais', 'Cotar com esses hospitais', ' id="hzap"')}<small>${c.id === 'salvador' ? 'Rede de referência em Salvador, sujeita a mudança pela operadora. A gente confirma na sua cotação. A Hapvida tem rede própria.' : 'Lista para você indicar preferência. A rede depende do plano, e a gente confirma na sua cotação.'}</small></div>
  </div>
</section>

<section id="videos" class="videos dobra">
  <div class="dentro cab"><div><h2 class="sobe">O Eduardo responde em 30 segundos</h2></div>
    <div class="setas"><button type="button" id="vant" aria-label="Vídeos anteriores">←</button><button type="button" id="vprox" aria-label="Próximos vídeos">→</button></div></div>
  <div class="rolo" id="rolo" tabindex="0" aria-label="Vídeos de dúvidas">${VIDEOS.map(([id, nome]) => `<article class="cartao">${video(id, nome)}<h3>${nome}</h3></article>`).join('')}</div>
</section>

<section id="casos" class="casos dobra">
  <div class="dentro"><h2 class="sobe">Plano de saúde para MEI, empresa e família</h2>
  <div class="tres">${casos(c).map(([id, h, m, p, bt]) => `<a class="caso" data-foco="${id}" href="#diagnostico"><div class="fotoc">${m}</div><h3>${h}</h3><p>${p}</p><b>${bt}<span aria-hidden="true">&nbsp;→</span></b></a>`).join('')}</div></div>
</section>

<section class="edu" id="quem">
  <div class="cena" aria-hidden="true"><img class="fundo" src="img/edu-foto.webp" srcset="img/edu-foto-900.webp 900w, img/edu-foto.webp 1400w" sizes="(max-width:960px) 150vw, 100vw" alt="" width="1400" height="1560" loading="lazy"><b class="nome">EDUARDO</b><img class="frente" src="img/edu-frente.webp" srcset="img/edu-frente-900.webp 900w, img/edu-frente.webp 1400w" sizes="(max-width:960px) 150vw, 100vw" alt="" width="1400" height="1560" loading="lazy"></div>
  <div class="dentro">
    <div class="carta">
      <h2>Quem vai cuidar do seu plano</h2>
      <p>Eu comparo, explico e continuo por perto depois que o plano começa. E falo quando não vale a pena trocar.</p>
      <div class="zero"><b>R$ 0</b><span>pela consultoria, da cotação ao pós&#8209;venda</span></div>
      ${zap('eduardo', 'Falar com a Seletto')}
    </div>
  </div>
</section>

<section id="perguntas" class="faq dobra">
  <div class="dentro lado"><div><h2 class="sobe">Perguntas de quem vai contratar</h2>${zap('perguntas', 'Perguntar no WhatsApp')}</div>
  <div>${faq(c).map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>
</section>

<section class="fecho dobra">
  <img src="img/simbolo-claro.svg" alt="" width="300" height="286">
  <h2>Bora achar o seu plano?</h2>
  <p>Leva menos de 1 minuto para pedir.</p>
  <a class="zap" href="#diagnostico">Fazer minha cotação gratuita</a>
</section>
</main>
<footer><div class="dentro">
  <p><b>Seletto Seguros</b><br>${c.local}<br>WhatsApp (71) 99376-4292<br>selettoseguros@gmail.com<br><a href="https://instagram.com/selettoseg">@selettoseg no Instagram</a></p>
  <p>A Seletto é corretora de seguros e não é operadora de plano de saúde. Preços, rede credenciada, carências e aceitação dependem da operadora, do produto e da análise da proposta. As marcas pertencem às suas operadoras.<br><a href="privacidade.html">Política de privacidade</a></p>
</div></footer>
<div class="fixo some" id="fixo"><a class="zap" href="#diagnostico">Cotação gratuita</a></div>
<script src="pagina.js"></script>
</body>
</html>
`;
for (const c of CIDADES) writeFileSync(new URL(c.arq, import.meta.url), pagina(c));
