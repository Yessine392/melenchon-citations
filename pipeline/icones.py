"""Icônes de l'application installable (PWA) -> site/icones/icone-<taille>.png

Usage : python pipeline/icones.py
"""
import pathlib

from PIL import Image, ImageDraw, ImageFilter, ImageFont

R = pathlib.Path(__file__).resolve().parent.parent
SORTIE = R / "site" / "icones"
ANTON = R / "pipeline" / "fonts" / "Anton-Regular.ttf"


def icone(taille, masquable=False):
    T = 1024
    im = Image.new("RGB", (T, T), "#0b0710")
    halo = Image.new("RGB", (T, T), "#0b0710")
    d = ImageDraw.Draw(halo)
    d.ellipse((-300, -300, 650, 650), fill="#ff2e4d")
    d.ellipse((450, 420, 1350, 1320), fill="#7b3cff")
    im = Image.blend(im, halo.filter(ImageFilter.GaussianBlur(170)), 0.75)
    d = ImageDraw.Draw(im)
    police = ImageFont.truetype(str(ANTON), 600 if masquable else 760)
    d.text((T / 2, T / 2 + 20), "T", font=police, fill="#f6f1ea", anchor="mm")
    petit = ImageFont.truetype(str(ANTON), 110 if masquable else 140)
    d.text((T / 2 + (170 if masquable else 215), T / 2 + (215 if masquable else 270)), "!", font=petit, fill="#ff2e4d", anchor="mm")
    return im.resize((taille, taille), Image.LANCZOS)


def main():
    SORTIE.mkdir(parents=True, exist_ok=True)
    for t in (180, 192, 512):
        icone(t).save(SORTIE / f"icone-{t}.png", optimize=True)
    icone(512, masquable=True).save(SORTIE / "icone-masquable-512.png", optimize=True)
    print("icônes ->", SORTIE)


if __name__ == "__main__":
    main()
