"""Inventaire des vidéos de discours (aucun téléchargement de média).

Usage : python pipeline/inventaire.py
Sortie : data/catalogue.json
"""
import json
import pathlib
import time

import yt_dlp

PLAYLISTS = {
    "discours_meetings": "https://www.youtube.com/playlist?list=PLnAm9o_Xn_3DIOQdk_pb96lMZL4dWXsBt",
    "parlement_europeen": "https://www.youtube.com/playlist?list=PLnAm9o_Xn_3DU-PS1cGkVoMthELDzFVRT",
    # Les conférences sont dans un onglet « Podcasts » de la chaîne ; on les ajoute via la page des playlists.
}
CHAINE_PLAYLISTS = "https://www.youtube.com/@JLMelenchon/playlists"

RACINE = pathlib.Path(__file__).resolve().parent.parent
SORTIE = RACINE / "data" / "catalogue.json"


def lister(url):
    opts = {"extract_flat": True, "quiet": True, "skip_download": True, "sleep_interval_requests": 1}
    with yt_dlp.YoutubeDL(opts) as ydl:
        return ydl.extract_info(url, download=False)


def main():
    # Retrouve la playlist « Conférences » par son titre.
    playlists = dict(PLAYLISTS)
    try:
        info = lister(CHAINE_PLAYLISTS)
        for e in info.get("entries") or []:
            titre = (e.get("title") or "").lower()
            if titre.startswith("conférence") and "conferences" not in playlists:
                playlists["conferences"] = e["url"]
    except Exception as exc:  # la liste des playlists n'est pas indispensable
        print("Liste des playlists indisponible :", exc)

    videos = {}
    for nom, url in playlists.items():
        info = lister(url)
        entrees = [e for e in info.get("entries") or [] if e and e.get("id")]
        print(f"{nom} : {len(entrees)} vidéos")
        for e in entrees:
            v = videos.setdefault(e["id"], {
                "id": e["id"],
                "titre": e.get("title"),
                "duree_s": e.get("duration"),
                "url": f"https://www.youtube.com/watch?v={e['id']}",
                "playlists": [],
            })
            v["playlists"].append(nom)
        time.sleep(2)

    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    liste = list(videos.values())
    SORTIE.write_text(json.dumps(liste, ensure_ascii=False, indent=1), encoding="utf-8")
    heures = sum(v["duree_s"] or 0 for v in liste) / 3600
    print(f"Total : {len(liste)} vidéos uniques, {heures:.0f} h. Écrit dans {SORTIE}")


if __name__ == "__main__":
    main()
