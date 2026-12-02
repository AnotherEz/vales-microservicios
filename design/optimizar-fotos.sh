#!/bin/bash
# Uso: ./design/optimizar-fotos.sh
# Toma las fotos de design/fotos (jpg, jpeg, png, webp), las reduce a 1800 px y las deja livianas en
# frontend/public/login/foto-1.jpg, foto-2.jpg, foto-3.jpg (el login muestra hasta tres).
cd "$(dirname "$0")" || exit 1
DEST="../frontend/public/login"; mkdir -p "$DEST"
rm -f "$DEST"/foto-*.jpg
n=0
for f in fotos/*.{jpg,jpeg,JPG,JPEG,png,PNG,webp,WEBP}; do
  [ -f "$f" ] || continue
  n=$((n+1)); [ $n -gt 3 ] && break
  sips -Z 1800 -s format jpeg -s formatOptions 72 "$f" --out "$DEST/foto-$n.jpg" >/dev/null 2>&1 && echo "  $f -> foto-$n.jpg ($(du -k "$DEST/foto-$n.jpg" | cut -f1) KB)"
done
if [ $n -eq 0 ]; then echo "No hay fotos en design/fotos: copia ahí tus imágenes y vuelve a correr este comando."; fi
