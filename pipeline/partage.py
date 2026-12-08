"""Aperçus de partage : une image 1200×630 et une petite page par citation.

Quand on partage https://tribun-du-jour.vercel.app/c/<id> sur WhatsApp, X, Bluesky, Messenger…,
l'aperçu montre la citation en grand. La page redirige ensuite vers le site (#/c/<id>).
Usage : python pipeline/partage.py   (après selection.py)
"""
import html
import json
import pathlib

from PIL import Image, ImageDraw, ImageFilter, ImageFont

R = pathlib.Path(__file__).resolve().parent.parent
SITE = R / "site"
URL = "https://tribun-du-jour.vercel.app"
GRAS = R / "pipeline" / "fonts" / "Bricolage.ttf"
ANTON = R / "pipeline" / "fonts" / "Anton-Regular.ttf"
W, H = 1200, 630
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre",
        "octobre", "novembre", "décembre"]


def fond():
    im = Image.new("RGB", (W, H), "#0b0710")
    calque = Image.new("RGB", (W, H), "#0b0710")
    d = ImageDraw.Draw(calque)
    d.ellipse((-260, -320, 520, 420), fill="#ff2e4d")
    d.ellipse((760, 250, 1500, 980), fill="#7b3cff")
    d.ellipse((520, 180, 820, 480), fill="#ff8a00")
    calque = calque.filter(ImageFilter.GaussianBlur(120))
    return Image.blend(im, calque, 0.55)


def couper(d, texte, police, largeur):
    lignes, l = [], ""
    for m in texte.split():
        t = f"{l} {m}".strip()
        if d.textlength(t, font=police) > largeur and l:
            lignes.append(l)
            l = m
        else:
            l = t
    return lignes + ([l] if l else [])


def image(texte, pied, chemin):
    im = fond()
    d = ImageDraw.Draw(im)
    d.text((44, -70), "“", font=ImageFont.truetype(str(GRAS), 330), fill="#ff2e4d")
    for taille in range(68, 26, -2):
        f = ImageFont.truetype(str(GRAS), taille)
        lignes = couper(d, texte, f, W - 180)
        if len(lignes) * taille * 1.15 <= 390:
            break
    y = 150 + (390 - len(lignes) * taille * 1.15) / 2
    for l in lignes:
        d.text((90, y), l, font=f, fill="#f6f1ea")
        y += taille * 1.15
    petit = ImageFont.truetype(str(GRAS), 26)
    petit.set_variation_by_axes([24, 600, 100])
    d.text((90, H - 70), pied, font=petit, fill="#b9adc4")
    logo = ImageFont.truetype(str(ANTON), 40)
    t = "TRIBUN DU JOUR"
    d.text((W - 90 - d.textlength(t, font=logo), H - 82), t, font=logo, fill="#ff2e4d")
    im.save(chemin, "JPEG", quality=86, optimize=True, progressive=True)


def page(c, img):
    titre = html.escape(f"« {c['texte']} »")
    desc = html.escape(f"Jean-Luc Mélenchon — {c['titre']}. Écoute l'extrait vidéo sur Tribun du jour.")
    cible = f"/#/c/{c['id']}"
    return f"""<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<title>{titre} — Tribun du jour</title>
<meta name="description" content="{desc}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Tribun du jour">
<meta property="og:title" content="{titre}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{URL}/og/{img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:url" content="{URL}/c/{c['id']}"><meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url={cible}"><link rel="canonical" href="{URL}/c/{c['id']}">
</head><body><script>location.replace({json.dumps(cible)})</script>
<p><a href="{cible}">{titre}</a></p></body></html>"""


def main():
    cits = json.loads((SITE / "citations.json").read_text(encoding="utf-8"))
    (SITE / "og").mkdir(exist_ok=True)
    (SITE / "c").mkdir(exist_ok=True)
    for c in cits:
        a, m, j = c["date"].split("-")
        pied = f"Jean-Luc Mélenchon · {int(j)} {MOIS[int(m) - 1]} {a}"
        img = f"{c['id']}.jpg"
        if not (SITE / "og" / img).exists():
            image(c["texte"], pied, SITE / "og" / img)
        (SITE / "c" / f"{c['id']}.html").write_text(page(c, img), encoding="utf-8")
    image("Une citation de Mélenchon par jour, tirée de ses discours, avec l'extrait vidéo.",
          "Citation du jour · au hasard · mode mème", SITE / "og" / "accueil.jpg")
    print(f"{len(cits)} aperçus -> site/og et site/c")


if __name__ == "__main__":
    main()
