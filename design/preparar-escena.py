#!/usr/bin/env python3
"""Prepara las capas de la escena animada del login.

Entrada (design/fotos/capas/): fondo.png, auto.png, boquilla.png
Salida (frontend/public/login/escena/): fondo.jpg, auto.webp, boquilla.webp (con transparencia)

El recorte usa Vision de macOS (herramientas/recortar.swift, se compila solo la primera vez).
Uso: python3 design/preparar-escena.py
"""
import subprocess, sys
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent
ENT = RAIZ / "fotos" / "capas"
SAL = RAIZ.parent / "frontend" / "public" / "login" / "escena"
BIN = RAIZ / "herramientas" / "recortar"
SAL.mkdir(parents=True, exist_ok=True)

if not BIN.exists():
    print("compilando recortar.swift…")
    subprocess.run(["swiftc", "-O", str(RAIZ / "herramientas" / "recortar.swift"), "-o", str(BIN)], check=True)

def reducir(im, ancho):
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    return im

# fondo: JPG liviano
f = Image.open(ENT / "fondo.png").convert("RGB")
reducir(f, 1600).save(SAL / "fondo.jpg", quality=78, optimize=True, progressive=True)
print("fondo.jpg", (SAL / "fondo.jpg").stat().st_size // 1024, "KB")

# auto y boquilla: recorte + caja ajustada al contenido + WebP con transparencia
for nombre, ancho in (("auto", 1122), ("boquilla", 1536), ("cisterna", 1122)):
    tmp = Path("/tmp") / f"cc_{nombre}_recorte.png"
    subprocess.run([str(BIN), str(ENT / f"{nombre}.png"), str(tmp)], check=True)
    im = Image.open(tmp).convert("RGBA")
    caja = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    print(nombre, "caja", caja, "de", im.size)
    im = reducir(im.crop(caja), ancho)
    im.save(SAL / f"{nombre}.webp", quality=88, method=6)
    print(f"{nombre}.webp", im.size, (SAL / f"{nombre}.webp").stat().st_size // 1024, "KB")
