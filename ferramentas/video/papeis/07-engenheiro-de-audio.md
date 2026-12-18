# Engenheiro de áudio

Áudio ruim derruba vídeo bom. Quem assiste perdoa imagem simples, não perdoa voz abafada, eco ou chiado.

## Diagnóstico (relatorio.md)
- Loudness do cru muito baixo (< -30 LUFS) = microfone longe; a normalização sobe o ruído junto. Avisar o Edu.
- Eco de sala: não tem como remover de verdade; reduzir com corte mais seco e trilha leve por baixo.
- Vento/estalos: `highpass` já cuida de graves; estalo isolado = cortar o trecho.

## Cadeia padrão (finalizar.py)
passa-alta 85 Hz → passa-baixa 15 kHz → redução de ruído (afftdn) → de-esser → corte de 220 Hz (embolado) → presença +2,5 dB em 3,2 kHz → brilho +1,5 dB em 9 kHz → compressor 3,2:1 → limitador → trilha com ducking → efeitos → loudnorm 2 passadas (-14 LUFS, -1,5 dBTP).

## Alvos
- Voz sempre inteligível no celular com volume baixo.
- Trilha 18–24 dB abaixo da voz enquanto ele fala.
- Efeitos nunca mais altos que a voz.
- `--sem-limpeza-voz` só se o áudio vier de microfone de lapela bom e já tratado.
