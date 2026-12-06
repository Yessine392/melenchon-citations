# Rapport : récupérer et transcrire tous les discours de Jean-Luc Mélenchon

*Recherche faite le 6 décembre 2026. Les prix et versions changent vite : à revérifier avant de lancer.*

## En bref

- **Recommandation** : un pipeline en 4 étapes, « inventaire → audio → transcription WhisperX → validation humaine », avec la vidéo affichée sur le site via le **lecteur YouTube officiel** (pas d'hébergement de vidéo chez nous).
- **Outil de téléchargement** : `yt-dlp` (audio seul), avec Deno installé et des pauses entre les requêtes.
- **Outil de transcription** : **WhisperX** (Whisper large-v3 + alignement mot à mot + diarisation pyannote), complété par une **reconnaissance de la voix de Mélenchon** pour ne garder que ses paroles. Alternative clé en main : l'API **Mistral Voxtral** (française, diarisation et horodatage mot à mot inclus).
- **Coût estimé pour ~1 000 à 2 000 h de discours** : de ~40 à ~100 $ (GPU loué ou API Groq) à ~200 à 450 $ (API Voxtral). Les sous-titres automatiques YouTube, eux, sont gratuits mais de qualité insuffisante pour des citations mot pour mot.
- **Juridique** : télécharger contrevient aux CGU YouTube (risque = blocage, pas pénal). Les courtes citations sourcées et les discours politiques publics sont couverts par l'article L122-5 du CPI. Le plus sûr : demander l'accord de l'équipe, et n'afficher la vidéo que via l'intégration officielle.

---

## 1. Où sont les discours ?

| Source | Contenu | Volume (déc. 2026) | Intérêt |
|---|---|---|---|
| **Chaîne YouTube officielle** [@JLMelenchon](https://www.youtube.com/@JLMelenchon) | Tout : meetings, conférences, médias, shorts | ~2 200 vidéos, 1,3 M abonnés | Source principale |
| ↳ Playlist [« Discours et meetings »](https://www.youtube.com/playlist?list=PLnAm9o_Xn_3DIOQdk_pb96lMZL4dWXsBt) | Discours et meetings, souvent 1 h 30 à 2 h 30 | 326 vidéos | **Cœur du corpus** |
| ↳ Playlist « Conférences » | Conférences (HEC, ESSEC, Sciences Po, Berlin…) | 74 vidéos | Très riche en formules |
| ↳ Playlist [« Au Parlement européen »](https://www.youtube.com/playlist?list=PLnAm9o_Xn_3DU-PS1cGkVoMthELDzFVRT) | Interventions de député européen (2009-2017) | quelques dizaines | Courtes, percutantes |
| **[melenchon.fr/videos](https://melenchon.fr/videos)** | Index par catégorie (Discours, Conférences, Rassemblements…) avec dates et lieux | — | Métadonnées propres (date, lieu, titre FR) |
| **Chaîne LCP – Assemblée nationale** | Discours filmés par LCP (ex. soir des législatives 2024) | — | Droits LCP : lien/intégration seulement |
| **Assemblée nationale (2017-2022)** | Comptes rendus officiels de ses interventions | — | Texte officiel gratuit : [NosDéputés.fr](https://data.regardscitoyens.org/nosdeputes.fr) (fichiers `ND15_interventions_hemicycle`), [data.assemblee-nationale.fr](https://data.assemblee-nationale.fr/), [DILA open data](https://www.data.gouv.fr/datasets/comptes-rendus-des-debats-de-l-assemblee-nationale) |
| **Parlement européen (2009-2017)** | Comptes rendus in extenso (CRE) | — | Texte officiel, vidéos sur le site du PE |
| Twitch, TikTok, Facebook | Doublons ou formats courts | — | Peu utile (doublons de YouTube) |
| Dailymotion / PeerTube | Copies non officielles | — | À éviter (droits incertains, doublons) |

> ⚠️ Les comptes rendus officiels « ne sont pas du mot à mot mais la transposition en langage écrit » (Assemblée nationale). Ils servent à vérifier, pas à remplacer la transcription de la vidéo.

**Périmètre recommandé pour commencer** : les playlists « Discours et meetings », « Conférences » et « Au Parlement européen » de la chaîne officielle, soit environ 400 vidéos et sans doute **600 à 900 heures** d'audio. Les émissions télé (LCI, TF1…) sont exclues : ce ne sont pas des discours, et les droits appartiennent aux chaînes.

## 2. Télécharger

### yt-dlp (recommandé)
- Version actuelle : **2026.11.23**. C'est l'outil de référence, open source et très maintenu.
- **Depuis fin 2025, il faut un runtime JavaScript** (Deno recommandé) + `yt-dlp-ejs` pour un support YouTube complet : `pip install -U "yt-dlp[default]"` puis installer Deno.
- **Limites YouTube documentées** : ~300 vidéos/heure sans compte, ~2 000 avec compte. Recommandation du wiki : 5 à 10 s de pause entre vidéos (`-t sleep`).
- Si YouTube bloque (« Sign in to confirm you're not a bot ») : plugin **[bgutil-ytdlp-pot-provider](https://github.com/Brainicism/bgutil-ytdlp-pot-provider)** (PO Token). Éviter les cookies d'un compte personnel : c'est alors le compte qui est exposé au blocage.
- **On télécharge uniquement l'audio** (quelques dizaines de Mo par heure), jamais la vidéo : le site utilisera le lecteur YouTube.

Commandes types :

```bash
# 1. Inventaire (aucun téléchargement) : liste des vidéos et métadonnées
yt-dlp --flat-playlist -J "https://www.youtube.com/playlist?list=PLnAm9o_Xn_3DIOQdk_pb96lMZL4dWXsBt" > data/catalogue_discours.json

# 2. Sous-titres auto YouTube uniquement (gratuit, rapide, pour une première recherche)
yt-dlp --skip-download --write-auto-subs --sub-langs fr --sub-format json3 -t sleep \
       --download-archive data/archive_subs.txt -o "subs/%(id)s.%(ext)s" URL_PLAYLIST

# 3. Audio seul pour la transcription
yt-dlp -f bestaudio -x --audio-format opus -t sleep \
       --download-archive data/archive_audio.txt -o "audio/%(id)s.%(ext)s" URL_PLAYLIST
```

### Sous-titres automatiques YouTube : utiles, mais pas suffisants
- Gratuits et rapides ([youtube-transcript-api](https://github.com/jdepoix/youtube-transcript-api) ou `yt-dlp --write-auto-subs`).
- Mais : **pas de ponctuation fiable, erreurs sur les noms propres, pas de distinction des orateurs**, horodatage par bloc de quelques secondes. Ils servent à repérer les passages, pas à publier une citation mot pour mot.

## 3. Transcrire

### Comparatif des moteurs open source (même modèle Whisper, implémentations différentes)

| Outil | Ce qu'il apporte | Vitesse GPU | Licence | Pour nous |
|---|---|---|---|---|
| openai/whisper | Référence | lente (~1×) | MIT | Non |
| **faster-whisper** 1.2.1 | 4× plus rapide, int8, VAD | ~5× à 45× temps réel (batch) | MIT | Moteur de base |
| **WhisperX** 3.8.6 | faster-whisper + **horodatage mot à mot** (alignement wav2vec2, précision < 100 ms) + **diarisation** pyannote | ~3× à 70× temps réel | BSD-2 | **Recommandé** |
| whisper.cpp 1.9.5 | Rapide sur Mac (Metal), sans Python | ~10-14× temps réel sur M2/M4 | MIT | Option si on tourne sur un Mac |

- **Modèle** : `large-v3` pour la qualité maximale en français, `large-v3-turbo` (2× plus rapide, un peu moins précis) si besoin de vitesse.
- **Horodatage mot à mot** : indispensable pour couper l'extrait vidéo pile sur la citation. Whisper seul se trompe de plusieurs secondes ; WhisperX corrige avec un modèle d'alignement français.
- **Diarisation (qui parle quand)** : pyannote `speaker-diarization-community-1` (modèle gratuit, accès Hugging Face à accepter). Elle donne « SPEAKER_00, SPEAKER_01… », pas des noms.
- **Isoler Mélenchon** : on crée une **empreinte vocale de référence** à partir de quelques minutes de sa voix, puis on compare chaque orateur détecté (embedding pyannote/ECAPA, similarité cosinus). Le projet [metavert-io/transcriptor](https://github.com/metavert-io/transcriptor) fait exactement cela avec Resemblyzer. Dans un meeting, cela écarte les autres orateurs (candidats locaux, présentateurs, questions du public).

### API payantes (si pas de GPU)

| Service | Prix | Français | Mot à mot | Diarisation | Coût pour 1 000 h |
|---|---|---|---|---|---|
| **Groq** whisper-large-v3-turbo | 0,04 $/h | oui | oui | non | ~40 $ |
| Groq whisper-large-v3 | 0,111 $/h | oui | oui | non | ~111 $ |
| **Mistral Voxtral Mini Transcribe 3** | 0,0035 $/min (0,21 $/h) | **excellent** (entreprise française) | oui | **oui** | ~210 $ |
| AssemblyAI Universal-2 / STT-3.7 | 0,15-0,21 $/h (+0,02 $/h diarisation) | oui | oui | oui | ~170-230 $ |
| OpenAI gpt-transcribe / gpt-4o-transcribe-diarize | 0,0045-0,006 $/min | oui | variable | oui (diarize) | ~270-360 $ |

### Faire tourner soi-même
- **GPU loué** (RunPod, Vast.ai… ~0,5 $/h pour une RTX A6000) : WhisperX à ~30× temps réel → 1 000 h d'audio ≈ 35 h de GPU ≈ **20 à 40 $**.
- **Ordinateur personnel** : possible avec un GPU NVIDIA ≥ 8 Go, ou un Mac Apple Silicon (whisper.cpp, sans diarisation intégrée). Compter plusieurs jours de calcul pour tout le corpus.

## 4. Outils et « skills » existants repérés sur GitHub

*Non testés. Ce sont de petits projets récents : à lire avant d'exécuter, et plutôt à utiliser comme inspiration.*

| Projet | Ce qu'il fait | Intérêt |
|---|---|---|
| [Eli-xir/ytbrain](https://github.com/Eli-xir/ytbrain) | Chaîne YouTube → base SQLite FTS5 consultable, réponses citées avec lien horodaté `&t=` ; CLI + serveur MCP | Très proche de notre « moteur de citations » |
| [drpwchen/ytscribe](https://github.com/drpwchen/ytscribe) | Toute une chaîne : sous-titres d'abord, faster-whisper en secours, sortie Markdown | Bon modèle de pipeline incrémental |
| [metavert-io/transcriptor](https://github.com/metavert-io/transcriptor) | Chaîne entière + diarisation pyannote + reconnaissance de voix Resemblyzer | Modèle pour isoler Mélenchon |
| [dlovecreator-arch/youtube-transcript-exporter](https://github.com/dlovecreator-arch/youtube-transcript-exporter) | Export JSONL par morceaux horodatés (`start_seconds`, `url_at_timestamp`) | Format de données réutilisable |
| [breakthrough-edu/youtube-transcript-ingestion](https://github.com/breakthrough-edu/youtube-transcript-ingestion) | **Skill Claude Code** : transcripts d'une chaîne, gestion du rate-limit | Skill prêt à l'emploi pour la phase sous-titres |
| [vlaloban/youtube-knowledge](https://github.com/vlaloban/youtube-knowledge) | **Skill** (format SKILL.md) : transcripts, captures d'écran, Whisper/Groq en secours | Skill polyvalent |
| [regardscitoyens/nosdeputes.fr](https://github.com/regardscitoyens/nosdeputes.fr) | API et dumps des interventions parlementaires | Textes officiels 2017-2022 |

## 5. Contraintes légales et CGU

1. **CGU YouTube (version du 9 janvier 2026)** : interdisent le téléchargement sauf fonction prévue par YouTube, autorisation écrite, ou exception prévue par la loi. Enfreindre les CGU relève du contrat (blocage d'IP ou de compte), pas du pénal.
2. **Droit d'auteur, art. L122-5 du CPI** : autorise les **courtes citations** avec nom de l'auteur et source (3° a), et la diffusion même intégrale « des discours destinés au public prononcés dans les assemblées politiques […] ainsi que dans les réunions publiques d'ordre politique » à titre d'information d'actualité (3° c). Notre site, qui publie des citations courtes, sourcées et horodatées, entre dans ce cadre.
3. **Vidéo** : utiliser **l'intégration officielle YouTube** (`youtube-nocookie.com/embed/ID?start=…&end=…`) de la chaîne officielle. On ne ré-héberge aucune vidéo. Les extraits filmés par des chaînes télé ou LCP restent à ces chaînes : lien ou intégration de leur vidéo seulement.
4. **RGPD** : le lecteur YouTube dépose des cookies ; il faut un bandeau de consentement ou un chargement du lecteur au clic.
5. **Audio téléchargé** : conservé en privé, uniquement pour la transcription, jamais redistribué ni versionné dans Git.
6. **Le plus simple et le plus sûr** : écrire à l'équipe de Jean-Luc Mélenchon / LFI pour présenter le projet. Ils peuvent donner leur accord, voire fournir les fichiers audio, ce qui évite tout blocage.
7. **Risque éditorial** : une citation fausse ou sortie de contexte d'un responsable politique peut poser un problème de réputation, voire de diffamation. D'où la validation humaine obligatoire.

## 6. Pipeline recommandé

```
┌──────────────┐   ┌──────────────────┐   ┌────────────────────────┐   ┌──────────────────────┐   ┌───────────┐
│ 1. Inventaire│ → │ 2. Audio seul    │ → │ 3. WhisperX large-v3   │ → │ 4. Extraction des    │ → │ 5. Site   │
│ yt-dlp -J    │   │ yt-dlp -x opus   │   │ + alignement mot à mot │   │ citations (IA)       │   │ embed     │
│ + melenchon.fr│  │ pauses, archive  │   │ + diarisation          │   │ + validation humaine │   │ start/end │
└──────────────┘   └──────────────────┘   │ + empreinte vocale JLM │   └──────────────────────┘   └───────────┘
                                          └────────────────────────┘
```

1. **Inventaire** : catalogue JSON de toutes les vidéos candidates (id, titre, date, durée, playlist), croisé avec melenchon.fr pour le lieu et la date exacts. Filtrer les doublons et les vidéos qui ne sont pas des discours.
2. **Pilote** : 10 discours variés (meeting en plein air, conférence, Parlement européen) pour comparer **WhisperX local** et **Voxtral** sur la précision et le coût, avant de lancer le reste.
3. **Transcription complète** du corpus validé. Sortie par discours : JSON avec chaque mot, son début/fin et l'orateur (Mélenchon ou non).
4. **Extraction des citations** : un modèle de langage (Claude) parcourt les passages de Mélenchon et propose des phrases courtes, autonomes et fortes, avec leurs horodatages. Puis **validation humaine** à l'écoute dans une petite interface (accepter / corriger / rejeter).
5. **Format d'une citation** (prévu) :

```json
{
  "id": "2026-11-11-la-souterraine-001",
  "texte": "…",
  "video_id": "xZoKroZbxbA",
  "debut": 1234.56,
  "fin": 1249.10,
  "discours": "Discours sur la paix",
  "lieu": "La Souterraine",
  "date": "2026-11-11",
  "theme": ["paix"],
  "valide_par": "…",
  "source_texte": "whisperx-large-v3"
}
```

## 7. Décisions à prendre

1. **Où tourner** : GPU loué (le moins cher, ~20-40 $), API Voxtral (le plus simple, ~200 $/1 000 h, diarisation incluse), ou ordinateur personnel ?
2. **Périmètre** : discours/meetings/conférences/Parlement seulement (recommandé), ou aussi des passages médias ?
3. **Contact** avec l'équipe de Mélenchon avant le téléchargement massif ?

Prochaine étape proposée : lancer l'**inventaire** (aucun téléchargement de média) et le **pilote sur 10 discours**, après accord.

## Sources principales

- yt-dlp : [README 2026.11.23](https://github.com/yt-dlp/yt-dlp/blob/2026.11.23/README.md), [wiki EJS](https://github.com/yt-dlp/yt-dlp/wiki/EJS), [PO Token Guide](https://github.com/yt-dlp/yt-dlp/wiki/PO-Token-Guide)
- Moteurs : [faster-whisper vs WhisperX vs whisper.cpp (nov. 2026)](https://eurokommerz.at/blog/faster-whisper-whisperx-whisper-cpp-compared/), [pyannote-audio](https://github.com/pyannote/pyannote-audio)
- Prix API : [AssemblyAI, comparatif au 17 nov. 2026](https://www.assemblyai.com/blog/speech-to-text-api-pricing), [LumeVoice, au 19 nov. 2026](https://lumevoice.com/blog/best-speech-to-text-api/), [OpenVoiceIndex](https://openvoiceindex.com/api-prices/)
- Droit : [Article L122-5 CPI – Légifrance](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000048603495/2026-11-21), paramètres d'intégration YouTube `start`/`end` ([référence](https://youtube.vi.ki/every-youtube-embed-parameter))
- Sources de discours : [chaîne YouTube officielle](https://www.youtube.com/@JLMelenchon), [melenchon.fr – Discours](https://melenchon.fr/categorie/videos/discours/), [Regards Citoyens – données](https://data.regardscitoyens.org/nosdeputes.fr)
