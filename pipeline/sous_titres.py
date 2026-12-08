"""Récupère les sous-titres YouTube (manuels si présents, sinon automatiques) en français.

Usage :
  python pipeline/sous_titres.py --premiers 10           # 10 premiers discours du catalogue
  python pipeline/sous_titres.py --ids ID1 ID2            # vidéos précises
Sorties (par vidéo) :
  data/transcripts/<id>.json  segments horodatés {debut, fin, texte, mots:[{t, mot}]}
  data/transcripts/<id>.txt   texte lisible avec [hh:mm:ss]
Aucune vidéo ni audio n'est téléchargé. Pauses entre requêtes pour respecter YouTube.
"""
import argparse
import json
import pathlib
import time

import yt_dlp

RACINE = pathlib.Path(__file__).resolve().parent.parent
CATALOGUE = RACINE / "data" / "catalogue.json"
BRUT = RACINE / "data" / "subs_bruts"
SORTIE = RACINE / "data" / "transcripts"


def hms(s):
    s = int(s)
    return f"{s // 3600:02d}:{s % 3600 // 60:02d}:{s % 60:02d}"


def telecharger(video_id):
    opts = {
        "skip_download": True,
        "writesubtitles": True,
        "writeautomaticsub": True,
        "subtitleslangs": ["fr", "fr-FR", "fr-orig"],
        "subtitlesformat": "json3",
        "outtmpl": str(BRUT / "%(id)s.%(ext)s"),
        "quiet": True,
        "sleep_interval_subtitles": 5,
        "sleep_interval_requests": 0.75,
    }
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(f"https://www.youtube.com/watch?v={video_id}", download=True)
    manuels = set((info.get("subtitles") or {}).keys())
    return info, manuels


def convertir(video_id, info, manuels):
    fichiers = sorted(BRUT.glob(f"{video_id}.*.json3"))
    if not fichiers:
        return None
    # Préfère des sous-titres manuels s'il y en a.
    fichiers.sort(key=lambda f: f.suffixes[-2].strip(".") not in manuels)
    choisi = fichiers[0]
    langue = choisi.suffixes[-2].strip(".")
    data = json.loads(choisi.read_text(encoding="utf-8"))
    segments = []
    for ev in data.get("events", []):
        segs = ev.get("segs")
        if not segs:
            continue
        debut = ev.get("tStartMs", 0) / 1000
        mots = [{"t": round(debut + s.get("tOffsetMs", 0) / 1000, 2), "mot": s.get("utf8", "")}
                for s in segs if s.get("utf8", "").strip()]
        texte = "".join(s.get("utf8", "") for s in segs).replace("\n", " ").strip()
        if texte:
            segments.append({"debut": round(debut, 2),
                             "fin": round(debut + ev.get("dDurationMs", 0) / 1000, 2),
                             "texte": texte, "mots": mots})
    res = {
        "id": video_id,
        "titre": info.get("title"),
        "date": info.get("upload_date"),
        "duree_s": info.get("duration"),
        "source": "youtube-manuel" if langue in manuels else "youtube-auto",
        "langue": langue,
        "segments": segments,
    }
    SORTIE.mkdir(parents=True, exist_ok=True)
    (SORTIE / f"{video_id}.json").write_text(json.dumps(res, ensure_ascii=False), encoding="utf-8")
    lignes = [f"# {res['titre']} ({res['date']}) — {res['source']}", f"https://www.youtube.com/watch?v={video_id}", ""]
    lignes += [f"[{hms(s['debut'])}] {s['texte']}" for s in segments]
    (SORTIE / f"{video_id}.txt").write_text("\n".join(lignes), encoding="utf-8")
    return res


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--premiers", type=int, default=0)
    p.add_argument("--ids", nargs="*", default=[])
    p.add_argument("--pause", type=float, default=8, help="secondes entre deux vidéos")
    a = p.parse_args()
    ids = list(a.ids)
    if a.premiers:
        cat = json.loads(CATALOGUE.read_text(encoding="utf-8"))
        ids += [v["id"] for v in cat if "discours_meetings" in v["playlists"]][: a.premiers]
    BRUT.mkdir(parents=True, exist_ok=True)
    for i, vid in enumerate(ids, 1):
        if (SORTIE / f"{vid}.json").exists():
            print(f"[{i}/{len(ids)}] {vid} déjà fait")
            continue
        try:
            info, manuels = telecharger(vid)
            res = convertir(vid, info, manuels)
            print(f"[{i}/{len(ids)}] {vid} : " + (f"{len(res['segments'])} segments ({res['source']})" if res else "aucun sous-titre"))
        except Exception as exc:
            print(f"[{i}/{len(ids)}] {vid} : ERREUR {exc}", flush=True)
            if "429" in str(exc) or "not a bot" in str(exc):
                print("YouTube limite les requêtes : arrêt. Relancer plus tard, les vidéos faites sont sautées.", flush=True)
                break
        time.sleep(a.pause)


if __name__ == "__main__":
    main()
