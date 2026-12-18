"""Funções compartilhadas pelas ferramentas de vídeo da Seletto."""
import json
import pathlib
import shutil
import subprocess
import sys

RAIZ = pathlib.Path(__file__).resolve().parent
FONTES = RAIZ / "fontes"
MARCA = RAIZ / "marca"

# Paleta oficial usada nas artes do Instagram (destaques/fonte/base.py)
CORES = {
    "navy": "#1b22a7",
    "navy2": "#2a33d6",
    "deep": "#10157a",
    "ink": "#0b0f3a",
    "cyan": "#4fe3f0",
    "cream": "#f4f0ea",
    "green": "#25d366",
    "red": "#ff5a5f",
    "branco": "#ffffff",
}

WHATSAPP = "(71) 99376-4292"
INSTAGRAM = "@selettoseg"

# Formato padrão de Reels
LARGURA, ALTURA, FPS = 1080, 1920, 30
# Zonas seguras de 9:16 (interface do Instagram cobre topo e rodapé/lateral direita)
SEGURO_TOPO = 250
SEGURO_BASE = 1920 - 420
SEGURO_DIREITA = 1080 - 140


def rodar(cmd, silencioso=True):
    """Executa um comando e devolve stdout+stderr. Para se falhar."""
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(" ".join(map(str, cmd)) + "\n" + r.stderr[-4000:])
        raise SystemExit(f"Falhou: {cmd[0]}")
    return r.stdout + r.stderr if not silencioso else r.stdout + r.stderr


def sondar(video):
    """Metadados do vídeo (resolução, fps, rotação, duração, áudio)."""
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(video)],
        capture_output=True, text=True, check=True,
    ).stdout
    d = json.loads(out)
    v = next((s for s in d["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in d["streams"] if s["codec_type"] == "audio"), None)
    info = {"duracao": float(d["format"].get("duration", 0)), "tem_audio": a is not None}
    if v:
        num, den = (v.get("avg_frame_rate") or "30/1").split("/")
        rot = 0
        for sd in v.get("side_data_list", []) or []:
            if "rotation" in sd:
                rot = int(sd["rotation"])
        rot = int(v.get("tags", {}).get("rotate", rot))
        w, h = int(v["width"]), int(v["height"])
        if abs(rot) in (90, 270):
            w, h = h, w
        info.update({
            "largura": w, "altura": h, "rotacao": rot,
            "fps": round(float(num) / float(den or 1), 3) if float(den or 1) else 30.0,
            "codec_video": v["codec_name"], "pix_fmt": v.get("pix_fmt"),
            "bitrate_video": int(v.get("bit_rate", 0) or 0),
        })
    if a:
        info.update({"codec_audio": a["codec_name"], "taxa_audio": int(a.get("sample_rate", 0)),
                     "canais": a.get("channels")})
    return info


def ler_json(p):
    return json.loads(pathlib.Path(p).read_text(encoding="utf-8"))


def salvar_json(p, dados):
    pathlib.Path(p).write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")


def checar_dependencias():
    for b in ("ffmpeg", "ffprobe"):
        if not shutil.which(b):
            raise SystemExit(f"{b} não encontrado. Instale com: apt-get install -y ffmpeg")


def hex_ass(cor, alpha=0):
    """#rrggbb -> &HAABBGGRR do formato ASS."""
    c = cor.lstrip("#")
    r, g, b = c[0:2], c[2:4], c[4:6]
    return f"&H{alpha:02X}{b}{g}{r}".upper()


def reenquadrar_9x16(largura, altura):
    """Filtro ffmpeg que leva qualquer vídeo a 1080x1920 sem distorcer.
    Vertical: escala e corta o excesso. Horizontal: fundo desfocado + vídeo no meio."""
    if altura / largura >= 16 / 9 - 0.01:
        return (f"scale={LARGURA}:-2:flags=lanczos,crop={LARGURA}:{ALTURA},setsar=1")
    if altura >= largura:  # 4:5, 3:4 etc: preenche cortando
        return (f"scale=-2:{ALTURA}:flags=lanczos,crop={LARGURA}:{ALTURA},setsar=1")
    return (
        f"split=2[bg][fg];[bg]scale=-2:{ALTURA},crop={LARGURA}:{ALTURA},boxblur=30:3,eq=brightness=-0.08[bgb];"
        f"[fg]scale={LARGURA}:-2:flags=lanczos[fgs];[bgb][fgs]overlay=(W-w)/2:(H-h)/2,setsar=1"
    )
