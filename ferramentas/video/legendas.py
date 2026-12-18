#!/usr/bin/env python3
"""Etapa 3: legendas animadas palavra a palavra + textos de tela (ASS / libass).

Padrão Seletto:
  - Fonte Anton, caixa alta, branca com contorno escuro e sombra
  - Blocos curtos (até 3 palavras / ~16 caracteres), entram com "pop"
  - Palavra falada no momento fica ciano (#4fe3f0) e cresce um pouco
  - Palavras-chave (--destaques) ficam verdes e maiores o tempo todo
  - Posição: centro-baixo (y≈1240, ajustável com --y-legenda), fora da zona da interface do Instagram

Textos de tela (--textos textos.json), escritos pelo Diretor de arte:
[
  {"i": 0.0, "f": 2.8, "texto": "VOCÊ PAGA CARO\\nNO PLANO?", "estilo": "gancho"},
  {"i": 5.2, "f": 8.0, "texto": "reajuste todo ano", "estilo": "nota"},
  {"i": 9.0, "f": 12.0, "texto": "MEI = plano empresarial", "estilo": "faixa"}
]
estilos: gancho (título grande no topo, caixa azul), faixa (tarja ciano no topo),
nota (letra manuscrita Kalam, inclinada), numero (número gigante no centro),
rodape (texto pequeno de aviso / fonte).

Correções (--correcoes correcoes.json): {"selet": "Seletto", "sul américa": "SulAmérica"}
— aplicadas palavra a palavra (minúsculas, sem pontuação) antes de montar.

Uso:
  python3 legendas.py trabalho/transcricao-cortada.json --saida trabalho/legendas.ass \
      [--textos textos.json] [--destaques "grátis,CNPJ,MEI"] [--correcoes c.json] [--sem-legenda]
"""
import argparse
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from comum import ALTURA, CORES, LARGURA, hex_ass, ler_json  # noqa: E402

BRANCO = hex_ass(CORES["branco"])
CIANO = hex_ass(CORES["cyan"])
VERDE = hex_ass("#3dff8a")
NAVY = hex_ass(CORES["navy"])
TINTA = hex_ass(CORES["ink"])

CABECALHO = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {LARGURA}
PlayResY: {ALTURA}
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Legenda,Anton,96,{BRANCO},{BRANCO},{TINTA},&H80000000,0,0,0,0,100,100,1,0,1,7,4,5,80,80,0,1
Style: Gancho,Anton,118,{BRANCO},{BRANCO},{NAVY},{NAVY},0,0,0,0,100,100,1,0,3,26,0,8,90,90,330,1
Style: Faixa,Anton,78,{TINTA},{TINTA},{CIANO},{CIANO},0,0,0,0,100,100,2,0,3,20,0,8,90,90,360,1
Style: Nota,Kalam,74,{CIANO},{CIANO},{TINTA},&H90000000,1,0,0,0,100,100,0,-4,1,5,3,5,90,90,0,1
Style: Numero,Anton,300,{CIANO},{CIANO},{TINTA},&H90000000,0,0,0,0,100,100,0,0,1,12,8,5,60,60,0,1
Style: Rodape,Inter ExtraBold,34,{BRANCO},{BRANCO},{TINTA},&H80000000,0,0,0,0,100,100,0,0,1,3,2,2,120,120,440,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

POS_LEGENDA = (540, 1240)
POS_NOTA = (540, 980)
POS_NUMERO = (540, 820)


def t(x):
    x = max(0.0, x)
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def chave(p):
    return re.sub(r"[^\wáàâãéêíóôõúçü]", "", p.lower())


def esc(s):
    return s.replace("{", "(").replace("}", ")")


def agrupar(palavras, max_pal=3, max_chars=16, gap_quebra=0.45):
    grupos, cur = [], []
    for w in palavras:
        if cur:
            txt = " ".join(x["p"] for x in cur + [w])
            fim_frase = re.search(r"[.!?,;:]$", cur[-1]["p"])
            if (len(cur) >= max_pal or len(txt) > max_chars or w["i"] - cur[-1]["f"] > gap_quebra or fim_frase):
                grupos.append(cur)
                cur = []
        cur.append(w)
    if cur:
        grupos.append(cur)
    return grupos


def linha_legenda(grupo, ativa, destaques):
    partes = []
    for n, w in enumerate(grupo):
        txt = esc(re.sub(r"[,;:]$", "", w["p"]).upper())
        dest = chave(w["p"]) in destaques
        if n == ativa:
            cor = VERDE if dest else CIANO
            partes.append(f"{{\\c{cor}\\fscx112\\fscy112}}{txt}{{\\c{BRANCO}\\fscx100\\fscy100}}")
        elif dest:
            partes.append(f"{{\\c{VERDE}\\fscx106\\fscy106}}{txt}{{\\c{BRANCO}\\fscx100\\fscy100}}")
        else:
            partes.append(txt)
    return " ".join(partes)


def eventos_legenda(palavras, destaques):
    ev = []
    grupos = agrupar(palavras)
    for gi, g in enumerate(grupos):
        ini = g[0]["i"]
        prox = grupos[gi + 1][0]["i"] if gi + 1 < len(grupos) else g[-1]["f"] + 0.4
        fim = prox if prox - g[-1]["f"] < 0.5 else g[-1]["f"] + 0.25
        for n, w in enumerate(g):
            a = ini if n == 0 else w["i"]
            b = g[n + 1]["i"] if n + 1 < len(g) else fim
            if b <= a:
                continue
            pop = "\\fscx80\\fscy80\\t(0,90,\\fscx100\\fscy100)" if n == 0 else ""
            ev.append(f"Dialogue: 2,{t(a)},{t(b)},Legenda,,0,0,0,,"
                      f"{{\\pos({POS_LEGENDA[0]},{POS_LEGENDA[1]}){pop}}}{linha_legenda(g, n, destaques)}")
    return ev


# ---------------------------------------------------------------------------
# Estilo "viral" (padrão): palavra ativa em preto sobre pílula amarela, grupo entra
# com pop + subida, palavras-chave em amarelo. Posições calculadas com as métricas
# reais da fonte (PIL/FreeType), então a pílula encaixa certinho na palavra.
AMARELO = "#ffd84d"
FONTE_VIRAL = "Inter Black"
ARQ_VIRAL = "Inter-Black.otf"
EM_POR_TAMANHO = 2048 / 2478  # em = tamanho ASS * (unitsPerEm / (winAscent + winDescent)) no Inter


def _medidor(tam):
    from PIL import ImageFont
    from comum import FONTES
    return ImageFont.truetype(str(FONTES / ARQ_VIRAL), max(1, round(tam * EM_POR_TAMANHO)))


def _pilula(w, h, r):
    r = min(r, h / 2, w / 2)
    k = r * 0.45
    return (f"m {r:.1f} 0 l {w - r:.1f} 0 b {w - k:.1f} 0 {w:.1f} {k:.1f} {w:.1f} {r:.1f} "
            f"l {w:.1f} {h - r:.1f} b {w:.1f} {h - k:.1f} {w - k:.1f} {h:.1f} {w - r:.1f} {h:.1f} "
            f"l {r:.1f} {h:.1f} b {k:.1f} {h:.1f} 0 {h - k:.1f} 0 {h - r:.1f} "
            f"l 0 {r:.1f} b 0 {k:.1f} {k:.1f} 0 {r:.1f} 0")


def eventos_viral(palavras, destaques, y_centro, tam=86, caixa_alta=False):
    ev = []
    amarelo, preto, branco = hex_ass(AMARELO), hex_ass("#000000"), hex_ass("#ffffff")
    grupos = agrupar(palavras, max_pal=3, max_chars=17)
    for gi, g in enumerate(grupos):
        textos = [re.sub(r"[,;:]$", "", w["p"]) for w in g]
        if caixa_alta:
            textos = [x.upper() for x in textos]
        T = tam if len(" ".join(textos)) <= 14 else int(tam * 0.86)
        f = _medidor(T)
        esp = f.getlength(" ")
        larg = [f.getlength(x) for x in textos]
        total = sum(larg) + esp * (len(textos) - 1)
        x = 540 - total / 2
        xs = []
        for L in larg:
            xs.append(x)
            x += L + esp
        ini = g[0]["i"]
        prox = grupos[gi + 1][0]["i"] if gi + 1 < len(grupos) else g[-1]["f"] + 0.5
        fim = prox if prox - g[-1]["f"] < 0.6 else g[-1]["f"] + 0.3
        topo = y_centro - T / 2
        for n, (txt, x0, L) in enumerate(zip(textos, xs, larg)):
            cx = x0 + L / 2
            cor = amarelo if chave(g[n]["p"]) in destaques else branco
            base = (f"{{\\an5\\move({cx:.1f},{y_centro + 16:.1f},{cx:.1f},{y_centro:.1f},0,120)\\fad(50,0)"
                    f"\\fscx86\\fscy86\\t(0,120,\\fscx100\\fscy100)\\fn{FONTE_VIRAL}\\fs{T}\\c{cor}"
                    f"\\3c{preto}\\bord{max(6, T // 9)}\\shad3\\4a&H80&}}{esc(txt)}")
            ev.append(f"Dialogue: 1,{t(ini)},{t(fim)},Legenda,,0,0,0,,{base}")
            a = max(ini, g[n]["i"] - 0.02)
            b = (g[n + 1]["i"] - 0.02) if n + 1 < len(g) else fim
            if b - a < 0.04:
                continue
            pad, h = T * 0.16, T * 0.86
            px, py = x0 - pad, topo + T * 0.10
            ev.append(f"Dialogue: 2,{t(a)},{t(b)},Legenda,,0,0,0,,{{\\an7\\pos({px:.1f},{py:.1f})\\bord0\\shad0"
                      f"\\c{amarelo}\\org({cx:.1f},{y_centro:.1f})\\fscx92\\fscy92\\t(0,70,\\fscx100\\fscy100)\\p1}}"
                      f"{_pilula(L + 2 * pad, h, T * 0.22)}{{\\p0}}")
            ev.append(f"Dialogue: 3,{t(a)},{t(b)},Legenda,,0,0,0,,{{\\an5\\pos({cx:.1f},{y_centro:.1f})\\fn{FONTE_VIRAL}"
                      f"\\fs{T}\\c{preto}\\bord0\\shad0\\org({cx:.1f},{y_centro:.1f})\\fscx92\\fscy92"
                      f"\\t(0,70,\\fscx100\\fscy100)}}{esc(txt)}")
    return ev


def eventos_textos(textos):
    ev = []
    for x in textos:
        est = x.get("estilo", "gancho")
        txt = esc(x["texto"]).replace("\n", "\\N")
        a, b = x["i"], x["f"]
        anim = "\\fad(120,150)"
        if est == "gancho":
            ev.append(f"Dialogue: 5,{t(a)},{t(b)},Gancho,,0,0,0,,{{{anim}\\fscx70\\fscy70\\t(0,140,\\fscx104\\fscy104)"
                      f"\\t(140,220,\\fscx100\\fscy100)}}{txt.upper()}")
        elif est == "faixa":
            ev.append(f"Dialogue: 5,{t(a)},{t(b)},Faixa,,0,0,0,,{{{anim}}}{txt.upper()}")
        elif est == "nota":
            ev.append(f"Dialogue: 5,{t(a)},{t(b)},Nota,,0,0,0,,{{\\pos({POS_NOTA[0]},{POS_NOTA[1]}){anim}"
                      f"\\fscx60\\fscy60\\t(0,160,\\fscx100\\fscy100)}}{txt}")
        elif est == "numero":
            ev.append(f"Dialogue: 5,{t(a)},{t(b)},Numero,,0,0,0,,{{\\pos({POS_NUMERO[0]},{POS_NUMERO[1]}){anim}"
                      f"\\fscx40\\fscy40\\t(0,180,\\fscx100\\fscy100)}}{txt}")
        elif est == "rodape":
            ev.append(f"Dialogue: 5,{t(a)},{t(b)},Rodape,,0,0,0,,{{{anim}}}{txt}")
        else:
            raise SystemExit(f"estilo desconhecido: {est}")
    return ev


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("transcricao")
    ap.add_argument("--saida", required=True)
    ap.add_argument("--textos")
    ap.add_argument("--destaques", default="")
    ap.add_argument("--correcoes")
    ap.add_argument("--sem-legenda", action="store_true")
    ap.add_argument("--estilo-legenda", default="viral", choices=["viral", "classico"],
                    help="viral: pílula amarela na palavra falada (padrão); classico: Anton caixa alta com ciano")
    ap.add_argument("--caixa-alta", action="store_true", help="legenda viral em CAIXA ALTA")
    ap.add_argument("--y-legenda", type=int, default=1240,
                    help="altura do centro da legenda; desça (até ~1440) se a boca/queixo estiver nessa linha")
    ap.add_argument("--y-nota", type=int, default=980,
                    help="altura das notas manuscritas; use ~430 (acima da cabeça) quando houver zoom no rosto")
    ap.add_argument("--esconder", default="", help="intervalos sem legenda, ex: '0-2.8,30.5-33'")
    a = ap.parse_args()

    palavras = ler_json(a.transcricao)["palavras"]
    if a.correcoes:
        corr = {chave(k): v for k, v in ler_json(a.correcoes).items()}
        for w in palavras:
            k = chave(w["p"])
            if k in corr:
                pont = re.search(r"[.,!?;:]*$", w["p"]).group(0)
                w["p"] = corr[k] + pont
    esconder = [tuple(map(float, x.split("-"))) for x in a.esconder.split(",") if x.strip()]
    palavras = [w for w in palavras if not any(i <= w["i"] < f for i, f in esconder)]
    destaques = {chave(d) for d in a.destaques.split(",") if d.strip()}

    global POS_LEGENDA, POS_NOTA
    POS_LEGENDA = (540, a.y_legenda)
    POS_NOTA = (540, a.y_nota)
    if a.sem_legenda:
        ev = []
    elif a.estilo_legenda == "viral":
        ev = eventos_viral(palavras, destaques, a.y_legenda, caixa_alta=a.caixa_alta)
    else:
        ev = eventos_legenda(palavras, destaques)
    if a.textos:
        ev += eventos_textos(ler_json(a.textos))
    pathlib.Path(a.saida).write_text(CABECALHO + "\n".join(ev) + "\n", encoding="utf-8")
    print(f"{len(ev)} eventos -> {a.saida}")


if __name__ == "__main__":
    main()
