#!/usr/bin/env python3
"""Etapa 2: corte (jump cuts), reenquadramento 9:16 e zooms por trecho.

Dois modos:
  --auto          monta o plano sozinho a partir da transcrição: remove silêncios,
                  respiros longos e (opcional) vícios de linguagem isolados.
  --plano X.json  usa um plano escrito pelo Editor (recomendado depois do --auto,
                  para tirar repetições, gaguejos e takes ruins).

Formato do plano (tempos em segundos do vídeo CRU):
{
  "segmentos": [
    {"i": 0.42, "f": 3.10, "zoom": 1.0},
    {"i": 3.55, "f": 6.80, "zoom": 1.15, "foco": [0.5, 0.40]},   # punch-in no rosto
    {"i": 7.10, "f": 9.00, "zoom": 1.0, "nota": "repetiu a frase, ficou o 2º take"}
  ]
}
"zoom" > 1 corta para dentro (1.10 a 1.25 é o normal em fala). "foco" é a âncora do
zoom (x, y de 0 a 1): esse ponto fica parado na tela e o resto cresce em volta dele.
[0.5, 0.40] (padrão) aproxima mantendo o rosto onde está; [0.5, 1.0] ancora na base
e sobe o rosto (bom quando a pessoa gravou com o rosto baixo no quadro).

Saídas: o vídeo cortado (.mov quase sem perda + .mp4 para visualizar; use o .mov no finalizar.py), o plano usado (plano-usado.json) e a transcrição
re-sincronizada com a nova linha do tempo (transcricao-cortada.json).

Uso:
  python3 cortar.py BRUTO.mp4 --transcricao trabalho/transcricao.json --auto --saida trabalho/corte.mp4
  python3 cortar.py BRUTO.mp4 --transcricao trabalho/transcricao.json --plano plano.json --saida trabalho/corte.mp4
"""
import argparse
import pathlib
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from comum import ALTURA, FPS, LARGURA, ler_json, reenquadrar_9x16, rodar, salvar_json, sondar  # noqa: E402

VICIOS_ISOLADOS = {"né", "tipo", "ahn", "hum", "éé", "é", "eh", "ah", "aham", "hã"}


def limpa(p):
    return re.sub(r"[^\wáàâãéêíóôõúçü]", "", p.lower())


def plano_automatico(palavras, duracao, gap_max=0.28, pre=0.10, pos=0.16, remover_vicios=True,
                     zoom_alternado=1.12, min_seg=0.6):
    ws = [w for w in palavras if not (remover_vicios and limpa(w["p"]) in VICIOS_ISOLADOS
                                      and (w["f"] - w["i"]) < 0.6)]
    if not ws:
        return {"segmentos": [{"i": 0, "f": duracao, "zoom": 1.0}]}
    segs, cur = [], [ws[0]["i"], ws[0]["f"]]
    for w in ws[1:]:
        if w["i"] - cur[1] <= gap_max:
            cur[1] = w["f"]
        else:
            segs.append(cur)
            cur = [w["i"], w["f"]]
    segs.append(cur)
    out = []
    for a, b in segs:
        a, b = max(0.0, a - pre), min(duracao, b + pos)
        if out and a <= out[-1]["f"] + 0.05:  # encostou no anterior: emenda
            out[-1]["f"] = b
            continue
        out.append({"i": round(a, 3), "f": round(b, 3)})
    # junta trechos curtos demais com o vizinho (corte picotado incomoda)
    final = []
    for s in out:
        if final and (s["f"] - s["i"] < min_seg or final[-1]["f"] - final[-1]["i"] < min_seg) \
                and s["i"] - final[-1]["f"] < 0.6:
            final[-1]["f"] = s["f"]
        else:
            final.append(s)
    # punch-in alternado: cada corte "pula" entre plano aberto e fechado, disfarçando o jump cut
    for n, s in enumerate(final):
        s["zoom"] = 1.0 if n % 2 == 0 else zoom_alternado
    return {"segmentos": final}


def render_segmento(args):
    n, s, video, filtro_base, pasta, tem_audio = args
    z = float(s.get("zoom", 1.0))
    fx, fy = s.get("foco", [0.5, 0.40])
    vf = filtro_base
    if z > 1.001:
        W, H = int(round(LARGURA * z / 2) * 2), int(round(ALTURA * z / 2) * 2)
        # "foco" é a âncora: o ponto (fx, fy) da imagem fica parado na tela e o resto cresce em volta.
        x = f"{fx * (W - LARGURA):.1f}"
        y = f"{fy * (H - ALTURA):.1f}"
        vf += f",scale={W}:{H}:flags=lanczos+accurate_rnd+full_chroma_int,crop={LARGURA}:{ALTURA}:{x}:{y}"
    dur = s["f"] - s["i"]
    vf += f",fps={FPS},format=yuv420p"
    saida = pasta / f"seg{n:04d}.mp4"
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", f"{s['i']:.3f}", "-t", f"{dur:.3f}",
           "-i", str(video), "-filter_complex", f"[0:v]{vf}[v]", "-map", "[v]"]
    if tem_audio:
        fade = min(0.015, dur / 4)
        cmd += ["-map", "0:a:0", "-af",
                f"aresample=48000,afade=t=in:d={fade},afade=t=out:st={dur - fade:.3f}:d={fade}",
                "-c:a", "pcm_s16le"]
    cmd += ["-c:v", "libx264", "-preset", "fast", "-crf", "8", "-t", f"{dur:.3f}", str(saida.with_suffix(".mov"))]
    rodar(cmd)
    return saida.with_suffix(".mov")


def remapear(palavras, segmentos):
    out, base = [], 0.0
    for s in segmentos:
        for w in palavras:
            meio = (w["i"] + w["f"]) / 2
            if s["i"] <= meio < s["f"]:
                out.append({**w, "i": round(max(0, w["i"] - s["i"]) + base, 3),
                            "f": round(min(s["f"], w["f"]) - s["i"] + base, 3), "orig_i": w["i"]})
        base += s["f"] - s["i"]
    return out, base


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--transcricao")
    ap.add_argument("--plano")
    ap.add_argument("--auto", action="store_true")
    ap.add_argument("--zoom-alternado", type=float, default=1.12)
    ap.add_argument("--manter-vicios", action="store_true")
    ap.add_argument("--gap", type=float, default=0.28, help="pausa máxima mantida entre palavras (s)")
    ap.add_argument("--saida", required=True)
    a = ap.parse_args()

    info = sondar(a.video)
    tr = ler_json(a.transcricao) if a.transcricao else {"palavras": []}
    if a.plano:
        plano = ler_json(a.plano)
    elif a.auto:
        plano = plano_automatico(tr["palavras"], info["duracao"], gap_max=a.gap,
                                 remover_vicios=not a.manter_vicios, zoom_alternado=a.zoom_alternado)
    else:
        plano = {"segmentos": [{"i": 0, "f": info["duracao"], "zoom": 1.0}]}
    segs = plano["segmentos"]
    saida = pathlib.Path(a.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    salvar_json(saida.parent / "plano-usado.json", plano)

    filtro = reenquadrar_9x16(info["largura"], info["altura"])
    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        with ThreadPoolExecutor(2) as ex:
            arquivos = list(ex.map(render_segmento,
                                   [(n, s, a.video, filtro, td, info["tem_audio"]) for n, s in enumerate(segs)]))
        lista = td / "lista.txt"
        lista.write_text("".join(f"file '{p}'\n" for p in arquivos))
        # junta sem recomprimir o vídeo (os trechos já saem em qualidade quase sem perda)
        saida_mov = saida.with_suffix(".mov") if saida.suffix != ".mov" else saida
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lista),
               "-c", "copy", str(saida_mov)]
        rodar(cmd)
        if saida_mov != saida:
            # cópia leve em .mp4 (só para visualizar); o finalizar.py usa o .mov
            rodar(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(saida_mov), "-c:v", "copy",
                   "-c:a", "aac", "-b:a", "320k", str(saida)])

    novas, total = remapear(tr.get("palavras", []), segs)
    salvar_json(saida.parent / "transcricao-cortada.json", {"palavras": novas})
    print(f"Cortado: {info['duracao']:.1f}s -> {total:.1f}s em {len(segs)} trechos ({saida})")


if __name__ == "__main__":
    main()
