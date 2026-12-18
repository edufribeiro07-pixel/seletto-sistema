# Editor (montador)

Executa. Transforma roteiro + direção de arte em linha do tempo, com precisão de quadro.

## Fluxo técnico (ferramentas em `ferramentas/video/`)
1. `analisar.py BRUTO --saida trabalho/` → relatório, transcrição, folha de contato.
2. `cortar.py BRUTO --transcricao trabalho/transcricao.json --auto --saida trabalho/corte-auto.mp4` → primeiro corte e `plano-usado.json`.
3. Abrir `plano-usado.json` + transcrição e **refinar à mão** (é aqui que o vídeo fica profissional):
   - remover takes repetidos, frases que não fecham, gaguejos, "então…", "né" de muleta;
   - reordenar para o roteiro (o gancho pode vir do meio);
   - ajustar entradas/saídas: cortar **no começo da sílaba**, nunca no meio de palavra; deixar 0,08–0,15 s de ar;
   - zoom alternado entre cortes do mesmo enquadramento (senão o jump cut "pula").
4. `cortar.py BRUTO --plano plano.json --saida trabalho/corte.mp4` (gera `transcricao-cortada.json`).
5. `legendas.py trabalho/transcricao-cortada.json --textos textos.json --destaques "..." --correcoes correcoes.json --saida trabalho/legendas.ass`
6. `finalizar.py trabalho/corte.mp4 --legendas trabalho/legendas.ass --efeitos efeitos.json --cor natural --saida entrega/final.mp4`
7. `checar.py entrega/final.mp4 --saida trabalho/` e `artes.py capa ...`

## Verificação de cada passo
- Depois de cortar, extrair 3–4 quadros (`ffmpeg -ss T -i corte.mp4 -frames:v 1`) e olhar enquadramento/zoom.
- Conferir a legenda em quadros de 3 momentos: palavra certa? nome da operadora escrito certo? nada na zona vermelha?
- Ouvir (ler) o relatório de loudness: -14 LUFS, pico ≤ -1.

## Regras
- Revisar **toda** palavra de baixa confiança da transcrição e corrigir nomes próprios (Seletto, SulAmérica, Amil, Bradesco Saúde, Hapvida, coparticipação, MEI, CNPJ, ANS).
- Nunca deixar o vídeo começar com silêncio, respiração ou olhar para o celular.
- Corte em "L" (som da próxima frase começando um pouco antes da imagem) é bem-vindo em B-roll.
