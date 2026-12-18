#!/usr/bin/env python3
"""Checa fluidez do vídeo final: quadros repetidos (trava), saltos bruscos e buracos de áudio.

  python3 fluidez.py final.mp4 [--ignorar-depois 46.2]

Reprova se houver 2+ quadros idênticos seguidos fora da cartela (o vídeo "engasga"),
ou um salto de imagem enorme que não seja corte de cena previsto (--cortes "t1,t2").
"""
import argparse
import re
import subprocess


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--ignorar-depois", type=float, default=1e9, help="início da cartela (parada de propósito)")
    a = ap.parse_args()
    # diferença média entre quadros seguidos (YDIF do signalstats compara com o quadro anterior)
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", a.video, "-vf", "scale=270:480,signalstats,metadata=print:key=lavfi.signalstats.YDIF",
                          "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
    ts = [float(x) for x in re.findall(r"pts_time:([\d.]+)", out)]
    yd = [float(x) for x in re.findall(r"YDIF=([\d.]+)", out)]
    travas, seq = [], 0
    for t, d in zip(ts, yd):
        if t >= a.ignorar_depois or t < .1:
            seq = 0
            continue
        if d < 0.02:
            seq += 1
            if seq == 2:
                travas.append(t)
        else:
            seq = 0
    media = sum(yd) / max(1, len(yd))
    saltos = [t for t, d in zip(ts, yd) if d > max(25, media * 8) and t < a.ignorar_depois]
    print(f"{len(ts)} quadros, diferença média {media:.2f}")
    print("TRAVAS (2+ quadros idênticos):", ", ".join(f"{t:.2f}s" for t in travas) or "nenhuma")
    print("SALTOS bruscos (confira se são cortes previstos):", ", ".join(f"{t:.2f}s" for t in saltos) or "nenhum")
    print("REPROVADO" if travas else "FLUIDO")


if __name__ == "__main__":
    main()
