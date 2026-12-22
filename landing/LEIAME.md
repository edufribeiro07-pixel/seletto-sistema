# Landing page da Seletto (Google Ads)

HTML puro. O texto das páginas fica em `gerar.mjs`: edite lá (ou em `estilo.css`, que vai embutido) e rode `node gerar.mjs` para refazer `index.html` (Salvador) e `sao-paulo.html`. Para ver: `python3 -m http.server` nesta pasta.

- **Ajustes** no topo de `pagina.js`: WhatsApp, ID do Google e conversão do Google Ads.
- **Título por anúncio**: `?foco=mei`, `empresa`, `familia`, `trocar` ou `cpf` muda título e subtítulo e pula a pergunta já respondida.
- **Rede dos hospitais**: lista `PLANOS` em `pagina.js`, copiada de `lib/catalogo-inicial.js`. Ao mudar lá, mudar aqui.
- **Antes de publicar**: incluir razão social, CNPJ e registro SUSEP no rodapé; confirmar quais operadoras e produtos podem ser vendidos em São Paulo; acrescentar `canonical` e `og:image` com o domínio.
