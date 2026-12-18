#!/usr/bin/env python3
"""Monta a câmera a partir de VÁRIOS takes (arquivos diferentes), já tirando as pausas,
e gera as palavras na linha do tempo final (para o gerar.py).

  python3 juntar.py plano.json --saida pasta/

plano.json:
{"trechos": [
   {"arquivo": "a/bruto.mp4", "transcricao": "a/transcricao.json", "i": 6.0, "f": 9.8},
   {"arquivo": "c/bruto.mp4", "transcricao": "c/transcricao.json", "i": 0.0, "f": 11.3}
 ],
 "pausa_max": 0.28,          # pausa maior que isso entre palavras é encurtada
 "folga": 0.10,              # respiro antes/depois de cada fala
 "correcoes": {"seleto.": "Seletto.", "decuamos": "adequamos"}}

Saída: camera.mov (1080x1920, 30 qps, ProRes-like qualidade alta em H.264 crf 10), palavras.json, plano-final.json.
"""
import argparse
import json
import pathlib
import subprocess
import tempfile


def sub_trechos(palavras, i, f, pausa_max, folga):
    # o Whisper às vezes "estica" a primeira/última palavra sobre o silêncio: limita a ~0,75 s
    palavras = [dict(w, i=max(w["i"], w["f"] - .75), f=min(w["f"], max(w["i"], w["f"] - .75) + .75)) for w in palavras]
    ws = [w for w in palavras if w["i"] >= i - .05 and w["f"] <= f + .05]
    if not ws:
        return [], []
    blocos, atual = [], [ws[0]]
    for w in ws[1:]:
        if w["i"] - atual[-1]["f"] > pausa_max:
            blocos.append(atual)
            atual = [w]
        else:
            atual.append(w)
    blocos.append(atual)
    out = []
    for b in blocos:
        a0 = max(i, b[0]["i"] - folga)
        a1 = min(f, b[-1]["f"] + folga)
        out.append((a0, a1, b))
    return out


def apertar(cam, palavras, limite=.3, deixa=.14):
    """Encurta silêncios reais (medidos no áudio, não no Whisper) maiores que `limite` para `deixa` segundos."""
    import re
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(cam), "-af", f"silencedetect=n=-35dB:d={limite}",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    ini = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
    fim = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(cam)]))
    cortes = [(a + deixa / 2, b - deixa / 2) for a, b in zip(ini, fim) if a > .05 and b < dur - .05]
    if not cortes:
        return palavras
    keep, t0 = [], 0.0
    for a, b in cortes:
        keep.append((t0, a))
        t0 = b
    keep.append((t0, dur))
    partes = "".join(f"[0:v]trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS[v{k}];[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,"
                     f"afade=t=in:d=0.01,afade=t=out:st={max(0, b - a - .01):.3f}:d=0.01[a{k}];" for k, (a, b) in enumerate(keep))
    partes += "".join(f"[v{k}][a{k}]" for k in range(len(keep))) + f"concat=n={len(keep)}:v=1:a=1[v][a]"
    tmp = cam.with_name("camera-tmp.mov")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(cam), "-filter_complex", partes, "-map", "[v]", "-map", "[a]",
                    "-c:v", "libx264", "-crf", "8", "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "pcm_s16le", str(tmp)], check=True)
    tmp.replace(cam)

    def mapa(t):
        tirado = 0.0
        for a, b in cortes:
            if t >= b:
                tirado += b - a
            elif t > a:
                return a - tirado
        return t - tirado
    for w in palavras:
        w["i"], w["f"] = round(mapa(w["i"]), 3), round(mapa(w["f"]), 3)
    print(f"silêncios encurtados: {len(cortes)} ({sum(b - a for a, b in cortes):.2f}s a menos)")
    return palavras


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plano")
    ap.add_argument("--saida", required=True)
    a = ap.parse_args()
    pp = pathlib.Path(a.plano).resolve()
    base = pp.parent
    cfg = json.loads(pp.read_text(encoding="utf-8"))
    saida = pathlib.Path(a.saida)
    saida.mkdir(parents=True, exist_ok=True)
    corr = cfg.get("correcoes", {})
    pausa, folga = cfg.get("pausa_max", .28), cfg.get("folga", .10)

    pedacos, palavras_final, plano_final = [], [], []
    t = 0.0
    for tr in cfg["trechos"]:
        pal = json.loads((base / tr["transcricao"]).read_text(encoding="utf-8"))["palavras"]
        for a0, a1, ws in sub_trechos(pal, tr["i"], tr["f"], pausa, folga):
            pedacos.append((base / tr["arquivo"], a0, a1))
            for w in ws:
                p = corr.get(w["p"], w["p"])
                palavras_final.append({"p": p, "i": round(t + w["i"] - a0, 3), "f": round(t + w["f"] - a0, 3)})
            plano_final.append({"arquivo": tr["arquivo"], "i": a0, "f": a1, "t": round(t, 3)})
            t += a1 - a0

    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        lista = []
        for k, (arq, a0, a1) in enumerate(pedacos):
            out = td / f"p{k:03d}.mov"
            # corte preciso (-ss antes de -i é exato ao recodificar; filtros veem o tempo a partir de 0), reenquadra para 1080x1920 sem perder (lanczos), 30 qps, áudio 48k
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{a0:.3f}", "-i", str(arq), "-t", f"{a1 - a0:.3f}",
                            "-vf", "scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos+accurate_rnd,crop=1080:1920,setsar=1,fps=30",
                            "-af", "asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:d=0.012,afade=t=out:st=%.3f:d=0.012" % max(0, a1 - a0 - .012),
                            "-c:v", "libx264", "-crf", "8", "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "pcm_s16le", str(out)], check=True)
            lista.append(f"file '{out}'")
        (td / "lista.txt").write_text("\n".join(lista))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(td / "lista.txt"),
                        "-c", "copy", str(saida / "camera.mov")], check=True)
    if cfg.get("apertar", True):
        palavras_final = apertar(saida / "camera.mov", palavras_final, cfg.get("silencio_max", .3))
    (saida / "palavras.json").write_text(json.dumps({"palavras": palavras_final}, ensure_ascii=False, indent=1), encoding="utf-8")
    (saida / "plano-final.json").write_text(json.dumps(plano_final, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"camera.mov: {t:.2f}s em {len(pedacos)} pedaços; {len(palavras_final)} palavras")
    print(" ".join(f'{w["p"]}@{w["i"]:.2f}' for w in palavras_final))


if __name__ == "__main__":
    main()
