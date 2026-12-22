# Seletto · Sistema de cotações

Sistema da Seletto Seguros para montar cotações de plano de saúde a partir do PDF do Koter, gerar a mensagem de WhatsApp e o PDF com a marca da Seletto, e acompanhar as vendas.

## O que tem na fase 1

- **Login** com e-mail e senha (sem cadastro aberto; os usuários são criados no Supabase).
- **Nova cotação**: arraste o PDF do Koter. O sistema lê planos, modalidades de coparticipação, valores por faixa, totais e rede credenciada. Funciona também com o PDF só de rede e com cotações divididas em grupos.
- **Cliente**: tratamento, idades, plano atual, hospital de preferência, CNPJ novo, simulado com outro CNPJ, valores aproximados e criança.
- **Mensagem de WhatsApp** no tom da Seletto, com os avisos automáticos (CNPJ com menos de 6 meses, São Rafael só pediatria, carências, abrangência, rede de outros municípios). Dá para editar antes de copiar ou abrir direto no WhatsApp do cliente.
- **PDF da Seletto** em três formatos: valores e rede, só valores por faixa etária, só rede. Ícone do WhatsApp clicável no rodapé, com mensagem pronta.
- **Painel** com as cotações, a situação de cada uma (enviada, em negociação, aguardando CNPJ, fechada, perdida) e os números do mês.
- **Produtos**: hospitais principais, diferencial, frase de destaque, abrangência e regra de CNPJ de cada produto. Os valores sempre vêm do Koter.

## Publicar (uma vez)

1. **Supabase** (banco e login): crie um projeto em <https://supabase.com> na região São Paulo.
   - Em *SQL Editor*, rode `supabase/schema.sql` e depois `supabase/produtos-iniciais.sql`.
   - Em *Authentication > Users*, clique em *Add user* e crie o seu usuário (e-mail e senha). Em *Authentication > Sign In / Providers*, desligue *Allow new users to sign up*.
   - Em *Project Settings > API*, copie a *Project URL* e a chave *anon public*.
2. **Vercel** (site): em <https://vercel.com>, entre com o GitHub, clique em *Add New > Project* e escolha `seletto-sistema`.
   - Em *Environment Variables*, preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (os outros campos de `.env.example` são opcionais).
   - Clique em *Deploy*. Depois, em *Settings > Domains*, dá para ligar um domínio próprio.
3. No Supabase, em *Authentication > URL Configuration*, coloque o endereço do site em *Site URL* (para o "esqueci minha senha" funcionar).

Sem as variáveis do Supabase, o sistema abre em **modo demonstração**, guardando tudo só no navegador.

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # opcional: preencha com o Supabase
npm run dev                  # abre em http://localhost:3000
npm test
```

## Onde fica cada coisa

- `lib/koter.mjs`: leitor do PDF do Koter.
- `lib/opcoes.js`: junta os planos do Koter em opções e liga ao cadastro de produtos.
- `lib/mensagem.js`: gerador da mensagem de WhatsApp.
- `app/(sistema)`: telas com o menu lateral. `app/(limpo)`: PDF em tela cheia, sem menu. Os parênteses não aparecem no endereço.
- `lib/pdf-layout.jsx`: conteúdo do PDF da Seletto. `components/PaginasPdf.jsx`: mede cada bloco na tela e divide nas páginas A4. `components/pdf.css`: visual.
- `tema/seletto-origem.mjs`: cores, fontes e cantos do Astryx (sistema de design da Meta) com a marca da Seletto. Depois de mudar, rode `npm run tema`.
- `components/ui.jsx`: peças usadas em várias telas. `lib/avisos.js`: avisos no canto e confirmações.
- `lib/estudo.js`: contas do estudo de coparticipação (tela `/estudo`), com o uso padrão do ano e os valores das tabelas de `lib/coparticipacao.js`. `lib/estudo-pdf.jsx`: páginas do PDF do estudo. O estudo de uma cotação fica salvo em `cfg.estudo`.
- `lib/catalogo-inicial.js`: cadastro inicial de produtos. Os marcados com `conferir: true` ainda não têm rede preenchida e usam a rede do PDF do Koter.
- `supabase/`: banco de dados. As migrações em `supabase/migracoes/` rodam em ordem (002 acompanhamento, 003 financeiro, 004 níveis de acesso, 005 contato de cada vendedor no PDF).
- `lib/ficha.js`: beneficiários, origem, implantação e aniversariantes.
- `lib/frases.js`: frases da saudação do Painel e da Visão geral.

## Agente SDR no WhatsApp (Selena)

A Selena atende o WhatsApp da Seletto pela API oficial da Meta, coleta CNPJ, vidas, idades, plano atual e hospitais, e passa o lead para o Eduardo com um resumo no WhatsApp pessoal dele.

- `lib/agente/prompt.js`: instruções da Selena (o que pode e o que nunca faz).
- `lib/agente/agente.js`: conversa com o Claude e as ferramentas da ficha.
- `lib/agente/ficha.js`, `cnpj.js`, `nome.js`, `horario.js`: ficha do lead, consulta de CNPJ, nome do perfil e horário comercial.
- `app/api/whatsapp`: webhook da Meta. `app/api/sdr/lembretes`: rotina diária às 9h (de hora em hora no plano Pro da Vercel) (cashback depois de 24 horas, depois conclui).
- `supabase/migracoes/006-agente-sdr.sql`: tabelas das conversas.
- Para testar no terminal sem WhatsApp: `node scripts/simular-sdr.mjs` (precisa de `ANTHROPIC_API_KEY`).
- Nada responde enquanto `SDR_LIGADO` não for `sim`.

## Níveis de acesso

- **Administrador**: vê tudo, inclusive o financeiro.
- **Comercial**: Painel, Acompanhamento, Nova cotação, Produtos e Tabelas.
- Login novo entra como Comercial. O administrador muda em *Administrativo › Usuários*, onde também ficam o nome, o cargo e o WhatsApp que vão no PDF.
