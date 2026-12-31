#!/usr/bin/env python3
"""Converte le immagini grezze in WebP col numero di casella giusto.

Uso: python3 scripts/converti_immagini.py cartella_grezze
L'ordine e' stato abbinato guardando ogni immagine: ORDINE[i] e' la casella
disegnata nella i-esima immagine del PDF.
"""
import sys
from pathlib import Path
from PIL import Image

ORDINE = [*range(1, 15), 53, 15, 16, 17, 52, 50, 49, 48, 47, 46, 45, 44, 43, 42, 41, 40,
          39, 38, 37, 36, 35, 33, 34, 32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 51, 21, 20, 19, 18]
assert sorted(ORDINE) == list(range(1, 54))

grezze = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / 'public' / 'caselle'
(out / 'mini').mkdir(parents=True, exist_ok=True)
for i, numero in enumerate(ORDINE):
    im = Image.open(grezze / f'grezza_{i:02d}.png')
    for lato, dest, q in ((1024, out, 82), (256, out / 'mini', 80)):
        c = im.copy(); c.thumbnail((lato, lato), Image.LANCZOS)  # mantiene le proporzioni
        c.save(dest / f'{numero:02d}.webp', quality=q, method=6)
