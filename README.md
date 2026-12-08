# Mélenchon Citations

Un site ultra moderne de citations de Jean-Luc Mélenchon, **uniquement issues de ses discours**, chacune reliée à l'extrait vidéo où il la prononce.

## Vision du produit

| Fonction | Description |
|---|---|
| **Citation du jour** | Une citation mise en avant chaque jour (même citation pour tous les visiteurs ce jour-là). |
| **Citation au hasard** | Un onglet qui tire une citation aléatoire à chaque clic. |
| **Extrait vidéo** | Quand c'est possible, la vidéo démarre et s'arrête exactement sur la citation (lecteur YouTube intégré avec `start` / `end`). |
| **Source vérifiable** | Chaque citation indique le discours, le lieu, la date et un lien vers la vidéo complète à l'instant exact. |

### Règles éditoriales

- **Seulement des discours** : meetings, conférences, interventions au Parlement (Assemblée nationale, Parlement européen, Sénat), discours publics. Pas de tweets, pas de livres, pas de citations « attribuées » sans source.
- **Mot pour mot** : le texte affiché correspond à ce qui est dit dans la vidéo (vérifié à l'écoute avant publication).
- **Sourcé et horodaté** : aucune citation sans vidéo ou sans compte rendu officiel.
- **Pas de sortie de contexte** : chaque citation est relue par un humain avant d'être publiée.

## État du projet

1. ✅ Vision consignée (ce fichier) et discussion d'origine : [`docs/discussion.md`](docs/discussion.md)
2. ✅ Recherche sur les outils de téléchargement et de transcription : [`docs/rapport-outils-transcription.md`](docs/rapport-outils-transcription.md)
3. ⏳ Constitution de la base de discours (en attente de validation de la méthode)
4. ⏳ Extraction et validation des citations
5. ⏳ Développement du site

## Structure prévue

```
docs/        rapport, décisions, discussion
pipeline/    scripts d'inventaire, téléchargement audio, transcription, extraction (à venir)
data/        catalogue des vidéos et citations validées (JSON) ; l'audio n'est pas versionné
site/        le site web (à venir)
```

## Lancer le pipeline (étape sous-titres)

YouTube bloque les serveurs cloud : ces scripts se lancent depuis un ordinateur personnel (Windows, Mac ou Linux, Python 3.11+).

```bash
pip install -r pipeline/requirements.txt
python pipeline/inventaire.py            # -> data/catalogue.json (aucun téléchargement de média)
python pipeline/sous_titres.py --premiers 10   # -> data/transcripts/<id>.json et .txt
```

## Le site

En ligne : https://tribun-du-jour.vercel.app. Code dans `site/`.

- **Citation du jour** : fixée à l'avance dans `site/calendrier.json` (jours passés jamais modifiés = historique). Priorité aux discours les plus récents, jamais le même discours deux jours de suite.
- **Historique**, **thèmes**, **favoris** (dans le navigateur), **contexte** (phrase avant / après), **mode mème**.
- **Aperçus de partage** : `site/c/<id>.html` + image `site/og/<id>.jpg`, pour que WhatsApp, X, etc. affichent la citation.

Ajouter des citations : les mettre dans `CHOIX` (`pipeline/selection.py`), puis `python pipeline/construire.py`, puis redéployer.
