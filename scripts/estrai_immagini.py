#!/usr/bin/env python3
"""Estrae le immagini dal PDF, nell'ordine in cui compaiono nel file.

Uso: python3 scripts/estrai_immagini.py Gioco_LLoret.pdf cartella_uscita
I file escono come grezza_00.png, grezza_01.png... (ordine PDF, NON ordine caselle).
"""
import io, re, sys, zlib
from pathlib import Path
from PIL import Image

pdf = Path(sys.argv[1]).read_bytes()
out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)

def valore(d, chiave):
    m = re.search(rb'/' + chiave + rb'\s*(\d+)(?!\s+\d+\s+R)', d)
    return int(m[1]) if m else None

def lunghezza(d):
    m = re.search(rb'/Length\s+(\d+)\s+(\d+)\s+R', d)
    if m:
        o = re.search(rb'[\r\n]' + m[1] + rb'\s+' + m[2] + rb'\s+obj\s*(\d+)', pdf)
        return int(o[1])
    return valore(d, b'Length')

n = 0
for m in re.finditer(rb'/Subtype\s*/Image', pdf):
    a = pdf.rfind(b' obj', 0, m.start()); s = pdf.find(b'stream', m.end())
    d = pdf[a:s]; s += 6
    s += 2 if pdf[s:s+2] == b'\r\n' else 1
    dati = pdf[s:s + lunghezza(d)]
    w, h = valore(d, b'Width'), valore(d, b'Height')
    if b'/DCTDecode' in d:
        im = Image.open(io.BytesIO(dati)).convert('RGB')
    else:
        assert b'/Predictor' not in d, d
        grezzi = zlib.decompress(dati)
        canali = len(grezzi) // (w * h)
        im = Image.frombytes({1: 'L', 3: 'RGB', 4: 'CMYK'}[canali], (w, h), grezzi[:w*h*canali]).convert('RGB')
    assert im.size == (w, h)
    im.save(out / f'grezza_{n:02d}.png', compress_level=1); n += 1
print(n, 'immagini estratte')
