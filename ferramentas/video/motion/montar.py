#!/usr/bin/env python3
"""Junta o vídeo renderizado pelo HyperFrames (mudo) com a voz tratada e os efeitos sonoros.

  python3 montar.py projeto/video.mp4 --audio camera.mov --sfx projeto/sfx.json --saida final.mp4
        [--voz natural|limpa] [--musica trilha.mp3 --musica-db -24] [--lufs -14]

Voz "natural" (padrão): só tira o grave de fundo e segura os picos. É a que menos mexe no timbre.
Voz "limpa": acrescenta redução de ruído leve, para gravação com chiado ou ar-condicionado.
O vídeo NÃO é recomprimido em cima do render (só copia), para não perder qualidade.
"""
import argparse
import json
import pathlib
import re
import subprocess
import sys
import tempfile

AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))
from sfx import gerar as gerar_sfx  # noqa: E402

VOZ = {
    "natural": "highpass=f=70,acompressor=threshold=-18dB:ratio=2:attack=15:release=150:makeup=1.5dB,alimiter=limit=0.95",
    "limpa": ("highpass=f=80,afftdn=nr=8:nf=-45:tn=1,equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=4000:t=q:w=1.5:g=1.5,"
              "acompressor=threshold=-18dB:ratio=2.5:attack=12:release=140:makeup=2dB,alimiter=limit=0.95"),
}


def rodar(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(r.stderr[-3000:])
    return r.stderr


def duracao(arq):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arq)]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--audio", required=True, help="arquivo com a voz na mesma linha do tempo (o corte)")
    ap.add_argument("--sfx")
    ap.add_argument("--saida", required=True)
    ap.add_argument("--voz", default="natural", choices=list(VOZ))
    ap.add_argument("--musica")
    ap.add_argument("--musica-db", type=float, default=-24)
    ap.add_argument("--sfx-db", type=float, default=0, help="ajuste geral dos efeitos (ex.: -3)")
    ap.add_argument("--lufs", type=float, default=-14)
    a = ap.parse_args()

    total = duracao(a.video)
    entradas = ["-i", a.audio]
    grafo = [f"[0:a]aresample=48000,aformat=channel_layouts=stereo,{VOZ[a.voz]},apad=whole_dur={total:.3f}[voz]"]
    mix = ["[voz]"]
    n = 1
    if a.musica:
        entradas += ["-stream_loop", "-1", "-i", a.musica]
        grafo.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{total:.3f},volume={a.musica_db}dB,"
                     f"afade=t=in:d=0.8,afade=t=out:st={total - 1.5:.3f}:d=1.5[mus]")
        grafo.append("[voz]asplit=2[voz1][vsc]")
        grafo.append("[mus][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=450[musd]")
        mix = ["[voz1]", "[musd]"]
        n += 1
    efeitos = json.loads(pathlib.Path(a.sfx).read_text()) if a.sfx else []
    if efeitos:
        pasta = gerar_sfx()
        for k, x in enumerate(efeitos):
            entradas += ["-i", x.get("arquivo") or str(pasta / f"{x['tipo']}.wav")]
            ms = int(max(0, x["t"]) * 1000)
            grafo.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={x.get('db', -14) + a.sfx_db}dB,adelay={ms}|{ms}[fx{k}]")
            mix.append(f"[fx{k}]")
            n += 1
    grafo.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:duration=first,atrim=0:{total:.3f}[mix]")
    with tempfile.TemporaryDirectory() as td:
        bruto = pathlib.Path(td) / "mix.wav"
        rodar(["ffmpeg", "-y", "-hide_banner", *entradas, "-filter_complex", ";".join(grafo), "-map", "[mix]", "-c:a", "pcm_s24le", str(bruto)])
        out = rodar(["ffmpeg", "-hide_banner", "-nostats", "-i", str(bruto), "-af", f"loudnorm=I={a.lufs}:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"])
        m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", out, re.S).group(0))
        final = pathlib.Path(td) / "final.wav"
        rodar(["ffmpeg", "-y", "-hide_banner", "-i", str(bruto), "-af",
               f"loudnorm=I={a.lufs}:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
               f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000", "-c:a", "pcm_s24le", str(final)])
        pathlib.Path(a.saida).parent.mkdir(parents=True, exist_ok=True)
        rodar(["ffmpeg", "-y", "-hide_banner", "-i", a.video, "-i", str(final), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
               "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", "-shortest", a.saida])
    print(f"Pronto: {a.saida} ({total:.1f}s, voz {a.voz}, {len(efeitos)} efeitos)")


if __name__ == "__main__":
    main()
