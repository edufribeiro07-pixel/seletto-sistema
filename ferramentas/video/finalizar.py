#!/usr/bin/env python3
"""Etapa 4: acabamento e exportação do Reels.

Imagem: tratamento de cor (contraste, saturação, gama), redução leve de ruído de
celular, nitidez, vinheta discreta, LUT opcional, legendas/textos queimados e
cartela final com transição.

Áudio: limpeza de voz (passa-alta, redução de ruído, de-esser, EQ de presença,
compressor), trilha opcional com ducking automático sob a voz, efeitos sonoros
nos tempos pedidos e normalização em duas passadas para -14 LUFS / -1,5 dBTP.

Exporta H.264 High 1080x1920 30 fps, AAC 48 kHz 256 kbps, faststart.

Uso:
  python3 finalizar.py trabalho/corte.mp4 --legendas trabalho/legendas.ass --saida entrega/final.mp4 \
     [--cartela trabalho/cartela.png | --sem-cartela] [--musica trilha.mp3 --musica-db -24] \
     [--efeitos efeitos.json] [--cor natural|quente|vivo|neutro] [--lut arquivo.cube] [--sem-limpeza-voz]

efeitos.json: [{"t": 0.0, "tipo": "whoosh"}, {"t": 4.2, "tipo": "pop", "db": -6}]
(tipos: whoosh, pop, impacto, ding, tick, riser — ver sfx.py; ou "arquivo": "caminho.wav")
"""
import argparse
import json
import pathlib
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from comum import ALTURA, FONTES, FPS, LARGURA, ler_json, rodar, sondar  # noqa: E402
from sfx import gerar as gerar_sfx  # noqa: E402

CORES_PRESET = {
    # contraste, brilho, saturação, gama, balanço (vermelhos/azuis nos meios-tons)
    "natural": "eq=contrast=1.06:brightness=0.01:saturation=1.10:gamma=0.98",
    "quente": "eq=contrast=1.07:brightness=0.015:saturation=1.12:gamma=0.97,colorbalance=rm=0.04:bm=-0.04",
    "vivo": "eq=contrast=1.10:saturation=1.22:gamma=0.97,colorbalance=rh=0.02:bh=0.03",
    "neutro": "null",
}

CARTELA_DUR = 2.8
TRANSICAO = 0.35


def esc_filtro(p):
    return str(p).replace("\\", "/").replace(":", "\\:").replace("'", "\\'").replace(",", "\\,")


def cadeia_video(a, duracao):
    f = [CORES_PRESET[a.cor]]
    if a.lut:
        f.append(f"lut3d=file='{esc_filtro(a.lut)}'")
    if a.denoise:
        f.append("hqdn3d=1:1:3:3")
    f.append("unsharp=5:5:0.6:5:5:0")
    if a.vinheta:
        f.append("vignette=angle=PI/7:mode=forward")
    if a.legendas:
        f.append(f"subtitles=filename='{esc_filtro(a.legendas)}':fontsdir='{esc_filtro(FONTES)}'")
    f.append(f"fps={FPS},format=yuv420p")
    return ",".join(f)


def medir_loudnorm(wav, alvo):
    out = rodar(["ffmpeg", "-hide_banner", "-nostats", "-i", str(wav), "-af",
                 f"loudnorm=I={alvo}:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"])
    return json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", out, re.S).group(0))


def montar_audio(a, dur_video, dur_total, pasta):
    """Monta voz tratada + trilha + efeitos num WAV, normalizado em 2 passadas."""
    entradas = ["-i", a.video]
    voz = "[0:a]aresample=48000,aformat=channel_layouts=stereo"
    if not a.sem_limpeza_voz:
        # cadeia suave: limpar sem deixar a voz metálica ou "de rádio"
        voz += (",adeclip,highpass=f=80,afftdn=nr=6:nf=-50,"
                "equalizer=f=250:t=q:w=1.0:g=-2,equalizer=f=3200:t=q:w=1.2:g=2,deesser=i=0.25,"
                "acompressor=threshold=-20dB:ratio=2.5:attack=10:release=120:makeup=2dB")
    voz += f",apad=whole_dur={dur_total:.3f}[voz]"
    grafo, mix = [voz], ["[voz]"]
    n = 1
    if a.musica:
        entradas += ["-stream_loop", "-1", "-i", a.musica]
        grafo.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{dur_total:.3f},"
                     f"volume={a.musica_db}dB,afade=t=in:d=0.6,afade=t=out:st={dur_total - 1.2:.3f}:d=1.2[mus]")
        grafo.append("[voz]asplit=2[voz1][vozsc]")
        grafo.append("[mus][vozsc]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=450:makeup=1[musd]")
        mix = ["[voz1]", "[musd]"]
        n += 1
    efeitos = ler_json(a.efeitos) if a.efeitos else []
    if not a.sem_cartela:
        efeitos.append({"t": dur_video - TRANSICAO, "tipo": "whoosh", "db": -8})
    pasta_sfx = gerar_sfx() if efeitos else None
    for k, e in enumerate(efeitos):
        arq = e.get("arquivo") or str(pasta_sfx / f"{e['tipo']}.wav")
        entradas += ["-i", arq]
        atraso = int(max(0, e["t"]) * 1000)
        grafo.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={e.get('db', -10)}dB,"
                     f"adelay={atraso}|{atraso}[fx{k}]")
        mix.append(f"[fx{k}]")
        n += 1
    grafo.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:duration=first,atrim=0:{dur_total:.3f}[mix]")
    bruto = pasta / "mix.wav"
    rodar(["ffmpeg", "-y", "-hide_banner", *entradas, "-filter_complex", ";".join(grafo), "-map", "[mix]",
           "-ar", "48000", "-c:a", "pcm_s24le", str(bruto)])
    m = medir_loudnorm(bruto, a.lufs)
    final = pasta / "audio-final.wav"
    rodar(["ffmpeg", "-y", "-hide_banner", "-i", str(bruto), "-af",
           f"loudnorm=I={a.lufs}:TP=-1.5:LRA=9:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
           f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,"
           "aresample=48000", "-c:a", "pcm_s24le", str(final)])
    return final


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--saida", required=True)
    ap.add_argument("--legendas")
    ap.add_argument("--cartela")
    ap.add_argument("--sem-cartela", action="store_true")
    ap.add_argument("--musica")
    ap.add_argument("--musica-db", type=float, default=-22)
    ap.add_argument("--efeitos")
    ap.add_argument("--cor", default="natural", choices=list(CORES_PRESET))
    ap.add_argument("--lut")
    ap.add_argument("--denoise", action="store_true", help="só para vídeo muito granulado (suaviza detalhes)")
    ap.add_argument("--vinheta", action="store_true")
    ap.add_argument("--sem-limpeza-voz", action="store_true")
    ap.add_argument("--lufs", type=float, default=-14)
    ap.add_argument("--crf", type=int, default=15)
    a = ap.parse_args()

    info = sondar(a.video)
    if (info["largura"], info["altura"]) != (LARGURA, ALTURA):
        raise SystemExit("Passe primeiro pelo cortar.py (ele reenquadra para 1080x1920).")
    dur = info["duracao"]
    saida = pathlib.Path(a.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        cartela = a.cartela
        if not a.sem_cartela and not cartela:
            cartela = td / "cartela.png"
            subprocess.run([sys.executable, str(pathlib.Path(__file__).parent / "artes.py"), "cartela",
                            "--saida", str(cartela)], check=True, capture_output=True)
        total = dur if a.sem_cartela else dur + CARTELA_DUR - TRANSICAO

        audio = montar_audio(a, dur, total, td) if info["tem_audio"] else None

        entradas = ["-i", a.video]
        fv = f"[0:v]{cadeia_video(a, dur)}[base]"
        if a.sem_cartela:
            grafo, saida_v = fv, "[base]"
        else:
            entradas += ["-loop", "1", "-t", f"{CARTELA_DUR}", "-framerate", str(FPS), "-i", str(cartela)]
            # cartela com leve aproximação (zoom de 100% a 104%)
            zp = (f"[1:v]scale={LARGURA * 2}:{ALTURA * 2},zoompan=z='1+0.04*on/{int(CARTELA_DUR * FPS)}':"
                  f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={LARGURA}x{ALTURA}:fps={FPS},format=yuv420p,setsar=1[cart]")
            grafo = (f"{fv};{zp};[base][cart]xfade=transition=smoothup:duration={TRANSICAO}:"
                     f"offset={dur - TRANSICAO:.3f}[v]")
            saida_v = "[v]"
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *entradas]
        if audio:
            cmd += ["-i", str(audio)]
        cmd += ["-filter_complex", grafo, "-map", saida_v]
        if audio:
            cmd += ["-map", f"{1 if a.sem_cartela else 2}:a", "-c:a", "aac", "-b:a", "320k", "-ar", "48000"]
        cmd += ["-c:v", "libx264", "-profile:v", "high", "-level", "4.2", "-preset", "slow", "-crf", str(a.crf),
                "-pix_fmt", "yuv420p", "-r", str(FPS), "-g", str(FPS * 2), "-tune", "film", "-maxrate", "25M", "-bufsize", "50M", "-color_primaries", "bt709",
                "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart",
                "-t", f"{total:.3f}", str(saida)]
        rodar(cmd)
    print(f"Pronto: {saida} ({total:.1f}s)")


if __name__ == "__main__":
    main()
