#!/usr/bin/env python3
"""Recorta los vehículos de obra y de flota (camioneta, hatchback, volquete, cargador, excavadora).

Entrada: design/fotos/capas/<nombre>.png (fondo gris liso, boca de llenado abierta)
Salida:  frontend/public/login/escena/<nombre>.webp (con transparencia, caja ajustada al contenido)
Imprime los valores w/hx/hy/ar para components/EscenaLogin.tsx: la boca queda a HUECO cqw de diámetro.
Uso: python3 design/preparar-flota.py
"""
import subprocess
from pathlib import Path
from PIL import Image, ImageChops

RAIZ = Path(__file__).resolve().parent
ENT = RAIZ / "fotos" / "capas"
SAL = RAIZ.parent / "frontend" / "public" / "login" / "escena"
BIN = RAIZ / "herramientas" / "recortar"
HUECO = 19  # diámetro de la boca de llenado en el panel, en cqw (la cisterna queda en ~16)

# nombre: (centro x, centro y, diámetro de la boca) medidos en la foto original
BOCAS = {
    "camioneta": (603, 725, 240),
    "hatchback": (608, 738, 235),
    "volquete": (607, 730, 235),
    "cargador": (600, 715, 235),
    "excavadora": (597, 703, 232),
}

for nombre, (cx, cy, d) in BOCAS.items():
    tmp = Path("/tmp") / f"cc_{nombre}_recorte.png"
    subprocess.run([str(BIN), str(ENT / f"{nombre}.png"), str(tmp)], check=True)
    im = Image.open(tmp).convert("RGBA")
    x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    im = im.crop((x0, y0, x1, y1))
    w, h = im.size
    if y0 == 0:
        # la foto original cortó el vehículo por arriba: se difumina esa franja para que no quede un borde recto
        n = round(h * 0.11)
        rampa = Image.linear_gradient("L").resize((w, n))
        a = im.getchannel("A")
        franja = ImageChops.multiply(a.crop((0, 0, w, n)), rampa)
        a.paste(franja, (0, 0))
        im.putalpha(a)
    im.save(SAL / f"{nombre}.webp", quality=86, method=6)
    kb = (SAL / f"{nombre}.webp").stat().st_size // 1024
    hx, hy, ar = (cx - x0) / w, (cy - y0) / h, h / w
    ancho = HUECO * w / d
    print(f'{{ id: "{nombre}", w: {ancho:.0f}, hx: {hx:.3f}, hy: {hy:.3f}, ar: {ar:.3f} }}  // caja {x0,y0,x1,y1} {w}x{h} {kb} KB')
