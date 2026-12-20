#!/usr/bin/env python3
"""Gera um projeto HyperFrames (HTML + GSAP) no estilo "Painel Seletto" a partir de um roteiro de cenas.

Estilo (estudado nas referências do Edu, em especial a r3 "e se eu fosse..."):
  - Cada ideia falada vira um INFOGRÁFICO animado sob medida no painel de cima (0–990 px);
    o Edu fica num cartão arredondado embaixo. Quando não há painel, a câmera volta para tela cheia.
  - Números contam, linhas se desenham, itens entram na hora exata em que a palavra é dita.
  - Dois temas de painel: "noite" (azul-noite + ciano) e "clinico" (branco clínico + azul), trocados por cena.
  - Cenas "cheia" podem ter título cromado sobre a cabeça; cenas "atras" põem uma palavra gigante
    ENTRE o Edu e a parede (precisa do recorte da pessoa: ver --recortar).
  - Legenda discreta: grupos de até 3 palavras que vão se acumulando; palavras-chave em destaque.
  - Cartela final animada (Diagnóstico Seletto + WhatsApp).
  - Gera também sfx.json (whoosh/pop/tick/impacto/ding sincronizados) para o montar.py.

Uso:
  python3 gerar.py cenas.json --saida projeto/ [--recortar]
  cd projeto && npx hyperframes render -o video.mp4
  python3 montar.py projeto/video.mp4 --audio camera.mov --sfx projeto/sfx.json --saida final.mp4

Formato de cenas.json: ver exemplo-cenas.json nesta pasta.
"""
import argparse
import html
import json
import pathlib
import re
import shutil
import subprocess

AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent

CIANO = "#4fe3f0"
NAVY = "#1b22a7"
AZUL = "#2f6bff"
VERDE = "#25d366"
FUNDO = "#05071a"
TINTA = "#0b0f3a"

# correção suave da câmera: tira o amarelado da luz de casa, contraste e nitidez leves
COR_CAM = ("colorbalance=rs=-.04:gs=-.01:bs=.05:rm=-.05:bm=.04,"
           "eq=contrast=1.06:saturation=1.05:gamma=.98,unsharp=5:5:.5:5:5:0")
PAINEL_ALT = 960                 # tela dividida meio a meio (regra do Edu, 20/12): painel 0-960, câmera 960-1920
CARTAO = dict(left=0, top=960, width=1080, height=960, radius=0)
Y_LEG_PAINEL = 1030              # legenda logo abaixo da junção, acima da cabeça (área segura do Reels vai até y=1248)
ZOOM_PAINEL = 1.3                # conteúdo do painel maior, ocupando a metade de cima
Y_LEG_CHEIA = 1195               # tela cheia: borda de baixo do Reels é y=1248 (65%); ajuste por "y_leg_cheia"


def e(s):
    return html.escape(str(s), quote=True)


def chave(p):
    return re.sub(r"[^\wáàâãéêíóôõúçü.]", "", p.lower()).strip(".")


def marcar(txt):
    """'*palavra*' ou '*palavra' vira destaque."""
    return re.sub(r"\*([^*]+)\*", r'<em>\1</em>', e(txt))


def palavras_html(txt, cls="tw"):
    out = []
    for p in txt.split():
        kw = p.startswith("*")
        p = p.strip("*")
        out.append(f'<span class="{cls}{" kw" if kw else ""}">{e(p)}</span>')
    return " ".join(out)


def brl(v):
    s = f"{float(v):,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return s[:-3] if s.endswith(",00") else s


# ---------------------------------------------------------------------------- painéis
def painel_html(c, pid):
    t = c["tipo"]
    k = f'<div class="kicker">{e(c.get("kicker", ""))}</div>' if c.get("kicker") else ""
    if t == "titulo":
        sub = f'<div class="sub">{marcar(c["sub"])}</div>' if c.get("sub") else ""
        return f'{k}<div class="mega">{palavras_html(c["texto"])}</div>{sub}'
    if t == "palavra":
        return f'{k}<div class="cromo" id="{pid}w">{e(c["texto"])}</div>' + (
            f'<div class="sub">{marcar(c["sub"])}</div>' if c.get("sub") else "")
    if t == "perfil":
        return f'''{k}<div class="perfil"><div class="tile"><img src="assets/simbolo.svg"/></div>
  <div><div class="nome" id="{pid}n">{e(c["nome"])}</div><div class="papel">{marcar(c.get("papel", ""))}</div></div></div>
  <div class="linha" id="{pid}l">{marcar(c.get("linha", ""))}</div>'''
    if t == "chat":
        b = "".join(
            f'<div class="bolha {"eu" if x.get("de") == "eu" else "ela"}{" erro" if x.get("erro") else ""}{" ok" if x.get("ok") else ""}" id="{pid}b{i}">'
            f'{e(x["texto"])}{"<span class=sel>✕</span>" if x.get("erro") else ""}{"<span class=sel>✓</span>" if x.get("ok") else ""}</div>'
            for i, x in enumerate(c["bolhas"]))
        cab = f'<div class="chatcab"><div class="av">{e(c.get("sigla", "IA"))}</div><div><b>{e(c.get("nome", "Atendimento"))}</b><span>{e(c.get("status", "online"))}</span></div></div>'
        return f'{k}<div class="chat">{cab}<div class="bolhas">{b}</div></div>'
    if t == "fluxo":
        nos = []
        for i, n in enumerate(c["nos"]):
            ic = '<img src="assets/simbolo.svg"/>' if n.get("logo") else e(n.get("sigla", str(i + 1)))
            nos.append(f'<div class="no" id="{pid}n{i}"><div class="bola{" marca" if n.get("logo") else ""}">{ic}</div><div class="rot">{marcar(n["rot"])}</div></div>')
            if i < len(c["nos"]) - 1:
                nos.append(f'<svg class="seta" viewBox="0 0 120 20"><path id="{pid}s{i}" d="M4 10 H108 M100 3 L110 10 L100 17"/></svg>')
        rod = f'<div class="linha" id="{pid}r">{marcar(c["rodape"])}</div>' if c.get("rodape") else ""
        return f'{k}<div class="fluxo n{len(c["nos"])}">{"".join(nos)}</div>{rod}'
    if t == "lista":
        it = "".join(f'<div class="item" id="{pid}i{i}"><span class="ck">✓</span><span>{marcar(x["texto"])}</span></div>'
                     for i, x in enumerate(c["itens"]))
        tit = f'<div class="titulo">{marcar(c["titulo"])}</div>' if c.get("titulo") else ""
        return f'{k}{tit}<div class="itens">{it}</div>'
    if t == "contador":
        barra = '<div class="barra"><i id="%sbar"></i></div>' % pid if c.get("barra", True) else ""
        return f'''{k}<div class="numero"><span class="pre">{e(c.get("prefixo", ""))}</span><span id="{pid}n">{e(c["de"])}</span><span class="suf">{e(c.get("sufixo", ""))}</span></div>
  <div class="rotulo">{marcar(c.get("rotulo", ""))}</div>{barra}'''
    if t == "linha_tempo":
        m = c["marcos"]
        pts = "".join(
            f'<div class="marco" id="{pid}m{i}" style="left:{150 + i * (640 / max(1, len(m) - 1)):.0f}px">'
            f'<div class="val">{marcar(x["val"])}</div><div class="pt"></div><div class="rot">{marcar(x["rot"])}</div></div>'
            for i, x in enumerate(m))
        tit = f'<div class="titulo">{marcar(c["titulo"])}</div>' if c.get("titulo") else ""
        return f'''{k}{tit}<div class="tempo"><svg viewBox="0 0 940 40"><line class="eixo" x1="150" y1="20" x2="790" y2="20"/>
  <line class="prog" id="{pid}p" x1="150" y1="20" x2="790" y2="20"/></svg>{pts}</div>'''
    if t == "comparacao":
        def col(lado, d):
            its = "".join(f'<div class="ci" id="{pid}{lado}{i}">{marcar(x["texto"])}</div>' for i, x in enumerate(d.get("itens", [])))
            return (f'<div class="col{" vence" if c.get("vencedor") == lado else ""}" id="{pid}{lado}">'
                    f'<div class="ct">{marcar(d["titulo"])}</div>{its}</div>')
        return f'{k}<div class="comp">{col("a", c["a"])}<div class="vs">vs</div>{col("b", c["b"])}</div>'
    if t == "conta":
        linhas = "".join(f'<div class="cl" id="{pid}c{i}"><span>{marcar(x["rot"])}</span><b>R$ {brl(x["val"])}</b></div>'
                         for i, x in enumerate(c["itens"]))
        tot = c.get("total", {})
        return f'''{k}<div class="conta">{linhas}<div class="ctot" id="{pid}t"><span>{e(tot.get("rot", "Total"))}</span>
  <b>R$ <span id="{pid}tn">0</span></b></div></div>'''
    if t == "imagem":
        leg = f'<div class="fotoleg">{marcar(c["legenda"])}</div>' if c.get("legenda") else ""
        if str(c["arquivo"]).endswith((".mp4", ".mov", ".webm")):
            return (f'{k}<div class="foto"><video id="{pid}img" class="clip" data-start="{c["_i"]:.3f}" data-duration="{c["_f"] - c["_i"] + .3:.3f}" '
                    f'data-media-start="{c.get("inicio", 0)}" src="{e(c["arquivo"])}" muted playsinline></video>{leg}</div>')
        return f'{k}<div class="foto"><img id="{pid}img" src="{e(c["arquivo"])}"/>{leg}</div>'
    raise SystemExit(f"painel desconhecido: {t}")


def painel_js(c, pid, i0, sfx):
    """Animações internas (tempos absolutos)."""
    t = c["tipo"]
    js = []
    if t == "titulo":
        js.append(f'tl.fromTo("#{pid} .tw", {{opacity:0, y:50, rotateX:-70, filter:"blur(10px)"}}, {{opacity:1, y:0, rotateX:0, filter:"blur(0px)", duration:.5, stagger:{c.get("ritmo", .09)}, ease:"expo.out"}}, {i0 + .05:.3f});')
        js.append(f'tl.fromTo("#{pid} .sub", {{opacity:0, y:20}}, {{opacity:1, y:0, duration:.45, ease:"power3.out"}}, {c.get("t_sub", i0 + .7):.3f});')
    elif t == "palavra":
        js.append(f'tl.fromTo("#{pid}w", {{opacity:0, scale:1.6, filter:"blur(24px)"}}, {{opacity:1, scale:1, filter:"blur(0px)", duration:.7, ease:"expo.out"}}, {i0:.3f});')
        js.append(f'tl.fromTo("#{pid}w", {{backgroundPosition:"0% 0%"}}, {{backgroundPosition:"100% 0%", duration:2.2, ease:"power1.inOut"}}, {i0 + .2:.3f});')
        sfx.append({"t": i0, "tipo": "impacto", "db": -12})
    elif t == "perfil":
        js.append(f'tl.fromTo("#{pid} .tile", {{scale:.4, opacity:0, rotate:-12}}, {{scale:1, opacity:1, rotate:0, duration:.6, ease:"back.out(1.8)"}}, {i0 + .05:.3f});')
        js.append(f'tl.fromTo("#{pid}n", {{clipPath:"inset(0 100% 0 0)"}}, {{clipPath:"inset(0 0% 0 0)", duration:.6, ease:"power3.out"}}, {c.get("t_nome", i0 + .2):.3f});')
        js.append(f'tl.fromTo("#{pid} .papel", {{opacity:0, x:-20}}, {{opacity:1, x:0, duration:.4, ease:"power3.out"}}, {c.get("t_papel", i0 + .6):.3f});')
        js.append(f'tl.fromTo("#{pid}l", {{opacity:0, y:20}}, {{opacity:1, y:0, duration:.45, ease:"power3.out"}}, {c.get("t_linha", i0 + 1.2):.3f});')
    elif t == "chat":
        for i, b in enumerate(c["bolhas"]):
            js.append(f'tl.fromTo("#{pid}b{i}", {{opacity:0, y:30, scale:.9}}, {{opacity:1, y:0, scale:1, duration:.4, ease:"back.out(1.7)"}}, {b["t"]:.3f});')
            sfx.append({"t": b["t"], "tipo": "pop", "db": -17})
            if b.get("erro") or b.get("ok"):
                js.append(f'tl.fromTo("#{pid}b{i} .sel", {{scale:0}}, {{scale:1, duration:.35, ease:"back.out(2.4)"}}, {b["t"] + .35:.3f});')
    elif t == "fluxo":
        for i, n in enumerate(c["nos"]):
            tn = n.get("t", i0 + .2 + i * .6)
            if i > 0:
                js.append(f'tl.fromTo("#{pid}s{i - 1}", {{strokeDashoffset:160}}, {{strokeDashoffset:0, duration:.45, ease:"power2.inOut"}}, {tn - .4:.3f});')
            js.append(f'tl.fromTo("#{pid}n{i}", {{opacity:0, y:30, scale:.7}}, {{opacity:1, y:0, scale:1, duration:.5, ease:"back.out(1.8)"}}, {tn:.3f});')
            sfx.append({"t": tn, "tipo": "pop", "db": -17})
        if c.get("rodape"):
            js.append(f'tl.fromTo("#{pid}r", {{opacity:0, y:20}}, {{opacity:1, y:0, duration:.45, ease:"power3.out"}}, {c.get("t_rodape", i0 + 2):.3f});')
        ult = len(c["nos"]) - 1
        js.append(f'tl.to("#{pid}n{ult} .bola", {{boxShadow:"0 0 0 10px rgba(79,227,240,.18), 0 0 60px rgba(79,227,240,.55)", duration:.5, yoyo:true, repeat:1}}, {c["nos"][-1].get("t", i0 + 1.4) + .4:.3f});')
    elif t == "lista":
        js.append(f'tl.fromTo("#{pid} .titulo", {{opacity:0, y:20}}, {{opacity:1, y:0, duration:.45, ease:"power3.out"}}, {i0 + .05:.3f});')
        for i, x in enumerate(c["itens"]):
            js.append(f'tl.fromTo("#{pid}i{i}", {{opacity:.15, x:-24}}, {{opacity:1, x:0, duration:.4, ease:"power3.out"}}, {x["t"]:.3f});')
            js.append(f'tl.fromTo("#{pid}i{i} .ck", {{scale:0, rotate:-30}}, {{scale:1, rotate:0, duration:.4, ease:"back.out(2.2)"}}, {x["t"] + .05:.3f});')
            sfx.append({"t": x["t"], "tipo": "tick", "db": -14})
    elif t == "contador":
        tc, dur = c.get("t", i0 + .3), c.get("dur", 1.4)
        js.append(f'(function(){{const o={{v:{c["de"]}}}; const el=document.getElementById("{pid}n");'
                  f'tl.to(o, {{v:{c["ate"]}, duration:{dur}, ease:"power2.out", onUpdate:()=>{{el.textContent=Math.round(o.v).toLocaleString("pt-BR");}}}}, {tc:.3f});}})();')
        js.append(f'tl.fromTo("#{pid} .numero", {{scale:.85, opacity:0}}, {{scale:1, opacity:1, duration:.5, ease:"expo.out"}}, {tc - .2:.3f});')
        if c.get("barra", True):
            js.append(f'tl.fromTo("#{pid}bar", {{scaleX:0}}, {{scaleX:{c.get("barra_fim", 1)}, duration:{dur}, ease:"power2.out"}}, {tc:.3f});')
        js.append(f'tl.fromTo("#{pid} .rotulo", {{opacity:0, y:16}}, {{opacity:1, y:0, duration:.4}}, {tc + .3:.3f});')
        sfx.append({"t": tc, "tipo": "riser", "db": -20})
        sfx.append({"t": tc + dur, "tipo": "impacto", "db": -12})
    elif t == "linha_tempo":
        m = c["marcos"]
        js.append(f'tl.fromTo("#{pid} .titulo", {{opacity:0, y:20}}, {{opacity:1, y:0, duration:.45, ease:"power3.out"}}, {i0 + .05:.3f});')
        for i, x in enumerate(m):
            tm = x["t"]
            frac = i / max(1, len(m) - 1)
            js.append(f'tl.to("#{pid}p", {{attr:{{x2:{150 + 640 * frac:.0f}}}, duration:.45, ease:"power2.inOut"}}, {tm - .3:.3f});')
            js.append(f'tl.fromTo("#{pid}m{i} .pt", {{scale:0}}, {{scale:1, duration:.4, ease:"back.out(2.5)"}}, {tm:.3f});')
            js.append(f'tl.fromTo("#{pid}m{i} .val, #{pid}m{i} .rot", {{opacity:0, y:14}}, {{opacity:1, y:0, duration:.4, stagger:.08, ease:"power3.out"}}, {tm + .05:.3f});')
            sfx.append({"t": tm, "tipo": "tick", "db": -14})
        js.append(f'tl.set("#{pid}p", {{attr:{{x2:150}}}}, {i0:.3f});')
    elif t == "comparacao":
        for lado in ("a", "b"):
            d = c[lado]
            ta = d.get("t", i0 + (.1 if lado == "a" else .8))
            js.append(f'tl.fromTo("#{pid}{lado}", {{opacity:0, y:40}}, {{opacity:1, y:0, duration:.5, ease:"expo.out"}}, {ta:.3f});')
            sfx.append({"t": ta, "tipo": "pop", "db": -17})
            for i, x in enumerate(d.get("itens", [])):
                js.append(f'tl.fromTo("#{pid}{lado}{i}", {{opacity:0, x:-14}}, {{opacity:1, x:0, duration:.35}}, {x.get("t", ta + .3 + i * .3):.3f});')
        if c.get("vencedor"):
            tv = c.get("t_vencedor", i0 + 2)
            js.append(f'tl.fromTo("#{pid}{c["vencedor"]}", {{"--brilho":0}}, {{"--brilho":1, scale:1.03, duration:.5, ease:"power2.out"}}, {tv:.3f});')
            js.append(f'tl.to("#{pid}{"a" if c["vencedor"] == "b" else "b"}", {{opacity:.45, scale:.97, duration:.5}}, {tv:.3f});')
            sfx.append({"t": tv, "tipo": "ding", "db": -14})
    elif t == "conta":
        soma = 0
        for i, x in enumerate(c["itens"]):
            js.append(f'tl.fromTo("#{pid}c{i}", {{opacity:0, y:20}}, {{opacity:1, y:0, duration:.4, ease:"power3.out"}}, {x["t"]:.3f});')
            sfx.append({"t": x["t"], "tipo": "tick", "db": -14})
            soma += float(x["val"])
        tot = c.get("total", {})
        tt = tot.get("t", c["itens"][-1]["t"] + .8)
        js.append(f'tl.fromTo("#{pid}t", {{opacity:0, y:20}}, {{opacity:1, y:0, duration:.45, ease:"power3.out"}}, {tt:.3f});')
        js.append(f'(function(){{const o={{v:0}}; const el=document.getElementById("{pid}tn");'
                  f'tl.to(o, {{v:{soma}, duration:1, ease:"power2.out", onUpdate:()=>{{el.textContent=Math.round(o.v).toLocaleString("pt-BR");}}}}, {tt:.3f});}})();')
        sfx.append({"t": tt + 1, "tipo": "impacto", "db": -12})
    elif t == "imagem":
        js.append(f'tl.fromTo("#{pid}img", {{scale:1.18, xPercent:-3}}, {{scale:1.02, xPercent:3, duration:{c.get("dur", 5)}, ease:"none"}}, {i0 - .3:.3f});')
        js.append(f'tl.fromTo("#{pid} .fotoleg", {{opacity:0, y:20}}, {{opacity:1, y:0, duration:.45}}, {i0 + .4:.3f});')
    return js


# ---------------------------------------------------------------------------- legenda
def grupos_legenda(palavras, maximo=3, gap=.35, dur_max=1.3):
    grupos, atual = [], []
    for k, w in enumerate(palavras):
        if atual:
            ant = palavras[atual[-1]]
            quebra = (len(atual) >= maximo or float(w["i"]) - float(ant["f"]) > gap
                      or float(w["f"]) - float(palavras[atual[0]]["i"]) > dur_max
                      or re.search(r"[.,!?;:]$", ant["p"]))
            if quebra:
                grupos.append(atual)
                atual = []
        atual.append(k)
    if atual:
        grupos.append(atual)
    return grupos


# ---------------------------------------------------------------------------- projeto
def recortar(cfg, base, saida, gerar_novo=True):
    """Gera o recorte (pessoa sem fundo) para cada cena 'atras' que ainda não tem arquivo.
    Se o recorte já existe em assets/ (de uma geração anterior), reaproveita."""
    cam = base / cfg["camera"]
    for k, c in enumerate([c for c in cfg["cenas"] if c["tipo"] == "atras"]):
        if c.get("recorte"):
            continue
        seg = saida / "assets" / f"seg-atras{k}.mp4"
        out = saida / "assets" / f"recorte-atras{k}.webm"
        i0, f0 = float(c["i"]) - .1, float(c["f"]) + .1
        # o recorte só vale para a mesma câmera e o mesmo trecho; senão fica fora de sincronia
        carimbo = saida / "assets" / f"recorte-atras{k}.txt"
        chave_rec = f"{cam.stat().st_mtime_ns}:{i0:.3f}:{f0:.3f}"
        if out.exists() and gerar_novo and (not carimbo.exists() or carimbo.read_text() != chave_rec):
            out.unlink()
        if out.exists() or not gerar_novo:
            if out.exists():
                c["recorte"] = str(out.relative_to(saida))
                c["_recorte_i"] = max(0, i0)
            continue
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{max(0, i0):.3f}", "-i", str(cam), "-t", f"{f0 - i0:.3f}",
                        "-an", "-r", "30", "-c:v", "libx264", "-crf", "12", str(seg)], check=True)
        subprocess.run(["npx", "hyperframes", "remove-background", str(seg), "-o", str(out), "--quality", "best"],
                       check=True, cwd=cfg.get("_npm_dir", "/tmp/hf"))
        seg.unlink()
        carimbo.write_text(chave_rec)
        c["recorte"] = str(out.relative_to(saida))
        c["_recorte_i"] = max(0, i0)


def gerar(cfg, saida, base, fazer_recortes=False):
    saida.mkdir(parents=True, exist_ok=True)
    (saida / "assets").mkdir(exist_ok=True)
    shutil.copy(RAIZ / "marca" / "sym.svg", saida / "assets" / "simbolo.svg")
    shutil.copy(AQUI / "gsap.min.js", saida / "assets" / "gsap.min.js")
    cam_src = base / cfg["camera"]
    cam_nome = "camera" + cam_src.suffix
    if not (saida / "assets" / cam_nome).exists():
        # reencoda com GOP curto: o render busca quadro a quadro
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(cam_src), "-an", "-vf", cfg.get("cam_filtro", COR_CAM), "-c:v", "libx264", "-crf", "12",
                        "-g", "15", "-pix_fmt", "yuv420p", str(saida / "assets" / "camera.mp4")], check=True)
    cam_nome = "camera.mp4"
    for c in cfg["cenas"]:
        p = c.get("painel")
        if p and p["tipo"] == "imagem":
            src = base / p["arquivo"]
            shutil.copy(src, saida / "assets" / src.name)
            p["arquivo"] = f"assets/{src.name}"
        if c["tipo"] == "atras" and c.get("recorte") and not c["recorte"].startswith("assets/"):
            src = base / c["recorte"]
            shutil.copy(src, saida / "assets" / src.name)
            c["recorte"] = f"assets/{src.name}"
    recortar(cfg, base, saida, fazer_recortes)

    D = float(cfg["duracao"])
    CART = float(cfg.get("cartela_dur", 3.2))
    FIM = D + CART
    palavras = json.loads((base / cfg["palavras"]).read_text(encoding="utf-8"))["palavras"]
    destaques = {chave(x) for x in cfg.get("destaques", [])}
    cenas = sorted(cfg["cenas"], key=lambda c: float(c["i"]))
    sfx = []
    js = ["gsap.config({nullTargetWarn:false});", "const tl = gsap.timeline({paused:true});", "tl.set('#cambreath', {scale:1}, 0);"]

    # ---- câmera: tela cheia x cartão
    s = float(cfg.get("cam_escala", .95))
    topo = float(cfg.get("cam_topo_fonte", 560))
    # só clip-path + transform (nada de left/top/width/height: isso trava no render quadro a quadro)
    L, T, W, H, R = CARTAO["left"], CARTAO["top"], CARTAO["width"], CARTAO["height"], CARTAO["radius"]
    CHEIA = '{clipPath:"inset(0px 0px 0px 0px round 0px)"}'
    CART_ = '{clipPath:"inset(%dpx %dpx %dpx %dpx round %dpx)"}' % (T, L, 1920 - T - H, 1080 - L - W, R)
    IN_CHEIA = "{x:0, y:0, scale:1}"

    def in_cheia(c):
        """Enquadramento da tela cheia: "zoom": {"escala": 1.3, "cx": 540, "cy": 950} leva o ponto (cx,cy) da fonte
        para (540, 820) da tela, sem deixar borda. Sem zoom = quadro inteiro."""
        z = c.get("zoom", cfg.get("cam_cheia"))
        if not z:
            return IN_CHEIA
        e_ = float(z.get("escala", 1.0))
        x = min(0, max(1080 - 1080 * e_, 540 - z.get("cx", 540) * e_))
        y = min(0, max(1920 - 1920 * e_, z.get("alvo_y", 820) - z.get("cy", 960) * e_))
        return "{x:%.1f, y:%.1f, scale:%.3f}" % (x, y, e_)
    IN_CART = "{x:%.1f, y:%.1f, scale:%.3f}" % ((1080 - 1080 * s) / 2, T - topo * s, s)
    def modo(c):
        return "painel" if c.get("painel") else c["tipo"]

    js.append(f'tl.set("#camcard", {CHEIA}, 0); tl.set("#caminner", {in_cheia(cenas[0]) if modo(cenas[0]) != "painel" else IN_CHEIA}, 0); tl.set("#camsombra", {{opacity:0}}, 0);')
    paineis, temas_bg = [], set()
    ant = None
    for k, c in enumerate(cenas):
        i0, f0 = float(c["i"]), float(c["f"])
        m = modo(c)
        if m == "painel":
            if ant != "painel":
                js.append(f'tl.to("#camcard", {{...{CART_}, duration:.7, ease:"power2.inOut"}}, {i0 - .4:.3f});')
                js.append(f'tl.to("#caminner", {{...{IN_CART}, duration:.7, ease:"power2.inOut"}}, {i0 - .4:.3f});')
                js.append(f'tl.to("#camsombra", {{opacity:1, duration:.4}}, {i0 - .1:.3f});')
                js.append(f'tl.to("#painelwrap", {{opacity:1, duration:.35}}, {i0 - .3:.3f});')
                sfx.append({"t": i0 - .3, "tipo": "whoosh", "db": -13})
            tema = c.get("tema", cfg.get("tema", "noite"))
            temas_bg.add(tema)
            js.append(f'tl.to(".bg", {{opacity:0, duration:.5}}, {i0 - .3:.3f}); tl.to("#bg-{tema}", {{opacity:1, duration:.5}}, {i0 - .3:.3f});')
            pid = f"p{k}"
            c["painel"]["_i"], c["painel"]["_f"] = i0 - .3, f0
            paineis.append(f'<div class="painel tema-{tema} t-{c["painel"]["tipo"]}" id="{pid}"><div class="pin">{painel_html(c["painel"], pid)}</div></div>')
            js.append(f'tl.fromTo("#{pid}", {{opacity:0, y:50, filter:"blur(12px)"}}, {{opacity:1, y:0, filter:"blur(0px)", duration:.55, ease:"expo.out"}}, {i0 - .15:.3f});')
            js.append(f'tl.fromTo("#{pid} .kicker", {{opacity:0, x:-30}}, {{opacity:1, x:0, duration:.5, ease:"power3.out"}}, {i0 - .1:.3f});')
            js += painel_js(c["painel"], pid, i0, sfx)
            prox = cenas[k + 1] if k + 1 < len(cenas) else None
            if prox is not None and modo(prox) == "painel":
                js.append(f'tl.to("#{pid}", {{opacity:0, y:-40, filter:"blur(10px)", duration:.3, ease:"power2.in"}}, {float(prox["i"]) - .35:.3f});')
            else:
                js.append(f'tl.to("#{pid}", {{opacity:0, duration:.25}}, {f0 - .1:.3f});')
        else:
            if ant == "painel":
                js.append(f'tl.to("#camcard", {{...{CHEIA}, duration:.65, ease:"power2.inOut"}}, {i0 - .35:.3f});')
                js.append(f'tl.to("#caminner", {{...{in_cheia(c)}, duration:.65, ease:"power2.inOut"}}, {i0 - .35:.3f});')
                js.append(f'tl.to("#camsombra", {{opacity:0, duration:.2}}, {i0 - .25:.3f});')
                js.append(f'tl.to("#painelwrap", {{opacity:0, duration:.3}}, {i0 - .1:.3f});')
                sfx.append({"t": i0 - .25, "tipo": "whoosh", "db": -14})
            elif ant is not None:
                # duas cenas cheias seguidas: corte seco de enquadramento (punch-in), dá ritmo
                js.append(f'tl.set("#caminner", {in_cheia(c)}, {i0:.3f});')
                sfx.append({"t": i0, "tipo": "whoosh", "db": -18})
            # zoom lento de respiração na tela cheia (empurra 6%)
            js.append(f'tl.fromTo("#cambreath", {{scale:1}}, {{scale:1.06, duration:{(f0 - .32) - max(0, i0 - .25):.3f}, ease:"sine.inOut", immediateRender:false}}, {max(0, i0 - .25):.3f});')
            js.append(f'tl.to("#cambreath", {{scale:1, duration:.55, ease:"expo.inOut"}}, {f0 - .3:.3f});')
        ant = m
    js.append('tl.set("#painelwrap", {opacity:0}, 0);')

    # ---- títulos sobre a cabeça e palavra atrás
    extras = []
    for k, c in enumerate(cenas):
        i0, f0 = float(c["i"]), float(c["f"])
        if c.get("titulo") and modo(c) != "painel":
            kick = f'<div class="tk">{e(c["kicker_titulo"])}</div>' if c.get("kicker_titulo") else ""
            extras.append(f'<div class="titulo-cheia" id="tc{k}">{kick}<div class="tg">{palavras_html(c["titulo"])}</div></div>')
            js.append(f'tl.fromTo("#tc{k}", {{opacity:0}}, {{opacity:1, duration:.2}}, {i0:.3f});')
            js.append(f'tl.fromTo("#tc{k} .tk", {{opacity:0, y:-10}}, {{opacity:1, y:0, duration:.35}}, {i0:.3f});')
            js.append(f'tl.fromTo("#tc{k} .tw", {{opacity:0, y:60, scale:1.2, filter:"blur(16px)"}}, {{opacity:1, y:0, scale:1, filter:"blur(0px)", duration:.55, stagger:.1, ease:"expo.out"}}, {i0 + .1:.3f});')
            js.append(f'tl.to("#tc{k}", {{opacity:0, y:-30, filter:"blur(10px)", duration:.3, ease:"power2.in"}}, {f0 - .3:.3f});')
            sfx.append({"t": i0 + .1, "tipo": "whoosh", "db": -16})
        if c.get("notif"):
            n = c["notif"]
            tn = float(n.get("t", i0 + .2))
            extras.append(f'<div class="notif" id="nt{k}"><div class="nic"></div><div class="ntx"><div class="nap">{e(n.get("app", "Instagram"))}<span>agora</span></div>'
                          f'<div class="nde">{e(n.get("de", "Seguidor"))}</div><div class="nmsg">{e(n["texto"])}</div></div></div>')
            js.append(f'tl.fromTo("#nt{k}", {{opacity:0, y:-220, scale:.96}}, {{opacity:1, y:0, scale:1, duration:.55, ease:"back.out(1.4)"}}, {tn:.3f});')
            js.append(f'tl.to("#nt{k}", {{opacity:0, y:-160, duration:.35, ease:"power2.in"}}, {float(n.get("fim", f0)) - .35:.3f});')
            sfx.append({"t": tn + .05, "tipo": "ding", "db": -12})
        if c["tipo"] == "atras":
            tam = min(270, int(860 / (len(c["palavra"]) * .66)))
            extras.append(f'<div class="atras{" escuro" if c.get("cor") == "escuro" else ""}" id="at{k}"><span style="font-size:{tam}px">{e(c["palavra"])}</span></div>')
            js.append(f'tl.fromTo("#at{k}", {{opacity:0, scale:1.35, filter:"blur(18px)"}}, {{opacity:1, scale:1, filter:"blur(0px)", duration:.55, ease:"expo.out"}}, {i0 + .05:.3f});')
            js.append(f'tl.to("#at{k} span", {{backgroundPosition:"100% 0%", duration:{f0 - i0:.3f}, ease:"none"}}, {i0:.3f});')
            # some ANTES da câmera começar a se mover (senão o recorte fica "fantasma" sobre a transição)
            js.append(f'tl.to("#at{k}", {{opacity:0, duration:.15}}, {f0 - .5:.3f});')
            sfx.append({"t": i0 + .05, "tipo": "impacto", "db": -11})
            if c.get("recorte"):
                ri = float(c.get("_recorte_i", c.get("recorte_i", i0)))
                dur_r = f0 - ri + .1
                extras.append(f'<div class="recwrap" id="rw{k}"><div data-layout-allow-overflow class="recz" id="rz{k}"><div class="recin"><video id="rc{k}" class="clip recorte" data-start="{ri:.3f}" data-duration="{dur_r:.3f}" '
                              f'src="{e(c["recorte"])}" muted playsinline></video></div></div></div>')
                js.append(f'tl.set("#rz{k}", {in_cheia(c)}, 0);')
                js.append(f'tl.to("#rw{k}", {{opacity:0, duration:.12}}, {f0 - .5:.3f}); tl.set("#rw{k}", {{opacity:1}}, {ri - .05:.3f});')
                js.append(f'tl.fromTo("#rw{k} .recin", {{scale:1}}, {{scale:1.06, duration:{(f0 - .32) - max(0, i0 - .25):.3f}, ease:"sine.inOut", immediateRender:false}}, {max(0, i0 - .25):.3f});')
                js.append(f'tl.to("#rw{k} .recin", {{scale:1, duration:.55, ease:"expo.inOut"}}, {f0 - .3:.3f});')

    # ---- legendas: grupos de até 3 palavras, acumulando
    def y_leg(t):
        for c in cenas:
            if float(c["i"]) - .05 <= t < float(c["f"]):
                return Y_LEG_PAINEL if modo(c) == "painel" else cfg.get("y_leg_cheia", Y_LEG_CHEIA)
        return cfg.get("y_leg_cheia", Y_LEG_CHEIA)
    leg = []
    for g, idx in enumerate(grupos_legenda(palavras)):
        a = float(palavras[idx[0]]["i"])
        prox_g = None
        nxt = idx[-1] + 1
        if nxt < len(palavras):
            prox_g = float(palavras[nxt]["i"])
        fim = min(prox_g if prox_g else float(palavras[idx[-1]]["f"]) + .4, float(palavras[idx[-1]]["f"]) + .6)
        fim = min(fim, D - .15)
        spans = " ".join(
            f'<span class="lw{" kw" if chave(palavras[i]["p"]) in destaques else ""}" id="w{i}">{e(re.sub(r"[,;:]$", "", palavras[i]["p"]))}</span>'
            for i in idx)
        leg.append(f'<div class="lg" id="g{g}" style="top:{y_leg(a) - 45}px">{spans}</div>')
        js.append(f'tl.fromTo("#g{g}", {{opacity:0}}, {{opacity:1, duration:.01}}, {max(0, a - .03):.3f});')
        for i in idx:
            wi = float(palavras[i]["i"])
            js.append(f'tl.fromTo("#w{i}", {{opacity:.0, y:18, scale:.92}}, {{opacity:1, y:0, scale:1, duration:.16, ease:"back.out(2)"}}, {max(0, wi - .03):.3f});')
        js.append(f'tl.to("#g{g}", {{opacity:0, duration:.08}}, {fim - .08:.3f});')

    # ---- cartela
    js.append(f'tl.to("#camcard", {{scale:.92, opacity:0, filter:"blur(12px)", duration:.45, ease:"power2.in"}}, {D - .25:.3f});')
    js.append(f'tl.fromTo("#cartela", {{opacity:0}}, {{opacity:1, duration:.4, ease:"power2.out"}}, {D - .2:.3f});')
    js.append(f'tl.fromTo("#cartela .tile", {{scale:.5, opacity:0, rotate:-20}}, {{scale:1, opacity:1, rotate:0, duration:.7, ease:"back.out(1.7)"}}, {D + .05:.3f});')
    js.append(f'tl.fromTo("#cartela .cw", {{opacity:0, y:40, filter:"blur(10px)"}}, {{opacity:1, y:0, filter:"blur(0px)", duration:.5, stagger:.12, ease:"expo.out"}}, {D + .3:.3f});')
    js.append(f'tl.fromTo("#cartela .btn", {{scale:.96}}, {{scale:1.04, duration:.5, yoyo:true, repeat:3, ease:"sine.inOut"}}, {D + 1.1:.3f});')
    sfx.append({"t": D - .3, "tipo": "whoosh", "db": -10})
    sfx.append({"t": D + .9, "tipo": "ding", "db": -14})
    js.append('window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl;')

    cart = cfg.get("cartela", {})
    pagina = MODELO.format(
        css=CSS, FIM=f"{FIM:.3f}", D=f"{D:.3f}", cam=cam_nome,
        paineis="\n".join(paineis), extras="\n".join(extras), legendas="\n".join(leg),
        c_titulo=cart.get("titulo", 'Faça seu<br/><span class="kw">Diagnóstico Seletto</span>'),
        c_linha=e(cart.get("linha", "Cotação online, gratuita e sem compromisso")),
        c_botao=e(cart.get("botao", "WhatsApp (71) 99376-4292")),
        js="\n".join(js))
    (saida / "index.html").write_text(pagina, encoding="utf-8")
    (saida / "hyperframes.json").write_text(json.dumps({"name": "seletto"}), encoding="utf-8")
    sfx = sorted([x for x in sfx if 0 <= x["t"] < FIM], key=lambda x: x["t"])
    # no máximo 1 efeito a cada 0,25 s
    filtrado = []
    for x in sfx:
        if not filtrado or x["t"] - filtrado[-1]["t"] >= .25:
            filtrado.append(x)
    (saida / "sfx.json").write_text(json.dumps(filtrado, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Projeto gerado em {saida} ({FIM:.1f}s, {len(paineis)} painéis, {len(palavras)} palavras, {len(filtrado)} efeitos)")


CSS = f"""
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:1080px;height:1920px;overflow:hidden;background:{FUNDO}}}
#root{{width:1080px;height:1920px;position:relative;overflow:hidden;font-family:Inter,sans-serif;color:#fff}}
.bg{{position:absolute;inset:0;opacity:0}}
#bg-noite{{background:radial-gradient(800px 600px at 85% 0%,rgba(79,227,240,.16),transparent 60%),radial-gradient(900px 900px at 0% 45%,rgba(27,34,167,.45),transparent 62%),{FUNDO}}}
#bg-noite:after{{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.07) 1.5px,transparent 2px);background-size:34px 34px;
  -webkit-mask-image:linear-gradient(180deg,#000 0%,#000 50%,transparent 75%)}}
#bg-clinico{{background:radial-gradient(900px 700px at 80% 0%,rgba(47,107,255,.12),transparent 60%),linear-gradient(180deg,#f5f8fd,#e9eef7)}}
#bg-clinico:after{{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(27,34,167,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(27,34,167,.05) 1px,transparent 1px);
  background-size:60px 60px;-webkit-mask-image:linear-gradient(180deg,#000 0%,#000 45%,transparent 70%)}}
#painelwrap{{position:absolute;left:0;top:0;width:1080px;height:{PAINEL_ALT}px;z-index:3}}
.painel{{position:absolute;left:72px;right:72px;top:280px;height:{PAINEL_ALT - 295}px;display:flex;flex-direction:column;justify-content:center;opacity:0;
  --tx:#fff;--sub:rgba(255,255,255,.62);--ac:{CIANO};--card:rgba(255,255,255,.06);--borda:rgba(255,255,255,.12);color:var(--tx);perspective:900px;overflow:hidden}}
.pin{{width:100%;transform-origin:50% 50%;zoom:{ZOOM_PAINEL}}}
.t-chat .pin,.t-comparacao .pin,.t-conta .pin{{zoom:1.08}}
.t-linha_tempo .pin{{zoom:.99}}
.t-fluxo .pin{{zoom:1.0}}
.tema-clinico{{--tx:{TINTA};--sub:rgba(11,15,58,.55);--ac:{AZUL};--card:#fff;--borda:rgba(11,15,58,.08)}}
.kicker{{font-size:28px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--ac);margin-bottom:28px;display:flex;align-items:center;gap:14px}}
.kicker:before{{content:"";width:12px;height:12px;border-radius:50%;background:var(--ac);box-shadow:0 0 18px var(--ac)}}
em{{font-style:normal;color:var(--ac)}}
.mega{{font-size:118px;font-weight:900;letter-spacing:-.05em;line-height:.98}}
.mega .tw{{display:inline-block;transform-origin:50% 100%}}
.tema-clinico .mega .kw{{background:none!important;-webkit-text-fill-color:var(--ac)!important}}
.mega .kw,.tg .kw{{color:var(--ac);background:linear-gradient(100deg,var(--ac),#fff 60%,var(--ac));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}}
.sub{{font-size:40px;line-height:1.3;color:var(--sub);margin-top:30px;font-weight:500}}
.cromo{{font-size:300px;font-weight:900;letter-spacing:-.06em;line-height:1;text-align:center;
  background:linear-gradient(100deg,#8fa3c7 0%,#fff 22%,#9fb2d6 40%,#fff 55%,{CIANO} 75%,#fff 100%);background-size:250% 100%;
  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 20px 40px rgba(0,0,0,.5))}}
.t-palavra .sub{{text-align:center}}
.perfil{{display:flex;gap:34px;align-items:center}}
.tile{{width:180px;height:180px;border-radius:48px;background:{NAVY};display:grid;place-items:center;flex:none;
  box-shadow:0 0 0 2px rgba(255,255,255,.18),0 30px 60px -16px rgba(27,34,167,.9)}}
.tile img{{width:134px;height:134px}}
.perfil .nome{{font-size:96px;font-weight:900;letter-spacing:-.04em;line-height:1}}
.perfil .papel{{font-size:44px;color:var(--sub);margin-top:12px;font-weight:500}}
.linha{{font-size:48px;line-height:1.3;color:var(--sub);margin-top:44px;font-weight:500}}
.linha em,.papel em{{font-weight:700}}
.chat{{background:var(--card);border:1.5px solid var(--borda);border-radius:44px;padding:30px 34px 38px;box-shadow:0 40px 80px -40px rgba(0,0,0,.7)}}
.chatcab{{display:flex;gap:22px;align-items:center;padding-bottom:26px;margin-bottom:30px;border-bottom:1px solid var(--borda);font-size:38px}}
.chatcab .av{{width:84px;height:84px;border-radius:50%;background:#2a2f55;display:grid;place-items:center;font-weight:900;font-size:30px}}
.chatcab span{{display:block;font-size:28px;color:var(--sub)}}
.bolhas{{display:flex;flex-direction:column;gap:24px}}
.bolha{{max-width:84%;font-size:42px;line-height:1.22;padding:22px 32px;border-radius:32px;position:relative;opacity:0}}
.bolha.ela{{align-self:flex-start;background:rgba(255,255,255,.1);border-bottom-left-radius:8px}}
.bolha.eu{{align-self:flex-end;background:{NAVY};border-bottom-right-radius:8px}}
.bolha.erro{{background:#3a1020;box-shadow:inset 0 0 0 2px #ff5a6a}}
.bolha.ok{{background:#0c3a2a;box-shadow:inset 0 0 0 2px {VERDE}}}
.bolha .sel{{position:absolute;right:-16px;top:-16px;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:26px;background:#ff5a6a}}
.bolha.ok .sel{{background:{VERDE}}}
.fluxo{{display:flex;align-items:flex-start;justify-content:center;gap:10px}}
.no{{display:flex;flex-direction:column;align-items:center;gap:24px;width:290px;text-align:center;opacity:0}}
.bola{{width:220px;height:220px;border-radius:50%;display:grid;place-items:center;font-size:66px;font-weight:900;color:var(--ac);
  background:var(--card);box-shadow:inset 0 0 0 2px var(--borda)}}
.bola.marca{{background:{NAVY};box-shadow:0 0 0 2px rgba(255,255,255,.2),0 20px 50px -10px rgba(27,34,167,.9)}}
.bola img{{width:150px;height:150px}}
.no .rot{{font-size:46px;font-weight:700;line-height:1.15}}
.seta{{width:150px;height:20px;margin-top:100px;overflow:visible;flex:none}}
.seta path{{fill:none;stroke:var(--ac);stroke-width:4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:160;stroke-dashoffset:160;filter:drop-shadow(0 0 6px var(--ac))}}
.t-fluxo .linha{{text-align:center}}
.fluxo.n3 .no,.fluxo.n4 .no{{width:230px}}
.fluxo.n3 .seta,.fluxo.n4 .seta{{width:70px}}
.fluxo.n3 .rot,.fluxo.n4 .rot{{font-size:40px}}
.titulo{{font-size:88px;font-weight:900;letter-spacing:-.04em;line-height:1.02;margin-bottom:40px}}
.itens{{display:flex;flex-direction:column;gap:6px}}
.item{{display:flex;gap:30px;align-items:center;font-size:62px;font-weight:800;padding:28px 0;border-top:1px solid var(--borda);letter-spacing:-.02em;opacity:.15;padding:20px 0}}
.item .ck{{width:80px;height:80px;border-radius:24px;background:var(--ac);color:{FUNDO};display:grid;place-items:center;font-weight:900;font-size:34px;flex:none}}
.tema-clinico .item .ck{{color:#fff}}
.numero{{font-size:220px;font-weight:900;letter-spacing:-.06em;line-height:1;display:flex;align-items:baseline}}
.numero .pre{{font-size:90px;margin-right:16px;color:var(--sub)}}
.numero .suf{{font-size:110px;color:var(--ac);margin-left:10px}}
.rotulo{{font-size:42px;color:var(--sub);margin-top:16px;font-weight:500}}
.barra{{height:18px;border-radius:9px;background:var(--card);margin-top:40px;overflow:hidden;box-shadow:inset 0 0 0 1.5px var(--borda)}}
.barra i{{display:block;height:100%;width:100%;transform-origin:0 50%;background:linear-gradient(90deg,{NAVY},var(--ac));box-shadow:0 0 24px var(--ac)}}
.tempo{{position:relative;height:330px}}
.tempo svg{{position:absolute;left:0;top:145px;width:940px;height:40px;overflow:visible}}
.tempo .eixo{{stroke:var(--borda);stroke-width:6;stroke-linecap:round}}
.tempo .prog{{stroke:var(--ac);stroke-width:6;stroke-linecap:round;filter:drop-shadow(0 0 8px var(--ac))}}
.marco{{position:absolute;top:0;width:220px;margin-left:-110px;height:330px;text-align:center}}
.marco .val{{position:absolute;left:-20px;right:-20px;top:30px;font-size:66px;font-weight:900;letter-spacing:-.03em;opacity:0}}
.marco .pt{{position:absolute;left:92px;top:147px;width:36px;height:36px;border-radius:50%;background:var(--ac);box-shadow:0 0 0 8px rgba(79,227,240,.18),0 0 24px var(--ac);transform:scale(0)}}
.marco .rot{{position:absolute;left:-20px;right:-20px;top:212px;font-size:38px;line-height:1.2;color:var(--sub);font-weight:600;opacity:0}}
.comp{{display:flex;gap:26px;align-items:stretch}}
.comp .col{{flex:1;min-width:0;background:var(--card);border-radius:36px;padding:34px 26px;box-shadow:inset 0 0 0 1.5px var(--borda);opacity:0;--brilho:0;
  outline:calc(var(--brilho) * 4px) solid var(--ac);outline-offset:-2px}}
.comp .ct{{font-size:38px;line-height:1.1;overflow-wrap:anywhere;font-weight:900;letter-spacing:-.03em;margin-bottom:24px}}
.comp .ci{{font-size:36px;line-height:1.3;padding:14px 0;border-top:1px solid var(--borda);color:var(--sub);font-weight:600}}
.comp .vs{{align-self:center;font-size:30px;font-weight:900;color:var(--sub);text-transform:uppercase}}
.conta{{background:var(--card);border-radius:40px;padding:20px 40px;box-shadow:inset 0 0 0 1.5px var(--borda)}}
.conta .cl,.conta .ctot{{display:flex;justify-content:space-between;align-items:baseline;font-size:40px;padding:26px 0;border-bottom:1px solid var(--borda);opacity:0}}
.conta .cl span{{color:var(--sub);font-weight:600}}
.conta .ctot{{border:0;font-size:46px;font-weight:900}}
.conta .ctot b{{color:var(--ac);font-size:64px}}
.foto{{position:relative;height:{int((PAINEL_ALT - 430) / ZOOM_PAINEL)}px;border-radius:40px;overflow:hidden;box-shadow:0 40px 80px -30px rgba(0,0,0,.8),inset 0 0 0 1.5px var(--borda)}}
.foto img,.foto video{{width:100%;height:100%;object-fit:cover}}
.fotoleg{{position:absolute;left:28px;bottom:28px;background:rgba(5,7,26,.75);backdrop-filter:blur(8px);border-radius:999px;padding:14px 28px;font-size:30px;font-weight:700;color:#fff}}
#camcard{{position:absolute;inset:0;overflow:hidden;z-index:2}}
#camsombra{{position:absolute;left:{CARTAO["left"]}px;top:{CARTAO["top"]}px;width:{CARTAO["width"]}px;height:{CARTAO["height"]}px;border-radius:{CARTAO["radius"]}px;z-index:1;
  box-shadow:0 40px 90px -20px rgba(0,0,0,.85),0 0 0 2px rgba(255,255,255,.14);background:#000;opacity:0}}
#cambreath{{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:540px 900px}}
#caminner{{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0}}
#cam{{position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover}}
.recwrap{{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:hidden}}
.recz{{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0}}
.recin{{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:540px 900px}}
.recorte{{position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover}}
.atras{{position:absolute;left:-40px;right:-40px;top:400px;text-align:center;z-index:4;opacity:0;white-space:nowrap}}
.atras span{{font-weight:900;font-size:270px;letter-spacing:-.065em;line-height:1;
  background:linear-gradient(100deg,#fff 0%,#fff 35%,{CIANO} 50%,#fff 65%,#fff 100%);background-size:300% 100%;
  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 24px 50px rgba(0,0,0,.45))}}
.atras.escuro span{{background:linear-gradient(100deg,{NAVY} 0%,{NAVY} 35%,{AZUL} 50%,{NAVY} 65%,{NAVY} 100%);background-size:300% 100%;
  -webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 2px rgba(255,255,255,.6)) drop-shadow(0 18px 40px rgba(0,0,0,.35))}}
.titulo-cheia{{position:absolute;left:50px;right:50px;top:300px;text-align:center;z-index:7;opacity:0}}
.titulo-cheia::before{{content:"";position:absolute;left:-140px;right:-140px;top:-170px;bottom:-150px;z-index:-1;background:radial-gradient(ellipse 60% 55% at 50% 50%,rgba(5,9,38,.66),rgba(5,9,38,0) 100%)}}
.titulo-cheia .tk{{font-size:34px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:{CIANO};margin-bottom:6px;text-shadow:0 4px 20px rgba(0,0,0,.6)}}
.titulo-cheia .tg{{font-size:120px;font-weight:900;letter-spacing:-.05em;line-height:1;text-transform:uppercase;filter:drop-shadow(0 10px 30px rgba(0,0,0,.55))}}
.titulo-cheia .tw{{display:inline-block;background:linear-gradient(180deg,#fff 30%,#c9d6ee);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}}
.titulo-cheia .tw.kw{{background:linear-gradient(180deg,#b8fbff 10%,{CIANO} 60%,#1fa9c0);-webkit-background-clip:text;background-clip:text}}
.notif{{position:absolute;left:60px;right:60px;top:280px;z-index:8;opacity:0;display:flex;gap:26px;align-items:center;padding:30px 34px;border-radius:46px;
  background:rgba(242,243,248,.9);backdrop-filter:blur(20px);color:#111;box-shadow:0 30px 70px -20px rgba(0,0,0,.6)}}
.notif .nic{{width:96px;height:96px;border-radius:26px;flex:none;background:radial-gradient(circle at 30% 107%,#fdf497 0%,#fd5949 45%,#d6249f 60%,#285AEB 90%)}}
.notif .ntx{{flex:1;min-width:0}}
.notif .nap{{display:flex;justify-content:space-between;font-size:26px;color:#777;font-weight:600;text-transform:uppercase;letter-spacing:.06em}}
.notif .nde{{font-size:36px;font-weight:800;margin-top:4px}}
.notif .nmsg{{font-size:40px;line-height:1.2;font-weight:500;margin-top:2px}}
#legendas{{position:absolute;inset:0;z-index:9;pointer-events:none}}
.lg{{position:absolute;left:40px;right:40px;text-align:center;opacity:0;font-weight:800;font-size:62px;letter-spacing:-.02em;line-height:90px;
  text-shadow:0 3px 0 rgba(0,0,0,.25),0 6px 26px rgba(0,0,0,.7)}}
.lw{{display:inline-block;opacity:0}}
.lw.kw{{color:{CIANO};text-shadow:0 0 24px rgba(79,227,240,.55),0 6px 26px rgba(0,0,0,.7)}}
#cartela{{position:absolute;inset:0;z-index:20;opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding-bottom:280px;
  background:radial-gradient(900px 700px at 50% 28%,rgba(79,227,240,.18),transparent 60%),radial-gradient(900px 900px at 0% 100%,rgba(27,34,167,.5),transparent 60%),{FUNDO}}}
#cartela .tile{{width:200px;height:200px;border-radius:56px}}
#cartela .tile img{{width:150px;height:150px}}
#cartela h2{{font-size:92px;font-weight:900;letter-spacing:-.045em;text-align:center;line-height:1.02}}
#cartela p{{font-size:40px;color:rgba(255,255,255,.75)}}
#cartela .btn{{background:{VERDE};border-radius:999px;padding:32px 64px;font-size:48px;font-weight:800;box-shadow:0 24px 60px -16px rgba(37,211,102,.75)}}
#cartela .arroba{{font-size:34px;color:rgba(255,255,255,.55)}}
.kw{{color:{CIANO}}}
"""

MODELO = """<!doctype html>
<html lang="pt-BR"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=1080, height=1920"/>
<script src="assets/gsap.min.js"></script>
<style>{css}</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{FIM}" data-width="1080" data-height="1920" data-fps="30">
  <div class="bg" id="bg-noite"></div><div class="bg" id="bg-clinico"></div>
  <div id="painelwrap">
{paineis}
  </div>
  <div id="camsombra"></div>
  <div id="camcard"><div id="caminner" data-layout-allow-overflow><div id="cambreath">
    <video id="cam" class="clip" data-start="0" data-duration="{D}" src="assets/{cam}" muted playsinline></video>
  </div></div></div>
{extras}
  <div id="legendas">
{legendas}
  </div>
  <div id="cartela">
    <div class="tile"><img src="assets/simbolo.svg"/></div>
    <h2 class="cw">{c_titulo}</h2>
    <p class="cw">{c_linha}</p>
    <div class="btn cw">{c_botao}</div>
    <div class="arroba cw">@selettoseg</div>
  </div>
</div>
<script>
// GARANTIA de layout: se um painel não couber na área dele, encolhe o conteúdo (nunca invade o cartão do rosto)
document.querySelectorAll(".painel").forEach(function(p){{var i=p.firstElementChild;
  var r=Math.min(1,(p.clientHeight-8)/i.scrollHeight,(p.clientWidth)/i.scrollWidth);
  if(r<1){{p.style.justifyContent="flex-start";i.style.transformOrigin="50% 0";i.style.transform="scale("+r.toFixed(3)+")";}}}});
{js}
</script>
</body></html>"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cenas")
    ap.add_argument("--saida", required=True)
    ap.add_argument("--recortar", action="store_true", help="gera o recorte da pessoa para as cenas 'atras' (lento: ~2 qps)")
    a = ap.parse_args()
    p = pathlib.Path(a.cenas).resolve()
    gerar(json.loads(p.read_text(encoding="utf-8")), pathlib.Path(a.saida).resolve(), p.parent, a.recortar)


if __name__ == "__main__":
    main()
