"""Génère site/index.html à partir de data/citations_candidates.json et du gabarit."""
import json
import pathlib

R = pathlib.Path(__file__).resolve().parent.parent
cit = json.loads((R / "data" / "citations_candidates.json").read_text(encoding="utf-8"))
data = [{"t": c["texte"], "v": c["video_id"], "s": int(c["debut"]), "e": int(c["fin"]) + 1,
         "d": c["discours"], "th": c["theme"]} for c in cit if c.get("statut") != "rejetee"]
html = (R / "pipeline" / "site_template.html").read_text(encoding="utf-8")
out = html.replace("__DATA__", json.dumps(data, ensure_ascii=False).replace("</", "<\\/"))
(R / "site").mkdir(exist_ok=True)
(R / "site" / "index.html").write_text(out, encoding="utf-8")
print(f"{len(data)} citations -> site/index.html")
