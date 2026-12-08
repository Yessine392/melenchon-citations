"""Clips MP4 des extraits (bouton « Télécharger l'extrait » du site) -> site/clips/<id>.mp4

Ne télécharge que le passage de chaque citation (début -> fin, avec 1 s de marge), en 480p au plus,
puis le recompresse en 360p (~50 Ko/s) pour que l'ensemble reste sous la limite de 100 Mo de Vercel (offre gratuite).
Pause entre deux clips ; arrêt au premier blocage YouTube (HTTP 429 / « not a bot ») ou à l'heure limite.
Les clips déjà présents sont sautés : on peut relancer sans risque.

Usage : python pipeline/clips.py [--pause 8] [--avant 17:50] [--ids ID ...]
À la fin, "clip": true est ajouté dans site/citations.json aux citations qui ont leur fichier
(pipeline/selection.py fait de même quand on reconstruit).
"""
import argparse
import datetime as dt
import json
import pathlib
import re
import shutil
import subprocess
import time

import yt_dlp

R = pathlib.Path(__file__).resolve().parent.parent
CITATIONS = R / "site" / "citations.json"
CLIPS = R / "site" / "clips"
BRUTS = R / "data" / "clips_bruts"  # téléchargements avant compression (non versionnés)


def hauteur(f):
    sortie = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=height",
                             "-of", "csv=p=0", str(f)], capture_output=True, text=True).stdout.strip()
    return int(sortie or 0)


def compresser(source, cible):
    tmp = cible.with_suffix(".tmp.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(source), "-vf", "scale=-2:'min(360,ih)'",
                    "-c:v", "libx264", "-crf", "32", "-preset", "slow", "-c:a", "aac", "-b:a", "48k", "-ac", "1",
                    "-movflags", "+faststart", str(tmp)], check=True)
    tmp.replace(cible)


def clip(c, ffmpeg):
    sortie = CLIPS / f"{c['id']}.mp4"
    debut, fin = max(0, c["debut"] - 1), c["fin"] + 1
    opts = {
        "quiet": True, "no_warnings": True, "noprogress": True,
        "format": "bv*[height<=480][ext=mp4]+ba[ext=m4a]/b[height<=480][ext=mp4]/b[height<=480]",
        "merge_output_format": "mp4",
        "download_ranges": yt_dlp.utils.download_range_func(None, [(debut, fin)]),
        "force_keyframes_at_cuts": True,
        "outtmpl": str(BRUTS / f"{c['id']}.%(ext)s"),
        "ffmpeg_location": ffmpeg,
        "postprocessor_args": {"merger": ["-movflags", "+faststart"]},
    }
    with yt_dlp.YoutubeDL(opts) as ydl:
        ydl.download([f"https://www.youtube.com/watch?v={c['video']}"])
    compresser(BRUTS / f"{c['id']}.mp4", sortie)
    return sortie


def marquer():
    toutes = json.loads(CITATIONS.read_text(encoding="utf-8"))
    for c in toutes:
        c.pop("clip", None)
        if (CLIPS / f"{c['id']}.mp4").exists():
            c["clip"] = True
    CITATIONS.write_text(json.dumps(toutes, ensure_ascii=False, indent=1), encoding="utf-8")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--pause", type=float, default=8)
    p.add_argument("--avant", help="heure limite HH:MM (heure locale)")
    p.add_argument("--ids", nargs="*")
    p.add_argument("--recompresser", action="store_true", help="recompresser les clips de site/clips encore en plus de 360p")
    a = p.parse_args()
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise SystemExit("ffmpeg introuvable : installe-le (winget install Gyan.FFmpeg).")
    limite = None
    if a.avant:
        h, m = map(int, a.avant.split(":"))
        limite = dt.datetime.now().replace(hour=h, minute=m, second=0)
    CLIPS.mkdir(parents=True, exist_ok=True)
    BRUTS.mkdir(parents=True, exist_ok=True)
    if a.recompresser:
        for f in sorted(CLIPS.glob("*.mp4")):
            if not re.fullmatch(r"[\w-]+\.mp4", f.name):  # fichier intermédiaire en cours d'écriture
                continue
            if hauteur(f) > 360:
                avant = f.stat().st_size
                compresser(f, f)
                print(f"{f.name} : {avant // 1024} -> {f.stat().st_size // 1024} Ko", flush=True)
        marquer()
        return
    cits = json.loads(CITATIONS.read_text(encoding="utf-8"))
    if a.ids:
        cits = [c for c in cits if c["id"] in a.ids]
    faits = 0
    for i, c in enumerate(cits, 1):
        if (CLIPS / f"{c['id']}.mp4").exists():
            continue
        if limite and dt.datetime.now() >= limite:
            print("Heure limite atteinte : arrêt.", flush=True)
            break
        try:
            f = clip(c, ffmpeg)
            faits += 1
            print(f"[{i}/{len(cits)}] {c['id']} : {f.stat().st_size // 1024} Ko", flush=True)
        except Exception as exc:
            print(f"[{i}/{len(cits)}] {c['id']} : ERREUR {exc}", flush=True)
            if "429" in str(exc) or "not a bot" in str(exc):
                print("YouTube limite les requêtes : arrêt.", flush=True)
                break
        time.sleep(a.pause)
    marquer()
    total = sum(f.stat().st_size for f in CLIPS.glob("*.mp4"))
    print(f"{faits} clips faits, {len(list(CLIPS.glob('*.mp4')))} au total, {total // 1048576} Mo", flush=True)


if __name__ == "__main__":
    main()
