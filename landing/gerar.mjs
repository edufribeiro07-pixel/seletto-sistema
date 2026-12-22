// Gera index.html (Salvador) e sao-paulo.html a partir deste modelo: node gerar.mjs
import { writeFileSync } from 'node:fs';
const ZAP = '5571993764292';
const CIDADES = [
  { arq: 'index.html', id: 'salvador', nome: 'Salvador', titulo: 'Plano de Saúde em Salvador: Cotação Online | Seletto',
    desc: 'Compare planos de saúde em Salvador por preço, hospital e carência. Para MEI, empresa, família ou sem CNPJ. Cotação gratuita pelo WhatsApp.',
    h1: 'Plano de saúde em Salvador: compare por <mark>preço e hospital</mark>', hosp: 'Santa Izabel',
    ops: [['amil', 'Amil'], ['bradesco', 'Bradesco Saúde'], ['sulamerica', 'SulAmérica'], ['unimed', 'Seguros Unimed'], ['hapvida', 'Hapvida'], ['proasa', 'Proasa Saúde']],
    hospLead: 'Escolha um ou mais. Aparecem os planos que têm todos eles.', local: 'Corretora em Salvador, BA, com atendimento online.',
    adesao: 'Aqui entram produtos como os da Proasa, regionais e só por adesão.' },
  { arq: 'sao-paulo.html', id: 'sao-paulo', nome: 'São Paulo', titulo: 'Plano de Saúde em São Paulo: Cotação Online | Seletto',
    desc: 'Compare planos de saúde em São Paulo para MEI, empresa e família. Veja preço, hospitais e carência. Cotação gratuita pelo WhatsApp.',
    h1: 'Plano de saúde em São Paulo: compare <mark>antes de contratar</mark>', hosp: 'São Luiz',
    ops: [['amil', 'Amil'], ['bradesco', 'Bradesco Saúde'], ['sulamerica', 'SulAmérica'], ['unimed', 'Seguros Unimed'], ['hapvida', 'Hapvida']],
    hospLead: 'A rede muda de um produto para outro, mesmo dentro da mesma operadora. Escolha os seus e a gente confirma quais planos têm hoje.', local: 'Corretora de Salvador, BA, com atendimento online em São Paulo.',
    adesao: 'As opções dependem da sua profissão e da entidade.' },
];
const zap = (onde, txt, extra = '') => `<a class="zap" data-zap="${onde}" href="https://wa.me/${ZAP}"${extra}>${txt}</a>`;
const seta = (d, c = '') => `<svg class="seta ${c}" viewBox="0 0 120 70" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path pathLength="1" d="${d}"/></svg>`;
const video = (id, nome) => `<div class="tela" data-video="${id}" style="background-image:url(img/capa-${id}.webp)"><button type="button" aria-label="Assistir: ${nome}"></button></div>`;

const perfis = c => [
  { id: 'mei', aba: 'MEI', h: 'Plano de saúde para MEI e CNPJ pequeno', nota: 'padaria, salão, obra, consultório...', midia: '<img src="img/mei.webp" width="618" height="676" alt="Empreendedora sorrindo no balcão da padaria" loading="lazy">',
    li: [['Seu MEI precisa de 6 meses', 'É o mínimo de atividade que a ANS pede para o empresário individual contratar.'], ['A família pode entrar', 'Cônjuge e filhos, e em alguns contratos outros parentes. Não precisa ter funcionário.'], ['Nem toda operadora aceita MEI', 'O mínimo de pessoas também muda. A gente já compara só as que aceitam o seu caso.'], ['Uma vez por ano, você comprova o CNPJ', 'Mantenha o MEI ativo e em dia. Sem isso, a operadora pode encerrar o contrato.']],
    doc: 'CCMEI, RG e CPF de todos e comprovante de parentesco.', bt: 'Cotar com meu MEI', v: ['cnpj', 'Tenho MEI: plano pelo CNPJ compensa?'] },
  { id: 'empresa', aba: 'Empresa', h: 'Plano de saúde empresarial para PME', nota: 'dos sócios à equipe toda', midia: '<img src="img/edu-serio.webp" width="1000" height="1114" alt="Eduardo Ribeiro, da Seletto Seguros" loading="lazy">',
    li: [['Sócios, funcionários e dependentes', 'Você conta quem entra. A gente monta a cotação por faixa de idade.'], ['Menos de 30 pessoas', 'Pode haver carência, e o reajuste anual é um índice único por operadora.'], ['30 pessoas ou mais', 'Quem entra em até 30 dias do contrato ou da admissão não cumpre carência.'], ['Benefício que cabe no mês', 'Dá para comparar enfermaria, apartamento e coparticipação antes de decidir.']],
    doc: 'CNPJ ativo, contrato social, documentos e vínculo de cada pessoa.', bt: 'Cotar para minha empresa' },
  { id: 'familia', aba: 'Família', h: 'Plano de saúde familiar, com ou sem CNPJ', nota: 'o hospital das crianças entra na conta', midia: '<img src="img/familia.webp" width="1080" height="550" alt="Pai, mãe e dois filhos rindo juntos no sofá" loading="lazy">',
    li: [['A idade de cada um muda o preço', 'São 10 faixas, e a última começa aos 59. Por isso a gente pergunta idade, e não só quantidade.'], ['Pediatria primeiro', 'Há planos em que um hospital atende só criança, e outros em que não atende. A gente confere.'], ['Bebê a caminho?', 'Parto a termo pode ter até 300 dias de carência. Vale planejar antes.'], ['Bebê nasceu?', 'Em plano com obstetrícia, dá para incluir em até 30 dias sem nova carência.']],
    doc: 'RG e CPF de todos, certidão de casamento ou nascimento.', bt: 'Cotar para minha família' },
  { id: 'cpf', aba: 'Sem CNPJ', h: 'Plano de saúde sem CNPJ', nota: 'sua profissão pode abrir a porta', midia: null,
    li: [['Individual', 'Contratado no seu CPF. O reajuste anual tem teto definido pela ANS.'], ['Coletivo por adesão', `Ligado à sua profissão, formação ou entidade de classe. ${c.adesao}`], ['Você comprova o vínculo', 'Com diploma, registro profissional ou matrícula de estudante, conforme a entidade.'], ['A oferta muda por cidade e idade', 'Conte sua profissão no WhatsApp e a gente procura as entidades que servem para você.']],
    doc: 'RG, CPF, comprovante de residência e do vínculo profissional.', bt: 'Cotar sem CNPJ', v: ['sem-cnpj', 'Não tenho CNPJ. Consigo um plano?'] },
];
const mitos = [
  ['“Plano empresarial é só para empresa grande.”', 'Mito', 'Com CNPJ ativo, até quem é MEI pode contratar para si e para a família, conforme a operadora.'],
  ['“Se eu trocar, perco todas as carências.”', 'Nem sempre', 'Existe a portabilidade da ANS, e algumas operadoras aproveitam o tempo que você já cumpriu.'],
  ['“Plano mais caro é sempre melhor.”', 'Mito', 'Preço alto não garante o hospital que você usa. Bom é o plano que funciona perto de você.'],
  ['“Urgência tem carência de no máximo 24 horas.”', 'Verdade', 'É o prazo máximo que a Lei 9.656 permite para urgência e emergência.'],
];
const faq = c => [
  [`Quanto custa um plano de saúde em ${c.nome}?`, 'Depende da idade de cada pessoa, do tipo de contrato, da rede, do quarto e da coparticipação. As tabelas mudam, então a gente passa o valor do dia, na sua cotação, com a data.'],
  ['A cotação custa alguma coisa?', 'Não. A cotação e o diagnóstico são gratuitos, e você só contrata se quiser.'],
  ['MEI pode contratar plano de saúde sozinho?', 'Depende da operadora: algumas pedem um mínimo de pessoas, e nem todas aceitam MEI. A gente mostra quais atendem ao seu caso.'],
  ['Posso trocar de plano sem cumprir carência de novo?', 'Em muitos casos, sim. Pela portabilidade da ANS, em regra é preciso ter o plano ativo, em dia e com pelo menos 2 anos (3, se cumpriu cobertura parcial temporária). Em planos empresariais, algumas operadoras também aproveitam carências.'],
  ['Quais são os prazos máximos de carência?', 'Por lei, até 24 horas para urgência e emergência, até 300 dias para parto a termo e até 180 dias para os demais casos. Doença preexistente declarada pode ter cobertura parcial por até 24 meses.'],
  ['Como funciona o reajuste do plano de saúde?', 'No individual, o reajuste anual tem teto da ANS. No empresarial e no por adesão, não há esse teto. Contratos empresariais com menos de 30 pessoas recebem um índice único por operadora. Também há mudança por faixa de idade.'],
  ['A Seletto é uma operadora?', 'Não. É uma corretora: compara planos de várias operadoras, cuida da contratação e continua com você depois.'],
];

const pagina = c => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${c.titulo}</title>
<meta name="claude:search" content="Landing page da Seletto Seguros, corretora de planos de saúde. A pessoa responde um diagnóstico rápido, compara hospitais e perfis (MEI, empresa, família, sem CNPJ) e abre o WhatsApp com a mensagem pronta. Visual azul, creme e ciano, com letra à mão, fotos e vídeos.">
<meta name="description" content="${c.desc}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#10157a">
<meta property="og:title" content="${c.titulo}"><meta property="og:description" content="${c.desc}"><meta property="og:locale" content="pt_BR">
<link rel="icon" href="img/favicon-32.png">
<link rel="preload" href="fontes/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="img/edu-foto-cel.webp" as="image" fetchpriority="high">
<link rel="stylesheet" href="estilo.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'InsuranceAgency', name: 'Seletto Seguros', telephone: '+55 71 99376-4292', areaServed: c.nome, address: { '@type': 'PostalAddress', addressLocality: 'Salvador', addressRegion: 'BA', addressCountry: 'BR' }, sameAs: ['https://instagram.com/selettoseg'] },
  { '@type': 'FAQPage', mainEntity: faq(c).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] })}</script>
</head>
<body data-cidade="${c.id}" data-nome="${c.nome}">
<a class="pular" href="#diagnostico">Ir para o diagnóstico</a>
<header>
  <a class="marca" href="#topo" aria-label="Seletto Seguros"><img src="img/simbolo-claro.svg" alt="" width="46" height="44"><img src="img/logotipo-branco.svg" alt="" width="114" height="43"></a>
  <nav aria-label="Seções"><a href="#perfis">Para quem é</a><a href="#hospitais">Hospitais</a><a href="#trocar">Trocar de plano</a><a href="#perguntas">Perguntas</a></nav>
  <a class="zap peq" data-zap="topo" href="https://wa.me/${ZAP}"><span>Falar no&nbsp;</span>WhatsApp</a>
</header>
<main>
<section id="topo" class="hero">
  <div class="foto"><img src="img/edu-foto-cel.webp" width="800" height="852" alt="Eduardo Ribeiro, da Seletto Seguros, sorrindo de braços cruzados"></div>
  <div class="grade">
    <div class="fala">
      <h1 id="titulo">${c.h1}</h1>
      <p id="sub">Conte seu caso em 4 toques. A gente compara as operadoras e te explica as diferenças no WhatsApp, sem “planês”.</p>
      <ul><li>Cotação gratuita</li><li>${c.ops.length} operadoras</li><li>Do “oi” ao pós-venda</li></ul>
    </div>
    <p class="mao assina">prazer, Edu!</p>
    <form id="diagnostico" class="quiz" novalidate aria-label="Diagnóstico Seletto gratuito">
      <p class="mao comeca">começa por aqui ${seta('M8 12C40 4 84 14 92 56M76 44l16 14 12-18')}</p>
      <div class="qtopo"><strong>Diagnóstico gratuito</strong><span id="qconta">Menos de 1 minuto</span></div>
      <div class="barra"><i id="qbarra"></i></div>
      <p class="linha1">Cotação gratuita · ${c.ops.length} operadoras · no WhatsApp</p>
      <div id="qpasso"><h2 tabindex="-1">Qual é o seu caso?</h2><p>${zap('diagnostico', 'Pedir cotação no WhatsApp')}</p></div>
      <p class="priv">Suas respostas só vão para a gente quando você envia a mensagem. <a href="privacidade.html">Privacidade</a></p>
    </form>
  </div>
</section>

<section class="ops" aria-label="Operadoras comparadas"><p>A gente compara</p><ul>${c.ops.map(([f, n]) => `<li><img src="img/${f}.webp" alt="${n}" width="300" height="108"></li>`).join('')}</ul></section>

<section class="preco creme" id="preco">
  <div class="dentro lado">
    <div>
      <h2>Quanto custa um plano de saúde em ${c.nome}? <mark>Depende de 5 coisas.</mark></h2>
      <p class="lead">Desconfie de preço solto em anúncio. Dois planos da mesma operadora podem ter valor, hospital e regra bem diferentes. É isto que muda a mensalidade:</p>
      <ul class="cinco"><li>Idade de cada pessoa</li><li>CNPJ, CPF ou adesão</li><li>Hospitais da rede</li><li>Enfermaria ou apartamento</li><li>Com ou sem coparticipação</li></ul>
      ${zap('preco', 'Quero meu comparativo')}
    </div>
    <div class="mesa">
      <p class="mao n1">é isto que você recebe ${seta('M10 8C10 40 40 58 92 50M74 34l20 15-18 18')}</p>
      <div class="folha">
        <div class="ftopo"><img src="img/simbolo-claro.svg" alt="" width="34" height="32"><b>Seu comparativo</b><span>exemplo ilustrativo</span></div>
        <table><thead><tr><td></td><th>Opção A</th><th>Opção B</th><th>Opção C</th></tr></thead><tbody>
        <tr><th>Mensalidade</th><td><i class="borr">R$ 000</i></td><td><i class="borr">R$ 000</i></td><td><i class="borr">R$ 000</i></td></tr>
        <tr class="mk"><th>Seu hospital</th><td class="ok">Tem</td><td class="ok">Tem</td><td class="no">Não tem</td></tr>
        <tr><th>Abrangência</th><td>Nacional</td><td>Regional</td><td>Nacional</td></tr>
        <tr><th>Quarto</th><td>Enferm.</td><td>Apto.</td><td>Apto.</td></tr>
        <tr><th>Coparticip.</th><td>Com</td><td>Sem</td><td>Com</td></tr>
        <tr class="mk"><th>Carência</th><td class="ok">Aproveita</td><td>Parcial</td><td>Completa</td></tr>
        </tbody></table>
        <p class="mao n2">a C pode até ser mais barata, mas não tem o seu hospital</p>
      </div>
    </div>
  </div>
</section>

<section class="perfis" id="perfis">
  <div class="dentro">
    <h2>Plano de saúde para MEI, empresa e família</h2>
    <div class="abas" role="tablist" aria-label="Escolha o seu caso">${perfis(c).map((p, i) => `<button type="button" role="tab" id="aba-${p.id}" aria-controls="p-${p.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}>${p.aba}</button>`).join('')}</div>
    ${perfis(c).map((p, i) => `<article class="perfil" role="tabpanel" id="p-${p.id}" aria-labelledby="aba-${p.id}"${i ? ' data-fecha' : ''}>
      <div class="midia${p.midia ? '' : ' so'}">${p.midia ? `<div class="print">${p.midia}</div>` : ''}${p.v ? `<div class="mini">${video(...p.v)}</div>` : ''}<p class="mao">${p.nota}</p></div>
      <div><h3>${p.h}</h3><dl>${p.li.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      <p class="doc"><b>Separe:</b> ${p.doc}</p><a class="zap" data-foco="${p.id}" href="#diagnostico">${p.bt}</a></div></article>`).join('\n    ')}
  </div>
</section>

<section id="hospitais" class="hosp creme">
  <div class="dentro">
    <h2>Quais hospitais <mark>não podem faltar?</mark></h2>
    <p class="lead">${c.hospLead}</p>
    <div class="chips" id="hchips"></div>
    <div class="res"><p class="achou" id="hachou" aria-live="polite"></p>${zap('hospitais', 'Cotar com esses hospitais', ' id="hzap"')}</div>
    <div class="planos" id="hplanos"></div><button type="button" class="mais" id="hmais" hidden></button>
    <p class="fino">${c.id === 'salvador' ? 'Rede de referência em Salvador, sujeita a mudança pela operadora. A gente confirma a lista atual na sua cotação. A Hapvida tem rede própria e entra na cotação à parte.' : 'Lista de hospitais conhecidos da cidade, para você indicar preferência. Aparecer aqui não significa que o hospital está na rede de um plano específico.'}</p>
  </div>
</section>

<section class="trocar" id="trocar">
  <div class="dentro lado">
    <div>
      <p class="carimbo vermelho" data-carimbo>Não cancele antes</p>
      <h2>Seu plano subiu? Manda o boleto. A gente faz a conta.</h2>
      <p class="lead">Trocar de plano de saúde tem ordem certa. É ela que protege as carências que você já cumpriu.</p>
      <ol class="linha">
        <li><b>Você manda uma foto do boleto</b>Ou da carteirinha. Dá para ver o plano, a categoria e o que comparar.</li>
        <li><b>A gente confere carência e portabilidade</b>Tempo de plano, pagamento em dia e a regra de cada operadora.</li>
        <li><b>O plano novo é aprovado</b>Só siga com a proposta aceita e a data de início em mãos.</li>
        <li><b>Aí, sim, você cancela o antigo</b>Na portabilidade, o pedido deve sair em até 5 dias depois de entrar no novo.</li>
      </ol>
      <p class="honesto">Se o seu plano atual ainda for a melhor escolha, a gente fala.</p>
      ${zap('trocar', 'Mandar meu boleto')}
    </div>
    <figure>
      <div class="celular"><div class="ctopo"><img src="img/simbolo-claro.svg" alt="" width="36" height="34"><span><b>Seletto Seguros</b><small>online</small></span></div>
        <div class="chat" id="chat">
          <p class="eu">Oi! Meu plano subiu de novo. Dá pra ver se tem algo melhor?</p>
          <p class="eu doc"><svg viewBox="0 0 220 96" role="img" aria-label="Foto de um boleto com o valor borrado"><rect width="220" height="96" rx="6" fill="#fff"/><path d="M12 18h90M12 34h140M12 46h110" stroke="#c9cddf" stroke-width="7" stroke-linecap="round"/><path d="M150 18h54" stroke="#ff5a5f" stroke-width="11" stroke-linecap="round"/><path d="M14 74h192" stroke="#0b0f3a" stroke-width="26" stroke-dasharray="3 3 6 2 2 4 5 3"/></svg></p>
          <p>Recebi! Quem usa o plano hoje e qual hospital não pode faltar?</p>
          <p class="eu">Eu, minha esposa e 2 filhos. ${c.hosp}.</p>
          <p>Há quanto tempo vocês estão nesse plano? É para ver a carência.</p>
          <p class="eu">Uns 3 anos</p>
          <p>Ótimo. Vou comparar e te mando as opções lado a lado.</p>
        </div></div>
      <figcaption>Conversa ilustrativa</figcaption>
    </figure>
  </div>
</section>

<section class="edu" id="quem">
  <div class="cena" aria-hidden="true"><img class="fundo" src="img/edu-foto.webp" alt="" width="1400" height="1560" loading="lazy"><b class="nome">EDUARDO</b><img class="frente" src="img/edu-frente.webp" alt="" width="1400" height="1560" loading="lazy"></div>
  <div class="dentro">
    <div class="carta">
      <p class="mao">prazer!</p>
      <h2>Eu sou o Edu, da Seletto Seguros.</h2>
      <p>Corretor bom não é o que empurra plano. É o que lê a regra por você e fala quando não vale a pena. Eu comparo, explico e continuo por perto depois que o plano começa.</p>
      <div class="zero"><b>R$ 0</b><span>é o que você paga pela consultoria da Seletto, da cotação ao pós-venda.</span></div>
      ${zap('eduardo', 'Falar com a Seletto')}
    </div>
    <div class="vedu">${video('eduardo', 'Quem é o Eduardo e como a Seletto trabalha')}<p class="mao">dá o play, são 34 segundos</p></div>
  </div>
</section>

<section class="mitos">
  <div class="dentro"><h2>Mito ou verdade?</h2>
  <div class="quatro">${mitos.map(([q, s, t]) => `<article><h3>${q}</h3><p class="carimbo ${{ Mito: 'vermelho', Verdade: 'verde' }[s] || 'azul'}" data-carimbo>${s}</p><p>${t}</p></article>`).join('')}</div></div>
</section>

<section class="escolhas creme">
  <div class="dentro">
    <h2>Duas escolhas que mudam <mark>a mensalidade</mark></h2>
    <div class="dupla">
      <article>${video('enfermaria', 'Enfermaria ou apartamento: qual escolher?')}<div><h3>Enfermaria <span class="mao">ou</span> apartamento</h3><p>Na enfermaria, o quarto é dividido em caso de internação e a mensalidade tende a ser menor. No apartamento, o quarto é só seu.</p><p>Em muitos planos, consultas, exames e hospitais são os mesmos nas duas.</p></div></article>
      <article>${video('coparticipacao', 'Coparticipação: economia ou armadilha?')}<div><h3>Com <span class="mao">ou</span> sem coparticipação</h3><p>Com coparticipação, a mensalidade tende a ser menor e você paga uma parte de cada consulta ou exame. Costuma servir para quem usa pouco.</p><p>A gente faz a previsão de um ano do seu caso, dos dois jeitos.</p></div></article>
    </div>
  </div>
</section>

<section id="perguntas" class="faq">
  <div class="dentro lado"><div><h2>Perguntas de quem está pesquisando plano de saúde</h2><p class="mao">faltou a sua? manda pra gente</p>${zap('perguntas', 'Perguntar no WhatsApp')}</div>
  <div>${faq(c).map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>
</section>

<section class="fecho">
  <div class="foto"><img src="img/edu-serio.webp" alt="" width="1000" height="1114" loading="lazy"></div>
  <div class="dentro"><h2>Bora achar o seu plano?</h2><p>Mande as idades, a cidade e o hospital que não pode faltar. O resto é com a gente.</p><a class="zap" href="#diagnostico">Fazer minha cotação gratuita</a><p class="mao">(71) 99376-4292</p></div>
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
