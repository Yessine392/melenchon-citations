"""Retrouve le début et la fin exacts d'une citation dans les sous-titres horodatés mot à mot.

Usage (module) : from caler import caler ; caler("ZdXVMq-_Cwk", "La nation française sera unie si son peuple est uni.")
Renvoie (debut_s, fin_s) ou None. La fin = début du mot suivant (marge naturelle).
"""
import json
import pathlib
import re
import unicodedata

RACINE = pathlib.Path(__file__).resolve().parent.parent
TRANSCRIPTS = RACINE / "data" / "transcripts"


def norm(mot):
    mot = unicodedata.normalize("NFKD", mot.lower())
    return re.sub(r"[^a-z0-9']", "", "".join(c for c in mot if not unicodedata.combining(c)))


def mots(video_id):
    doc = json.loads((TRANSCRIPTS / f"{video_id}.json").read_text(encoding="utf-8"))
    res = []
    for seg in doc["segments"]:
        for m in seg["mots"]:
            for morceau in m["mot"].split():
                n = norm(morceau)
                if n:
                    res.append((m["t"], n, seg["fin"]))
    return res


def caler(video_id, citation):
    flux = mots(video_id)
    cible = [n for n in (norm(x) for x in citation.split()) if n]
    k = len(cible)
    for i in range(len(flux) - k + 1):
        if all(flux[i + j][1] == cible[j] for j in range(k)):
            debut = flux[i][0]
            fin = flux[i + k][0] if i + k < len(flux) else flux[i + k - 1][2]
            return round(debut, 2), round(fin, 2)
    return None
