"""Genera icone e logo da scripts/logo.webp: python3 scripts/icone.py"""
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageStat

logo = Image.open('scripts/logo.webp').convert('RGB')
# Il nero fuori dalla cornice si riconosce partendo dagli angoli.
prova = logo.copy()
MAGENTA = (255, 0, 255)
for x, y in [(0, 0), (logo.width - 1, 0), (0, logo.height - 1), (logo.width - 1, logo.height - 1)]:
    ImageDraw.floodfill(prova, (x, y), MAGENTA, thresh=120)
r, g, b = ImageChops.difference(prova, Image.new('RGB', logo.size, MAGENTA)).split()
dentro = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v else 0)
# si toglie anche il filo scuro di sfumatura fra cornice e nero
dentro = dentro.filter(ImageFilter.MinFilter(9))
riquadro = dentro.getbbox()
logo, dentro = logo.crop(riquadro), dentro.crop(riquadro).filter(ImageFilter.GaussianBlur(1))
lato = max(logo.size)
# tinta media della cornice, misurata nel bordo superiore
pergamena = tuple(round(v) for v in ImageStat.Stat(logo.crop((lato // 3, 8, 2 * lato // 3, 24))).mean)

def tela(margine=0.0):
    """Quadrato color pergamena col logo al centro, senza deformarlo."""
    grande = round(lato / (1 - 2 * margine))
    t = Image.new('RGB', (grande, grande), pergamena)
    t.paste(logo, ((grande - logo.width) // 2, (grande - logo.height) // 2), dentro)
    return t

for px in (180, 192, 512):
    tela().resize((px, px), Image.LANCZOS).save(f'public/icone/icona-{px}.png', optimize=True)
# Android puo' ritagliare un cerchio: il disegno sta nella zona sicura
tela(0.11).resize((512, 512), Image.LANCZOS).save('public/icone/icona-maschera-512.png', optimize=True)
trasparente = logo.convert('RGBA')
trasparente.putalpha(dentro)
trasparente.resize((640, round(640 * logo.height / logo.width)), Image.LANCZOS).save('public/logo.webp', quality=86, method=6)
