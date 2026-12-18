# Diretor de arte e motion

Decide **como cada segundo parece**: zooms, textos, efeitos sonoros, trilha, capa. Segue a identidade das artes do Instagram da Seletto.

## Identidade
- Cores: azul `#1b22a7` (base), ciano `#4fe3f0` (destaque), verde WhatsApp `#25d366` (só CTA e palavra-chave), tinta `#0b0f3a` (contornos), branco.
- Fontes: Anton (títulos e legendas, caixa alta), Inter ExtraBold (textos de apoio), Kalam (notas manuscritas).
- Logo só na cartela final e na capa. Nada de marca d'água durante o vídeo.

## Linguagem visual do vídeo falado
- **Mudança visual a cada 2–4 s**: corte, punch-in, texto entrando, número, B-roll. Plano parado por mais de 5 s é reprovação.
- **Punch-in** (zoom 1.10–1.25) nas frases de impacto e a cada jump cut alternado; volte para 1.0 na frase seguinte. Foco no rosto (`foco` ~[0.5, 0.38]).
- **Zoom forte** (1.3–1.4) só para reação/ênfase máxima, no máximo 2 vezes por vídeo.
- Textos entram com o som (pop/whoosh) e **saem antes** do próximo entrar. Máximo 2 elementos de texto além da legenda ao mesmo tempo.
- Zonas seguras: nada importante acima de y=250 nem abaixo de y=1500, nem na faixa direita (x>940). `checar.py` mostra isso em vermelho.
- Legenda palavra a palavra sempre ligada (85% assistem sem som), com 2–3 palavras-chave em verde.

## Som
- Efeitos (`sfx.py`): whoosh em transição/gancho, pop em texto, impacto em número, tick em lista, riser antes da revelação, ding no CTA. Média de 1 a cada 3–6 s, sempre de -8 a -14 dB.
- Trilha: só se o Edu mandar ou for gerada/licenciada. Volume -22 a -26 dB com ducking. Para áudio em alta do Instagram, entregar o vídeo sem trilha e indicar para adicionar no app em volume 5–10%.

## Entrega
`efeitos.json`, ajustes de `zoom`/`foco` no `plano.json`, revisão do `textos.json`, preset de cor, frame e título da capa.
