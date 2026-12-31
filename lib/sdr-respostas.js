// Como responder cada objeção, no jeito do Eduardo (sem preço, sem desconto e sem promessa). Aparece na ficha do contato.
export const RESPOSTAS = {
  'Preço / fora do orçamento': [
    ['Achou caro', 'Entendo, plano de saúde pesa mesmo no mês. Dá para mexer em três coisas para chegar num valor melhor: com ou sem coparticipação, enfermaria ou apartamento, e a operadora. Qual valor por mês ficaria confortável para vocês?'],
    ['Pediu desconto', 'O preço do plano é definido pela operadora, então eu não consigo mexer nele. O que eu faço é procurar a composição que encaixa melhor para vocês. O que pesa mais na escolha: o valor, o hospital ou não pagar coparticipação?'],
    ['Agora não dá', 'Sem problema nenhum, no seu tempo. Só lembra que o valor pode mudar até lá, então eu atualizo a cotação quando você quiser. Posso te chamar no começo do próximo mês?'],
  ],
  'Carência': [
    ['Já tem plano', 'Em muitos casos dá para aproveitar uma parte da carência. Depende da operadora de onde você vem, da que você vai e do tempo de plano. Qual é o seu plano atual e há quanto tempo você está nele?'],
    ['Vem da Select', 'A Amil aproveita a carência de quem vem da Select. Eu confiro o seu tempo de plano e te confirmo como fica. O plano ainda está ativo?'],
    ['Quer cancelar antes', 'Calma, não cancela ainda! Se cancelar antes da hora, você pode ficar sem cobertura e perder prazo de carência. O certo é cancelar só depois que o novo estiver confirmado.'],
  ],
  'Não tem CNPJ / quer pessoa física': [
    ['Sem CNPJ', 'Sem problema! Tem outro caminho, que é o plano por adesão, ligado à sua profissão ou formação. Qual a sua formação? Curso técnico e estudante também contam.'],
    ['É MEI', 'MEI serve, sim! Dá para cotar nas operadoras do empresarial, menos na Seguros Unimed, que não aceita MEI. Me manda o número do CNPJ do MEI?'],
  ],
  'Uma vida só': [
    ['Uma pessoa', 'Com CNPJ, o plano começa em 2 pessoas, e no Bradesco e na SulAmérica em 3. Muitas vezes dá para incluir um dependente. Tem cônjuge, filho, pai ou mãe que gostaria de entrar junto?'],
    ['Só para o filho', 'Entendi, quer deixar a criança protegida. Pelo CNPJ, em geral, o titular entra junto com ela. Qual a idade da criança e a sua?'],
  ],
  'Rede / hospital / cidade': [
    ['Pergunta por hospital', 'A rede muda conforme o plano, até dentro da mesma operadora. Qual hospital vocês não abrem mão? Eu confiro antes de te indicar.'],
    ['Quer tirar hospital para baratear', 'A rede já vem definida em cada plano, então não dá para tirar ou colocar hospital. O que dá é escolher um plano mais simples ou mais completo. Quer comparar os dois?'],
    ['Mora em outra cidade', 'Tem plano regional e tem nacional. Em qual cidade vocês mais vão usar? Eu confiro a rede de lá.'],
  ],
  'Coparticipação': [
    ['O que é', 'A mensalidade fica menor e, quando você usa, paga uma parte da consulta ou do exame. Sem coparticipação, a mensalidade é maior e o gasto fica mais previsível. Vocês costumam fazer muitas consultas no mês?'],
    ['Não quer coparticipação', 'Dá para cotar assim. Só um detalhe: em algumas operadoras, a opção mais completa ainda tem coparticipação em terapias. Alguém da família faz terapia hoje?'],
  ],
  'Vai pensar / falar com alguém': [
    ['Vai pensar', 'Claro, pensa com calma. Só para eu te ajudar melhor: ficou alguma dúvida de valor, hospital ou carência? Posso te chamar em dois dias?'],
    ['Decide com outra pessoa', 'Perfeito, é decisão para tomar junto. Se ajudar, eu faço uma ligação rápida com vocês dois e tiro as dúvidas de uma vez. Qual horário costuma ser melhor?'],
  ],
  'Já tem plano / concorrente': [
    ['Está satisfeito', 'Que bom! Mesmo assim vale comparar de vez em quando: às vezes dá para ter uma rede melhor ou pagar menos. Qual é o seu plano e o que você mudaria nele?'],
    ['Outra proposta', 'Tranquilo, comparar é o melhor caminho. Só confere se é a mesma rede, a mesma acomodação e a mesma coparticipação, porque isso muda muito. Quer me mandar para eu comparar com você?'],
  ],
  'Desconfiança': [
    ['Por que o CNPJ', 'Entendo 100%, todo cuidado é pouco. O CNPJ serve só para calcular o valor, que muda conforme a empresa. Nenhum documento e nenhum pagamento agora. Prefere que eu te ligue antes, para você conhecer a gente?'],
    ['Anúncio com outro valor', 'Entendo a dúvida. O valor do anúncio é uma referência para uma composição específica. O seu muda com as idades, o CNPJ e o plano. Me passa as idades para eu calcular o de vocês?'],
  ],
  'Documentos / como contratar': [
    ['O que precisa', 'São documentos da empresa (cartão CNPJ e contrato social ou certificado do MEI) e das pessoas (identidade, CPF, comprovante de residência e o que comprove o parentesco). Já escolheram a opção? Eu te passo a lista exata.'],
    ['Quanto demora', 'A ordem é: documentos, proposta, declaração de saúde, assinatura, análise e boleto. O prazo muda por operadora, e o plano só vale depois da confirmação. Você precisa que comece até alguma data?'],
  ],
  'Boleto / pagamento / contrato': [
    ['Quando paga', 'No empresarial, o primeiro pagamento é o boleto da operadora, depois da proposta. No plano por adesão pode ter taxa. Eu te explico tudo antes de você assinar.'],
    ['Fidelidade e cancelamento', 'Boa pergunta para fazer antes de assinar. A regra de cancelamento depende da operadora e do contrato. Quer que eu te mostre essa parte?'],
  ],
};
