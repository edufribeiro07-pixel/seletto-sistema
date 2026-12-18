#!/usr/bin/env python3
"""Etapa 1: raio-x do vídeo cru.

Gera na pasta de saída:
  audio16k.wav           áudio mono 16 kHz (para transcrição)
  transcricao.json       palavras com início/fim (faster-whisper)
  transcricao.srt        legenda bruta por frase
  folha-de-contato.jpg   um quadro a cada N segundos, em grade, com tempo
  relatorio.md           números que o Crítico usa: loudness, silêncios,
                         ritmo de fala, vícios de linguagem, specs técnicas

Uso:
  python3 analisar.py BRUTO.mp4 --saida trabalho/ [--modelo medium|small|large-v3] [--sem-transcricao]
"""
import argparse
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from comum import checar_dependencias, rodar, salvar_json, sondar  # noqa: E402

VICIOS = ["né", "tipo", "então", "aí", "é...", "ahn", "hum", "éé", "assim", "basicamente", "na verdade",
          "enfim", "beleza", "tá", "entendeu"]


def loudness(video):
    out = rodar(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-af", "ebur128=peak=true", "-f", "null", "-"])
    bloco = out[out.rfind("Summary:"):]
    pega = lambda rx: (float(m.group(1)) if (m := re.search(rx, bloco)) else None)  # noqa: E731
    return {"lufs_integrado": pega(r"I:\s+(-?[\d.]+) LUFS"), "lra": pega(r"LRA:\s+(-?[\d.]+) LU"),
            "pico_real_dbtp": pega(r"Peak:\s+(-?[\d.]+) dBFS")}


def silencios(video, limiar_db=-35, minimo=0.35):
    out = rodar(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-af",
                 f"silencedetect=noise={limiar_db}dB:d={minimo}", "-f", "null", "-"])
    ini = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", out)]
    fim = [float(x) for x in re.findall(r"silence_end: (-?[\d.]+)", out)]
    return [[max(0.0, a), b] for a, b in zip(ini, fim)]


def folha_de_contato(video, destino, duracao, colunas=5):
    passo = max(1.0, duracao / 20)
    rodar(["ffmpeg", "-y", "-hide_banner", "-i", str(video), "-vf",
           f"fps=1/{passo},scale=216:-2,drawtext=fontfile=/usr/share/fonts/opentype/inter/Inter-Bold.otf:"
           f"text='%{{pts\\:hms}}':x=6:y=6:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.6,"
           f"tile={colunas}x4:padding=4:color=black", "-frames:v", "1", "-q:v", "3", str(destino)])
    return passo


def transcrever(wav, modelo):
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        raise SystemExit("Instale: pip install faster-whisper")
    import wave

    import numpy as np
    with wave.open(str(wav)) as w:  # lê o WAV direto (evita depender da versão do PyAV)
        audio = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
    m = WhisperModel(modelo, device="cpu", compute_type="int8")
    segs, info = m.transcribe(audio, language="pt", word_timestamps=True, vad_filter=True,
                              vad_parameters={"min_silence_duration_ms": 300},
                              initial_prompt="Seletto Seguros, plano de saúde, coparticipação, carência, MEI, CNPJ, "
                                             "Amil, Bradesco Saúde, SulAmérica, Hapvida, rede credenciada, enfermaria, apartamento.")
    frases, palavras = [], []
    for s in segs:
        ws = [{"p": w.word.strip(), "i": round(w.start, 3), "f": round(w.end, 3), "conf": round(w.probability, 3)}
              for w in (s.words or []) if w.word.strip()]
        palavras.extend(ws)
        frases.append({"texto": s.text.strip(), "i": round(s.start, 3), "f": round(s.end, 3)})
    return {"modelo": modelo, "idioma": info.language, "frases": frases, "palavras": palavras}


def srt(frases):
    def t(x):
        h, r = divmod(x, 3600)
        mi, s = divmod(r, 60)
        return f"{int(h):02d}:{int(mi):02d}:{int(s):02d},{int((s % 1) * 1000):03d}"
    return "\n".join(f"{n}\n{t(f['i'])} --> {t(f['f'])}\n{f['texto']}\n" for n, f in enumerate(frases, 1))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--saida", required=True)
    ap.add_argument("--modelo", default="medium")
    ap.add_argument("--sem-transcricao", action="store_true")
    a = ap.parse_args()
    checar_dependencias()
    out = pathlib.Path(a.saida)
    out.mkdir(parents=True, exist_ok=True)
    info = sondar(a.video)
    dur = info["duracao"]

    rel = ["# Relatório do vídeo cru", "", f"Arquivo: `{a.video}`", "",
           "## Técnico",
           f"- Duração: {dur:.1f}s",
           f"- Resolução: {info.get('largura')}x{info.get('altura')} (rotação {info.get('rotacao')}°), "
           f"{info.get('fps')} fps, {info.get('codec_video')}",
           f"- Áudio: {'sim' if info['tem_audio'] else 'NÃO TEM ÁUDIO'} "
           f"{info.get('codec_audio', '')} {info.get('taxa_audio', '')} Hz {info.get('canais', '')} canal(is)"]
    proporcao = info.get("altura", 1) / max(1, info.get("largura", 1))
    rel.append(f"- Proporção: {proporcao:.3f} ({'vertical 9:16' if abs(proporcao - 16/9) < 0.05 else 'NÃO é 9:16, vai precisar reenquadrar'})")

    sil = []
    if info["tem_audio"]:
        L = loudness(a.video)
        sil = silencios(a.video)
        tot_sil = sum(b - x for x, b in sil)
        rel += ["", "## Áudio",
                f"- Loudness integrado: {L['lufs_integrado']} LUFS (alvo final: -14)",
                f"- Faixa dinâmica (LRA): {L['lra']} LU", f"- Pico real: {L['pico_real_dbtp']} dBTP (alvo final: ≤ -1)",
                f"- Silêncios ≥0,35s: {len(sil)} trechos, {tot_sil:.1f}s no total ({100*tot_sil/max(dur,0.1):.0f}% do vídeo)"]
        rodar(["ffmpeg", "-y", "-hide_banner", "-i", str(a.video), "-vn", "-ac", "1", "-ar", "16000", str(out / "audio16k.wav")])

    passo = folha_de_contato(a.video, out / "folha-de-contato.jpg", dur)
    rel += ["", f"Folha de contato: `folha-de-contato.jpg` (1 quadro a cada {passo:.1f}s)"]

    if info["tem_audio"] and not a.sem_transcricao:
        tr = transcrever(out / "audio16k.wav", a.modelo)
        tr["silencios"] = sil
        salvar_json(out / "transcricao.json", tr)
        (out / "transcricao.srt").write_text(srt(tr["frases"]), encoding="utf-8")
        ws = tr["palavras"]
        fala = sum(w["f"] - w["i"] for w in ws)
        texto = " ".join(w["p"] for w in ws).lower()
        vicios = {v: len(re.findall(rf"(?<!\w){re.escape(v)}(?!\w)", texto)) for v in VICIOS}
        vicios = {k: n for k, n in vicios.items() if n}
        duvidosas = [w for w in ws if w["conf"] < 0.6]
        ppm = 60 * len(ws) / max(1, (ws[-1]["f"] - ws[0]["i"])) if ws else 0
        rel += ["", "## Fala",
                f"- Palavras: {len(ws)} | ritmo: {ppm:.0f} palavras/min (bom para Reels: 150 a 190)",
                f"- Primeira palavra em {ws[0]['i']:.2f}s" if ws else "- Nenhuma fala detectada",
                f"- Tempo falando: {fala:.1f}s de {dur:.1f}s",
                f"- Vícios de linguagem: {vicios or 'nenhum detectado'}",
                f"- Palavras com baixa confiança (revisar na legenda): "
                f"{', '.join(f'{w['p']}@{w['i']:.1f}s' for w in duvidosas[:30]) or 'nenhuma'}",
                "", "## Transcrição", ""]
        rel += [f"[{f['i']:6.2f}–{f['f']:6.2f}] {f['texto']}" for f in tr["frases"]]

    (out / "relatorio.md").write_text("\n".join(rel) + "\n", encoding="utf-8")
    print("\n".join(rel))


if __name__ == "__main__":
    main()
