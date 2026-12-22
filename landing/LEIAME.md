# Landing page da Seletto (Google Ads)

HTML puro. O texto das páginas fica em `gerar.mjs`: edite lá (ou em `estilo.css`, que vai embutido) e rode `node gerar.mjs` para refazer `index.html` (Salvador) e `sao-paulo.html`. Para ver: `python3 -m http.server` nesta pasta.

- **Ajustes** no topo de `pagina.js`: WhatsApp, ID do Google e conversão do Google Ads.
- **Título por anúncio**: `?foco=mei`, `empresa`, `familia`, `trocar` ou `cpf` muda título e subtítulo e pula a pergunta já respondida.
- **Diferenciais**: textos em `PASSOS`, no `gerar.mjs`. O papel que aparece na tela imita o PDF do sistema (`lib/pdf-layout.jsx`), sempre com o aviso de exemplo ilustrativo.
- **Operadoras de São Paulo**: lista `atuam`, no `gerar.mjs`. Para tirar uma da faixa, apague o item e rode `node gerar.mjs`.
- **Antes de publicar**: incluir razão social e CNPJ no rodapé (a Seletto não tem SUSEP própria: não chamar de corretora); confirmar com o Edu quais operadoras ele vende em São Paulo.
- **No ar**: https://selettoseguros.com (Salvador) e /sao-paulo, no projeto `seletto-landing` da Vercel, com esta pasta como raiz.
- **Busca gratuita do Google**: textos das páginas em `buscas.mjs` (MEI, empresa, família, troca, corretora). `node gerar.mjs` refaz as páginas e o `sitemap.xml`. O domínio está no Google Search Console; o registro TXT `google-site-verification` no DNS da Vercel não pode ser apagado.
- **Páginas das operadoras**: textos em `operadoras.mjs`, números oficiais em `dados-ans.json` (nota, clientes, registro e hospitais por operadora, dados abertos da ANS de out. e nov. de 2026) e visual em `operadora.css`. Cada operadora tem uma página por cidade, e cada cidade tem uma tabela comparativa. O logo na faixa abre a página. Operadora com `alerta` (venda suspensa ou acompanhamento da ANS) sai do site inteiro, a pedido do Edu: hoje Ampla, Go Care, Select, Blue Med e Ameplan, com desvio no `vercel.json` para a tabela. Confira a situação das outras na ANS todo mês.
- **Hospitais**: a porcentagem é a parte dos planos ativos da operadora que tem aquele hospital, segundo a ANS. Não é a rede de um plano específico.
