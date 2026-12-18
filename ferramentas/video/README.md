# Sala de edição Seletto

Ferramentas de linha de comando (Python + ffmpeg) que transformam um vídeo cru do Edu
em um Reels 9:16 pronto para postar. As skills `seletto-sala-de-edicao`,
`seletto-critico-de-video` e `seletto-roteiro-e-copy` usam estes scripts; os papéis
de cada "agente" estão em `papeis/`.

## Instalação (uma vez por sessão)

```bash
apt-get install -y ffmpeg          # normalmente já vem instalado
pip install faster-whisper pillow  # transcrição e artes
```

A transcrição baixa o modelo Whisper do huggingface.co na primeira vez
(o ambiente precisa liberar esse site).

## Fluxo

```bash
cd ferramentas/video
T=trabalho/meu-video            # pasta de trabalho (fora do git)

python3 analisar.py BRUTO.mp4 --saida $T                      # raio-x + transcrição
python3 cortar.py  BRUTO.mp4 --transcricao $T/transcricao.json --auto --saida $T/corte-auto.mp4
#   -> refinar $T/plano-usado.json à mão e salvar como $T/plano.json
python3 cortar.py  BRUTO.mp4 --transcricao $T/transcricao.json --plano $T/plano.json --saida $T/corte.mp4
python3 legendas.py $T/transcricao-cortada.json --textos $T/textos.json --destaques "MEI,CNPJ" \
        --correcoes correcoes-padrao.json --saida $T/legendas.ass
python3 finalizar.py $T/corte.mp4 --legendas $T/legendas.ass --efeitos $T/efeitos.json --saida $T/final.mp4
python3 checar.py $T/final.mp4 --saida $T
python3 artes.py capa --video $T/final.mp4 --tempo 1.0 --titulo "MEI PAGA|MENOS NO|PLANO?" --destaque 3 --saida $T/capa.jpg
```

| Script | O que faz |
|---|---|
| `analisar.py` | specs, loudness, silêncios, ritmo de fala, vícios de linguagem, folha de contato, transcrição palavra a palavra |
| `cortar.py` | jump cuts automáticos ou por plano, reordenação, reenquadramento 9:16, punch-in por trecho |
| `legendas.py` | legenda palavra a palavra animada (Anton, ciano na palavra falada, verde nas palavras-chave) + textos de tela (gancho, faixa, nota, número, rodapé) |
| `finalizar.py` | cor, denoise, nitidez, vinheta, LUT, legendas queimadas, cartela final com transição, limpeza de voz, trilha com ducking, efeitos, -14 LUFS |
| `sfx.py` | biblioteca de efeitos sonoros sintetizados (sem direitos autorais) |
| `artes.py` | cartela final e capa do Reels na identidade da marca |
| `checar.py` | controle de qualidade com APROVADO/REPROVADO e grade de quadros com zonas seguras |

`fontes/` traz Anton, Kalam e Inter (licença OFL). `marca/` traz o símbolo e o logotipo
usados nas artes do Instagram.
