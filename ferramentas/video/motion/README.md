# Motion (estilo "Painel Seletto") — HyperFrames

Motor principal de edição desde 18/12/2026. O ffmpeg + legenda ASS (pasta acima) virou só apoio
(raio-x, cortes, transcrição). Referências estudadas: `../trabalho/referencias/r1..r3` (r3 é a régua).

## Fluxo
1. `python3 ../analisar.py bruto.mp4 --saida $T` (Whisper) e `../cortar.py ... --plano plano.json` com **zoom 1.0**
   (no estilo painel o zoom é feito no HTML). Saída: `$T/motion/camera.mov` + `transcricao-cortada.json`.
2. Corrija nomes na transcrição cortada → `palavras.json` (`{"palavras":[{p,i,f}]}`).
3. Escreva `cenas.json` (ver `exemplo-cenas.json`): para CADA ideia falada, um painel sob medida,
   com os tempos `t` das palavras em que cada elemento entra.
4. `python3 gerar.py $T/motion/cenas.json --saida /tmp/hf/proj --recortar`
5. `cd /tmp/hf/proj && npx hyperframes check` (zero erros) e `npx hyperframes snapshot --at ...` → olhar os quadros.
6. `npx hyperframes render -o video.mp4 -q delivery --video-frame-format png` (~5 quadros/s na nuvem).
7. `python3 montar.py /tmp/hf/proj/video.mp4 --audio $T/motion/camera.mov --sfx /tmp/hf/proj/sfx.json --saida final.mp4`

Pré-requisitos: `npm i hyperframes gsap` numa pasta de trabalho (padrão `/tmp/hf`); copiar
`node_modules/gsap/dist/gsap.min.js` para esta pasta (o CDN do GSAP é bloqueado na nuvem).

## Cenas
- `cheia`: câmera em tela cheia, zoom lento; `titulo` cromado sobre a cabeça (`*palavra*` = destaque) e `kicker_titulo`.
- `atras`: palavra gigante ENTRE a pessoa e a parede (recorte com `--recortar`, ~2 qps).
- `painel` + `tema` (`noite` | `clinico`) + `painel.tipo`:
  `titulo`, `palavra` (número/palavra cromada gigante), `perfil`, `chat`, `fluxo`, `lista`, `contador`,
  `linha_tempo`, `comparacao` (ex.: enfermaria × apartamento), `conta` (ex.: mensalidade + coparticipação), `imagem` (B-roll/IA).

## Regras
- Um painel novo a cada 2–5 s; cada elemento entra na palavra exata.
- Nada de preço, carência ou regra inventada: só o que o Edu falou ou o que tem fonte. Ilustrações fictícias levam "ilustrativo".
- Imagens/vídeos de IA (ElevenLabs) gastam créditos do Edu: estimar e pedir OK antes.
- REGRA do Edu: vídeo o mais dinâmico possível e SEMPRE com música de fundo (trilha instrumental gerada na
  ElevenLabs ou enviada por ele) via `montar.py --musica trilha.mp3 --musica-db -22`, abaixando sob a voz.
- Qualidade: peça o arquivo original em 4K (Google Drive ou app Arquivos); upload pela galeria chega 720p.
