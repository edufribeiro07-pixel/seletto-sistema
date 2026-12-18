#!/usr/bin/env python3
"""Artes estáticas do vídeo: cartela final (CTA) e capa do Reels.

  python3 artes.py cartela --saida trabalho/cartela.png \
      [--titulo "DIAGNÓSTICO SELETTO"] [--linha "Cotação 100% online e gratuita"] [--botao "Chama no WhatsApp"]

  python3 artes.py capa --video trabalho/final.mp4 --tempo 1.2 --saida trabalho/capa.jpg \
      --titulo "SEU PLANO|PODE ESTAR|CARO DEMAIS" [--destaque 3]

Na capa, "|" quebra linha e --destaque N pinta a linha N (1 = primeira) de ciano.
O título termina em y=1350 (ajustável com --y-base); mantenha tudo entre y=240 e y=1680,
a área que aparece no grid 3:4 do perfil.
"""
import argparse
import pathlib
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from comum import ALTURA, CORES, FONTES, INSTAGRAM, LARGURA, MARCA, WHATSAPP  # noqa: E402

ANTON = str(FONTES / "Anton-Latin.ttf")
INTER = str(FONTES / "Inter-ExtraBold.otf")


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def fundo_navy():
    """Gradiente azul da marca com brilho ciano/violeta (mesmo clima das artes do Instagram)."""
    pequeno = Image.new("RGB", (LARGURA // 4, ALTURA // 4))
    px = pequeno.load()
    w, h = pequeno.size
    c1, c2 = rgb("#1b22a7"), rgb("#0f1370")
    for y in range(h):
        k = y / h
        for x in range(w):
            r, g, b = [int(c1[i] * (1 - k) + c2[i] * k) for i in range(3)]
            d1 = max(0, 1 - (((x - w * 0.9) / (w * 0.9)) ** 2 + ((y - 0) / (h * 0.45)) ** 2))
            d2 = max(0, 1 - (((x - 0) / (w * 0.9)) ** 2 + ((y - h) / (h * 0.45)) ** 2))
            r, g, b = r + int(40 * d1) + int(50 * d2), g + int(60 * d1) + int(10 * d2), b + int(60 * d1) + int(50 * d2)
            px[x, y] = (min(r, 255), min(g, 255), min(b, 255))
    return pequeno.resize((LARGURA, ALTURA), Image.BICUBIC).filter(ImageFilter.GaussianBlur(6))


def texto_centro(d, y, txt, fonte, cor):
    w = d.textlength(txt, font=fonte)
    d.text(((LARGURA - w) / 2, y), txt, font=fonte, fill=cor)


def logo(cor="branco", largura=520):
    im = Image.open(MARCA / f"logo-{cor}.png").convert("RGBA")
    return im.resize((largura, int(im.height * largura / im.width)), Image.LANCZOS)


def cartela(a):
    im = fundo_navy().convert("RGBA")
    d = ImageDraw.Draw(im)
    lg = logo("branco", 560)
    im.alpha_composite(lg, ((LARGURA - lg.width) // 2, 430))
    f1 = ImageFont.truetype(ANTON, 128)
    linhas = a.titulo.split("|")
    y = 760
    for n, ln in enumerate(linhas):
        texto_centro(d, y, ln.upper(), f1, rgb(CORES["cyan"]) if n == len(linhas) - 1 else (255, 255, 255))
        y += 150
    f2 = ImageFont.truetype(INTER, 50)
    texto_centro(d, y + 30, a.linha, f2, (255, 255, 255))
    # botão verde do WhatsApp
    by, bh, bw = y + 170, 140, 820
    bx = (LARGURA - bw) // 2
    sombra = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sombra).rounded_rectangle((bx, by + 24, bx + bw, by + bh + 24), 70, fill=(37, 211, 102, 140))
    im.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(24)))
    d.rounded_rectangle((bx, by, bx + bw, by + bh), 70, fill=rgb(CORES["green"]))
    f3 = ImageFont.truetype(INTER, 54)
    texto_centro(d, by + 38, a.botao, f3, (255, 255, 255))
    f4 = ImageFont.truetype(INTER, 62)
    texto_centro(d, by + bh + 50, WHATSAPP, f4, (255, 255, 255))
    f5 = ImageFont.truetype(INTER, 36)
    texto_centro(d, by + bh + 150, INSTAGRAM, f5, (200, 205, 255))
    im.convert("RGB").save(a.saida)
    print(a.saida)


def capa(a):
    with tempfile.TemporaryDirectory() as td:
        q = pathlib.Path(td) / "q.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(a.tempo), "-i", a.video, "-frames:v", "1",
                        "-vf", f"scale={LARGURA}:{ALTURA}:force_original_aspect_ratio=increase,crop={LARGURA}:{ALTURA}",
                        str(q)], check=True)
        base = Image.open(q).convert("RGBA")
    # escurece de baixo para cima para o título ler bem
    grad = Image.new("L", (1, ALTURA))
    for y in range(ALTURA):
        grad.putpixel((0, y), int(215 * max(0, (y - 420) / (ALTURA - 420)) ** 0.9))
    sombra = Image.new("RGBA", base.size, rgb(CORES["ink"]) + (0,))
    sombra.putalpha(grad.resize(base.size))
    base.alpha_composite(sombra)
    d = ImageDraw.Draw(base)
    linhas = a.titulo.split("|")
    tam = 190 if max(len(x) for x in linhas) <= 10 else 150
    f = ImageFont.truetype(ANTON, tam)
    y = a.y_base - len(linhas) * (tam + 10)
    for n, ln in enumerate(linhas, 1):
        cor = rgb(CORES["cyan"]) if n == a.destaque else (255, 255, 255)
        w = d.textlength(ln.upper(), font=f)
        x = (LARGURA - w) / 2
        d.text((x + 6, y + 8), ln.upper(), font=f, fill=(0, 0, 0, 150))
        d.text((x, y), ln.upper(), font=f, fill=cor)
        y += tam + 10
    lg = logo("branco", 300)
    # logo embaixo do título; se o título desceu (rosto baixo no quadro), o logo vai para o topo do recorte do perfil
    base.alpha_composite(lg, ((LARGURA - lg.width) // 2, a.y_base + 50 if a.y_base <= 1400 else 290))
    base.convert("RGB").save(a.saida, quality=92)
    print(a.saida)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("cartela")
    c.add_argument("--saida", required=True)
    c.add_argument("--titulo", default="Diagnóstico|Seletto")
    c.add_argument("--linha", default="Cotação 100% online e gratuita")
    c.add_argument("--botao", default="Chama no WhatsApp")
    k = sub.add_parser("capa")
    k.add_argument("--video", required=True)
    k.add_argument("--tempo", type=float, default=1.0)
    k.add_argument("--titulo", required=True)
    k.add_argument("--destaque", type=int, default=0)
    k.add_argument("--y-base", type=int, default=1350,
                   help="onde termina o título; use ~1660 quando o rosto está baixo, para não cobrir olhos e boca")
    k.add_argument("--saida", required=True)
    a = ap.parse_args()
    cartela(a) if a.cmd == "cartela" else capa(a)


if __name__ == "__main__":
    main()
