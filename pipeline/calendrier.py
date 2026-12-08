"""Calendrier de la citation du jour : site/calendrier.json  {"AAAA-MM-JJ": "id de citation"}.

Règles :
- Les jours passés et aujourd'hui (heure de Paris) ne sont JAMAIS modifiés : c'est l'historique.
- Les jours à venir (JOURS_AVANCE) sont recalculés à chaque exécution, pour profiter des nouveaux discours.
- Choix d'un jour : parmi les citations pas encore passées dans le cycle en cours, on prend celle du
  discours le plus récent, sans reprendre le même discours que la veille ni l'avant-veille.
  Quand toutes sont passées, un nouveau cycle commence.
Usage : python pipeline/calendrier.py   (après selection.py)
"""
import datetime as dt
import json
import pathlib
from zoneinfo import ZoneInfo

R = pathlib.Path(__file__).resolve().parent.parent
CIT = R / "site" / "citations.json"
CAL = R / "site" / "calendrier.json"
JOURS_AVANCE = 400
DEBUT = {"2026-12-08": "G_SLHQgnbGk-6412"}  # citation affichée ce jour-là avant la création du calendrier


def main():
    cits = json.loads(CIT.read_text(encoding="utf-8"))
    par_id = {c["id"]: c for c in cits}
    cal = json.loads(CAL.read_text(encoding="utf-8")) if CAL.exists() else dict(DEBUT)
    aujourd_hui = dt.datetime.now(ZoneInfo("Europe/Paris")).date()
    fige = {j: i for j, i in sorted(cal.items()) if dt.date.fromisoformat(j) <= aujourd_hui}
    # Ordre de préférence : discours le plus récent d'abord, puis la citation la plus courte (plus percutante).
    ordre = sorted(cits, key=lambda c: (c["date"], -len(c["texte"])), reverse=True)

    cycle = set()
    for i in fige.values():
        cycle.add(i)
        if len(cycle) >= len(cits):
            cycle = set()
    recents = [par_id[i]["video"] for i in list(fige.values())[-2:] if i in par_id]

    nouveau = dict(fige)
    jour = aujourd_hui
    if aujourd_hui.isoformat() not in nouveau:
        jour = aujourd_hui - dt.timedelta(days=1)
    for _ in range(JOURS_AVANCE + 1):
        jour += dt.timedelta(days=1)
        if jour.isoformat() in nouveau:
            continue
        dispo = [c for c in ordre if c["id"] not in cycle] or ordre
        if len(dispo) == len(ordre):
            cycle = set()
        choix = next((c for c in dispo if c["video"] not in recents), dispo[0])
        nouveau[jour.isoformat()] = choix["id"]
        cycle.add(choix["id"])
        recents = (recents + [choix["video"]])[-2:]
    CAL.write_text(json.dumps(nouveau, indent=0, ensure_ascii=False), encoding="utf-8")
    print(f"{len(fige)} jours figés, calendrier jusqu'au {max(nouveau)} -> {CAL}")


if __name__ == "__main__":
    main()
