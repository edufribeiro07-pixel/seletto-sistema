#!/usr/bin/env python3
"""Gera a biblioteca de efeitos sonoros (sintetizados no ffmpeg, sem direitos autorais).

  python3 sfx.py            -> cria marca/sfx/{whoosh,pop,impacto,ding,tick,riser}.wav

Use com moderação: 1 efeito a cada 3–6 s no máximo, sempre abaixo da voz.
"""
import pathlib
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from comum import MARCA  # noqa: E402

PASTA = MARCA / "sfx"

RECEITAS = {
    # ar passando: ruído rosa filtrado com subida e descida rápidas
    "whoosh": ("anoisesrc=color=pink:d=0.55:a=0.9,highpass=f=350,lowpass=f=5000,"
               "afade=t=in:d=0.28:curve=exp,afade=t=out:st=0.28:d=0.27:curve=exp,volume=0.9"),
    # estalo curto para texto entrando
    "pop": ("sine=f=880:d=0.09,afade=t=out:d=0.09:curve=exp,"
            "aecho=0.6:0.3:12:0.25,volume=0.7"),
    # batida grave para número/estatística
    "impacto": ("sine=f=55:d=0.6,afade=t=out:d=0.6:curve=exp,volume=2.2,"
                "aecho=0.7:0.4:40:0.2"),
    # notificação/acerto
    "ding": ("sine=f=1318:d=0.35,afade=t=out:d=0.35:curve=exp,volume=0.5"),
    # clique de lista/checklist
    "tick": ("anoisesrc=color=white:d=0.03:a=0.8,highpass=f=2000,afade=t=out:d=0.03,volume=0.6"),
    # subida de tensão antes da revelação
    "riser": ("anoisesrc=color=pink:d=1.2:a=0.7,highpass=f=600,afade=t=in:d=1.15:curve=qsin,volume=0.6"),
}


def gerar(forcar=False):
    PASTA.mkdir(parents=True, exist_ok=True)
    for nome, filtro in RECEITAS.items():
        destino = PASTA / f"{nome}.wav"
        if destino.exists() and not forcar:
            continue
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", filtro,
                        "-ar", "48000", "-ac", "2", str(destino)], check=True)
    return PASTA


if __name__ == "__main__":
    print(gerar(forcar="--forcar" in sys.argv))
