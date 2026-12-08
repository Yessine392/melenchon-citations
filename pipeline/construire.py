"""Reconstruit tout le site : candidats -> sélection -> calendrier -> aperçus de partage.

Usage : python pipeline/construire.py
"""
import runpy
import sys
import pathlib

ICI = pathlib.Path(__file__).resolve().parent
for etape, args in [("candidats", ["--min", "7"]), ("selection", []), ("calendrier", []), ("partage", [])]:
    sys.argv = [etape, *args]
    runpy.run_path(str(ICI / f"{etape}.py"), run_name="__main__")
