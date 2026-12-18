#!/usr/bin/env python3
"""Etapa 5: controle de qualidade do vídeo final (o Crítico roda isto ANTES de aprovar).

Verifica: specs (1080x1920, 30 fps, H.264, AAC 48k), loudness (-14 LUFS ±1, pico ≤ -1 dBTP),
quadros pretos, congelamentos, silêncio no início, duração, e gera:
  qc-quadros.jpg     grade de quadros com as zonas da interface do Instagram em vermelho
  qc-relatorio.md    APROVADO / REPROVADO por item

Uso: python3 checar.py entrega/final.mp4 [--saida trabalho/]
"""
import argparse
import pathlib
import re
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from comum import ALTURA, LARGURA, SEGURO_BASE, SEGURO_DIREITA, SEGURO_TOPO, rodar, sondar  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--saida")
    a = ap.parse_args()
    out = pathlib.Path(a.saida or pathlib.Path(a.video).parent)
    out.mkdir(parents=True, exist_ok=True)
    info = sondar(a.video)
    dur = info["duracao"]
    itens = []

    def item(nome, ok, detalhe):
        itens.append((("✅" if ok else "❌"), nome, detalhe))

    item("Resolução 1080x1920", (info.get("largura"), info.get("altura")) == (LARGURA, ALTURA),
         f"{info.get('largura')}x{info.get('altura')}")
    item("30 fps", abs(info.get("fps", 0) - 30) < 0.1, f"{info.get('fps')}")
    item("H.264 / AAC", info.get("codec_video") == "h264" and info.get("codec_audio") == "aac",
         f"{info.get('codec_video')} / {info.get('codec_audio')}")
    item("Duração até 90s (ideal 20–60s)", dur <= 90, f"{dur:.1f}s")

    r = rodar(["ffmpeg", "-hide_banner", "-nostats", "-i", a.video,
               "-af", "ebur128=peak=true", "-vf", "blackdetect=d=0.25:pix_th=0.08,freezedetect=n=0.003:d=1.2",
               "-f", "null", "-"])
    bloco = r[r.rfind("Summary:"):]
    lufs = float(re.search(r"I:\s+(-?[\d.]+) LUFS", bloco).group(1)) if info["tem_audio"] else None
    pico = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", bloco).group(1)) if info["tem_audio"] else None
    item("Loudness -14 LUFS (±1)", lufs is not None and abs(lufs + 14) <= 1, f"{lufs} LUFS")
    item("Pico real ≤ -1 dBTP", pico is not None and pico <= -1.0, f"{pico} dBTP")
    pretos = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", r)
    item("Sem tela preta", not pretos, ", ".join(f"{float(x):.1f}–{float(y):.1f}s" for x, y in pretos) or "ok")
    congel = re.findall(r"freeze_start: ([\d.]+)", r)
    congel_meio = [c for c in congel if float(c) < dur - 3.5]  # cartela final é estática de propósito
    item("Sem imagem congelada (fora a cartela)", not congel_meio, ", ".join(f"{float(c):.1f}s" for c in congel_meio) or "ok")
    s = rodar(["ffmpeg", "-hide_banner", "-nostats", "-t", "1.5", "-i", a.video, "-af",
               "silencedetect=noise=-40dB:d=0.4", "-f", "null", "-"])
    inicio_mudo = re.search(r"silence_start: (-?[\d.]+)", s)
    item("Começa falando/soando em até 0,4s", not (inicio_mudo and float(inicio_mudo.group(1)) < 0.1), "gancho imediato")

    # grade de quadros com zonas de interface
    n = 12
    quadros = []
    for k in range(n):
        tq = min(dur - 0.05, (k + 0.5) * dur / n)
        p = out / f"_q{k}.png"
        rodar(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{tq:.2f}", "-i", a.video, "-frames:v", "1",
               "-vf", "scale=270:480", str(p)])
        im = Image.open(p).convert("RGB")
        d = ImageDraw.Draw(im, "RGBA")
        e = 270 / LARGURA
        d.rectangle((0, 0, 270, SEGURO_TOPO * e), fill=(255, 0, 0, 60))
        d.rectangle((0, SEGURO_BASE * e, 270, 480), fill=(255, 0, 0, 60))
        d.rectangle((SEGURO_DIREITA * e, 0, 270, 480), fill=(255, 0, 0, 40))
        d.text((6, 6), f"{tq:.1f}s", fill=(255, 255, 0))
        quadros.append(im)
        p.unlink()
    grade = Image.new("RGB", (6 * 274, 2 * 484), "black")
    for k, im in enumerate(quadros):
        grade.paste(im, ((k % 6) * 274, (k // 6) * 484))
    grade.save(out / "qc-quadros.jpg", quality=88)

    reprovados = [i for i in itens if i[0] == "❌"]
    rel = ["# Controle de qualidade", "", f"Vídeo: `{a.video}`", "",
           f"**{'APROVADO TECNICAMENTE' if not reprovados else f'REPROVADO EM {len(reprovados)} ITEM(NS)'}**", ""]
    rel += [f"- {s_} {nome}: {det}" for s_, nome, det in itens]
    rel += ["", "Grade de quadros: `qc-quadros.jpg` (vermelho = área coberta pela interface do Instagram; "
                "nenhum texto importante pode ficar ali)."]
    (out / "qc-relatorio.md").write_text("\n".join(rel) + "\n", encoding="utf-8")
    print("\n".join(rel))
    sys.exit(1 if reprovados else 0)


if __name__ == "__main__":
    main()
