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

## Checklist obrigatório antes de enviar ao Edu (ele exige vídeo 100% fluido)
1. Antes de editar: mandar ao Edu UMA lista com as dúvidas de transcrição (nomes, termos, grafias) e esperar a resposta.
2. `npx hyperframes check --safe-zone reels` com ZERO `outside_safe_zone`, `container_overflow` (fora o #caminner) e `overlapping_gsap_tweens`.
   Área segura do Reels: y 269–1248, x 65–1015. Painel nunca passa de y=990; cartão do rosto começa em 1010.
3. `python3 motion/fluidez.py final.mp4 --ignorar-depois <início da cartela>`: zero TRAVAS; cada SALTO tem que cair num corte previsto.
4. Olhar quadro a quadro (8 quadros em ~0,5 s) TODA transição cheia↔painel e a entrada de cada painel.
5. `checar.py` aprovado (loudness, resolução, etc.). Só então enviar.
- Transições de câmera: só clip-path + transform, curva power2.inOut ~0,7 s (expo parece "pulo").
- Vídeo de conversão: gancho com dor/promessa nos 3 s, prova, CTA forte (Diagnóstico Seletto/WhatsApp) e cartela.

## Vários takes e originais 4K HDR (iPhone)
- Originais vêm do Drive (o app comprime para 720p). iPhone grava HEVC 10-bit HLG: converta para SDR antes, com
  `zscale=w=1080:h=1920:filter=lanczos,zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,fps=30`
  (hable foi o mais fiel à conversão da Apple).
- `juntar.py plano.json --saida motion/` monta a câmera a partir de trechos de vários takes (`trechos`: arquivo, transcrição, i, f),
  corta pausas longas, aperta silêncios e gera `camera.mov` + `palavras.json`. Os tempos do original e do arquivo comprimido batem.
- Zoom em cena cheia: `cam_cheia` (global) ou `zoom` (por cena) com `escala, cx, cy, alvo_y`.
