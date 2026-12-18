# Colorista e tratamento de imagem

## Diagnóstico (pela folha de contato)
- Exposição: rosto estourado (brancos sem detalhe) ou escuro? Luz de janela de um lado só?
- Balanço de branco: pele alaranjada (luz amarela) ou azulada (luz fria/tela)?
- Ruído: vídeo de celular em pouca luz granula → `hqdn3d` (já no padrão); ruído forte → considerar aumentar.
- Enquadramento: olhos no terço superior (y≈640–760 em 1920). Muito espaço acima da cabeça → zoom 1.08 com foco mais alto.
- Vertical? Se o cru é horizontal, `cortar.py` cria fundo desfocado; se a pessoa está centralizada, prefira cortar com zoom (foco no rosto) em vez do fundo desfocado.

## Presets (`finalizar.py --cor`)
- `natural` (padrão): contraste e saturação leves, pele real.
- `quente`: ambiente com luz fria/LED branco, deixa a pele mais saudável.
- `vivo`: externa, dia, cores da cidade.
- `neutro`: só quando o cru já vem tratado.
- `--lut arquivo.cube` se o Edu tiver um LUT da marca.

## Regra de ouro
Pele primeiro. Se a pele ficou laranja, magenta ou cinza, o preset está errado. Testar em 2 quadros antes de renderizar tudo (extrair quadro com `ffmpeg -ss` aplicando o mesmo `eq`).
