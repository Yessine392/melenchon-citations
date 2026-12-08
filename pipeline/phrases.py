"""Regroupe les fragments de sous-titres en phrases horodatées.

Usage : python pipeline/phrases.py            (tous les fichiers de data/transcripts)
Sortie : data/phrases/<id>.jsonl, une phrase par ligne {debut, fin, texte}
"""
import json
import pathlib
import re

RACINE = pathlib.Path(__file__).resolve().parent.parent
ENTREE = RACINE / "data" / "transcripts"
SORTIE = RACINE / "data" / "phrases"
FIN = re.compile(r"[.!?…]\"?»?$")


def phrases(doc):
    mots = []
    for seg in doc["segments"]:
        for i, m in enumerate(seg["mots"]):
            mots.append({"t": m["t"], "mot": m["mot"].strip(), "fin_seg": seg["fin"]})
    res, courant = [], []
    for i, m in enumerate(mots):
        if not m["mot"]:
            continue
        courant.append(m)
        if FIN.search(m["mot"]):
            fin = mots[i + 1]["t"] if i + 1 < len(mots) else m["fin_seg"]
            res.append({"debut": courant[0]["t"], "fin": round(fin, 2),
                        "texte": re.sub(r"\s+", " ", " ".join(x["mot"] for x in courant)).replace(" ,", ",").strip()})
            courant = []
    if courant:
        res.append({"debut": courant[0]["t"], "fin": courant[-1]["fin_seg"],
                    "texte": " ".join(x["mot"] for x in courant)})
    return res


def main():
    SORTIE.mkdir(parents=True, exist_ok=True)
    for f in sorted(ENTREE.glob("*.json")):
        doc = json.loads(f.read_text(encoding="utf-8"))
        ph = phrases(doc)
        with open(SORTIE / f"{doc['id']}.jsonl", "w", encoding="utf-8") as out:
            for p in ph:
                out.write(json.dumps(p, ensure_ascii=False) + "\n")
        print(f"{doc['id']} : {len(ph)} phrases")


if __name__ == "__main__":
    main()
