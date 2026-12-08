# Essai sur 10 discours (8 décembre 2026)

## Inventaire

`data/catalogue.json` : **439 vidéos uniques, 497 heures** (meetings : 328, conférences : 74, Parlement européen : 42). Récupéré depuis un PC personnel ; YouTube bloque les serveurs cloud.

## Sous-titres YouTube

- Les 10 vidéos ont des sous-titres **automatiques** (aucun manuel), récupérés sans blocage.
- **Bonne surprise** : ils sont ponctués (majuscules, points, virgules) et horodatés **mot par mot** (format json3). On peut donc caler un extrait à la seconde près sans transcription supplémentaire.
- **Défaut systématique** : le mot juste avant un « ? » ou un « ! » disparaît souvent. Exemples :
  - « parler de sa religion ou de sa couleur de ? » (il manque « peau »)
  - « Et nous serons capables de dire "À bas le !" » (le mot est perdu)
- Erreurs ponctuelles sur les noms propres (« Gentilly » pour Gentioux).
- Pas de séparation des orateurs.

**Conclusion** : les sous-titres suffisent pour repérer et caler les citations. Chaque citation doit être **vérifiée à l'écoute** avant publication ; on évite les phrases qui se terminent par ? ou !, ou on les retranscrit avec WhisperX.

## La playlist « Discours et meetings » n'est pas que des discours

Sur les 10 premières vidéos, deux ne sont pas des discours au sens strict :
- `RdLZf_OxP60` (carburants à 1,70 €) : conférence de presse, avec questions de journalistes.
- `abNC9fWHpyE` (L'enfance au cœur de la Nouvelle France) : table ronde, ton familier.

Il faudra **classer chaque vidéo** (meeting, discours, conférence de presse, table ronde) et décider ce qu'on garde.

## Outils ajoutés

- `pipeline/phrases.py` : regroupe les fragments de sous-titres en phrases horodatées (`data/phrases/`).
- `pipeline/caler.py` : retrouve le début et la fin exacts d'une citation dans le flux de mots.

## Premières citations candidates

14 citations, dans `data/citations_candidates.json`, statut `a_verifier`. Chacune a un lien d'extrait (`/embed/ID?start=…&end=…`) pour vérifier à l'écoute.

| Citation | Discours | Extrait |
|---|---|---|
| La nation française sera unie si son peuple est uni. | Maudite soit la guerre ! - Discours à Gentioux | [▶ 3:57](https://www.youtube.com/embed/ZdXVMq-_Cwk?start=237&end=242) |
| Gloire à la vie quand elle vient dans sa simplicité. | Maudite soit la guerre ! - Discours à Gentioux | [▶ 4:52](https://www.youtube.com/embed/ZdXVMq-_Cwk?start=292&end=297) |
| L'économie de guerre conduit directement à la guerre. | Maudite soit la guerre ! - Discours à Gentioux | [▶ 7:41](https://www.youtube.com/embed/ZdXVMq-_Cwk?start=461&end=465) |
| Seul le droit, le droit consenti, peut nous tirer d'affaire et nous tirer de la marche à la guerre. | Maudite soit la guerre ! - Discours à Gentioux | [▶ 9:22](https://www.youtube.com/embed/ZdXVMq-_Cwk?start=562&end=570) |
| Aimer sa patrie, ce n'est pas détester les autres. | Maudite soit la guerre ! - Discours à Gentioux | [▶ 11:13](https://www.youtube.com/embed/ZdXVMq-_Cwk?start=673&end=678) |
| Les Français ne s'imposent à personne. | Maudite soit la guerre ! - Discours à Gentioux | [▶ 12:00](https://www.youtube.com/embed/ZdXVMq-_Cwk?start=720&end=724) |
| Le racisme n'est pas un sentiment spontané dans le cœur d'un être humain. | Le racisme tue | [▶ 3:17](https://www.youtube.com/embed/SlX43tAq3jA?start=197&end=203) |
| C'est l'acte le plus humain, le plus important, se reconnaître dans l'autre. | Le racisme tue | [▶ 3:57](https://www.youtube.com/embed/SlX43tAq3jA?start=237&end=245) |
| Il a oublié l'humanité. Et quand il oublie l'humanité de l'autre, il oublie la sienne. | Le racisme tue | [▶ 7:03](https://www.youtube.com/embed/SlX43tAq3jA?start=423&end=430) |
| Ici, c'est la République française. Nous sommes tous égaux en droit. | Le racisme tue | [▶ 4:32](https://www.youtube.com/embed/SlX43tAq3jA?start=272&end=278) |
| Il y a eu des silences qui se sont terminés par des morts. | Le racisme tue | [▶ 10:13](https://www.youtube.com/embed/SlX43tAq3jA?start=613&end=619) |
| Nous ne devons pas regarder ailleurs. Chacun doit être confronté à sa responsabilité. | Le racisme tue | [▶ 13:12](https://www.youtube.com/embed/SlX43tAq3jA?start=792&end=800) |
| Il y a un retour du peuple français sur la scène de son histoire. | Face au racket, il faut bloquer les carburants à 1,70€ ! | [▶ 24:02](https://www.youtube.com/embed/RdLZf_OxP60?start=1442&end=1447) |
| Nous sommes un peuple remuant, rebelle et habitué | Face au racket, il faut bloquer les carburants à 1,70€ ! | [▶ 23:43](https://www.youtube.com/embed/RdLZf_OxP60?start=1423&end=1428) |
