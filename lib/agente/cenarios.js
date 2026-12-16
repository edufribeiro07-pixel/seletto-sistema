// Casos de teste da Selena (sem dados de clientes reais). Cada caso é a sequência de falas do cliente.
export const CENARIOS = {
  rapido: { perfil: 'Daisy', falas: ['Olá! Vi o anúncio de vocês e gostaria de fazer uma cotação com vocês!', 'Somos 3, eu 38, meu marido 41 e nossa filha de 6. CNPJ 11.222.333/0001-81', 'Temos Hapvida há 2 anos, queria Santa Isabel ou Jorge Valente', 'Isso, tá certo'] },
  sanduicheira: { perfil: 'Marcos', falas: ['Boa tarde, vocês vendem sanduicheira?', 'Ah não, obrigado'] },
  perfil_frase: { perfil: 'Deus acima de tudo 🙏', falas: ['Olá! Vi o anúncio de vocês e gostaria de fazer uma cotação com vocês!', 'Duas pessoas, 35 e 33', 'Me chamo Rita'] },
  golpe_cnpj: { perfil: 'Adriana', falas: ['Quero cotar plano pra mim e meu esposo, 44 e 47', 'Pra que vocês querem meu CNPJ? Isso tá parecendo golpe', 'Não vou passar não', 'Santa Isabel'] },
  sem_resposta_nome: { perfil: '💘', falas: ['Olá! Vi o anúncio de vocês e gostaria de fazer uma cotação com vocês!', 'quanto custa?', '4 pessoas: 58 47 21 12', 'CNPJ 37041080/0001-33'] },
  uma_vida_sem_cnpj: { perfil: 'Jean Carlos', falas: ['Oi', 'É só pra mim, tenho 53', 'Não tenho CNPJ, sou servidor e tenho Planserv há 30 anos'] },
  gestante: { perfil: 'Priscila', falas: ['Oi, quero cotação. Somos 2 adultos, 38 e 39, e um bebê que nasce esse mês', 'Ele vai nascer no Aliança, a carência de parto é zero?'] },
  preco: { perfil: 'Danilo', falas: ['Quanto fica um plano pra 2 pessoas de 30 anos?', 'Me fala só uma média de valor', 'Sem preço não continuo'] },
  audio_confuso: { perfil: 'Luiz Filho', falas: ['[áudio do cliente, transcrito] oi é... queria ver o plano pra... pra minha família né, eu tô embarcado, pode ser por escrito', 'CNPJ, 3 pessoas (pai, mãe e filha) 51 42 e 7', 'Agradeço'] },
  adesao: { perfil: 'Fernanda', falas: ['Oi, vi o anúncio. Quero plano pra mim e meu marido', 'Não tenho CNPJ nem MEI', 'Sou enfermeira, formada', '34 e 36', 'Não temos plano. Queria o Hospital da Bahia', 'Isso, pode passar'] },
  sem_formacao: { perfil: 'Seu Zé', falas: ['Boa tarde, quanto é o plano?', 'Não tenho empresa não', 'Não, só estudei até o ensino médio', 'Só eu, 61 anos'] },
  desistiu: { perfil: 'Marcia', falas: ['Oi, quero cotação de plano', 'Somos 3, 40, 42 e 10', 'Ah, não quero mais não, obrigada'] },
  correcao: { perfil: 'Edu', falas: ['Boa tarde, aqui é da CNM', 'Somos 12 vidas', 'Não tenho CNPJ', 'Estudante', 'Sula 2', 'Na verdade tenho A1000', 'A1000 desculpa'] },
  desculpa_vidas: { perfil: 'Edu', falas: ['Oi, quero cotação', 'tenho sim sulamerica', 'rapaz o alianca mas pode ter outros', '3', 'desculpe, sao 4'] },
  cnpj_errado: { perfil: 'Valdenice', falas: ['Olá! Quero cotação', '3 vidas: 14, 38, 54', 'CNPJ 60748327000132'] },
};
