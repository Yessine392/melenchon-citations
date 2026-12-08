"""Découpe les transcriptions en phrases horodatées et sort des citations candidates.

Usage : python pipeline/candidats.py [--min 8] [--max 40]
Sortie : data/candidats.jsonl  (une phrase par ligne : id, debut, fin, texte, score)
Le choix final des citations se fait à la main dans site/citations.json.
"""
import argparse
import json
import pathlib
import re

RACINE = pathlib.Path(__file__).resolve().parent.parent
TRANSCRIPTS = RACINE / "data" / "transcripts"
SORTIE = RACINE / "data" / "candidats.jsonl"

BRUIT = re.compile(r"\[(musique|applaudissements|rires|Musique|Applaudissements|Rires)\]")
FORTS = ["peuple", "république", "révolution", "insoumis", "liberté", "égalité", "fraternité",
         "riches", "pauvres", "patrons", "dignité", "paix", "guerre", "planète", "climat",
         "jamais", "toujours", "jeunesse", "France", "humanité", "pouvoir", "victoire",
         "démocratie", "monde", "avenir", "lutte", "résist", "colère", "espoir"]


def phrases(doc):
    mots = []
    for s in doc["segments"]:
        for i, m in enumerate(s["mots"]):
            mot = m["mot"]
            if i == 0 and not mot.startswith(" "):
                mot = " " + mot  # les segments YouTube se collent sans espace
            mots.append((m["t"], mot))
    courant, debut = [], None
    for t, mot in mots:
        mot = BRUIT.sub("", mot)
        if not mot.strip():
            continue
        if debut is None:
            debut = t
        courant.append(mot)
        if re.search(r"[.!?…]\s*$", mot):
            yield debut, t, re.sub(r"\s+", " ", "".join(courant)).strip()
            courant, debut = [], None


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--min", type=int, default=8)
    p.add_argument("--max", type=int, default=70)
    a = p.parse_args()
    n = 0
    with SORTIE.open("w", encoding="utf-8") as out:
        for f in sorted(TRANSCRIPTS.glob("*.json")):
            doc = json.loads(f.read_text(encoding="utf-8"))
            for debut, fin, texte in phrases(doc):
                nb = len(texte.split())
                if not a.min <= nb <= a.max:
                    continue
                score = sum(k.lower() in texte.lower() for k in FORTS) + 2 * texte.endswith("!")
                out.write(json.dumps({"id": doc["id"], "debut": round(debut, 1), "fin": round(fin + 1.5, 1),
                                      "texte": texte, "score": score}, ensure_ascii=False) + "\n")
                n += 1
    print(f"{n} phrases candidates dans {SORTIE}")


if __name__ == "__main__":
    main()
