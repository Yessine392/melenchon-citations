"""Construit site/citations.json à partir d'une sélection faite à la main.

Chaque choix = (id vidéo, seconde approximative de la phrase, texte nettoyé).
Le texte nettoyé reste fidèle à la transcription automatique : on retire seulement
les « euh », les répétitions et les marqueurs [acclamation], et on rétablit la ponctuation.
Les horodatages (début/fin de l'extrait) viennent de data/candidats.jsonl.

Usage : python pipeline/candidats.py && python pipeline/selection.py
"""
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from candidats import phrases  # noqa: E402

THEMES = {
    "Peuple": r"peuple|populaire|gens",
    "République": r"républi|démocrat|référendum|constitution|liberté, égalité|pouvoir",
    "Paix et guerre": r"guerre|paix|otan|envahi|armes|militaire",
    "Égalité et racisme": r"racis|égal|xénophob|mélang|couleur|religion",
    "Riches et pauvres": r"riche|pauvre|argent|capital|actionnaire|patron|sacrifice|impôt",
    "France": r"france|français|patrie|nation",
    "Monde": r"monde|humanité|international|langue|kanak|planète",
    "Lutte": r"lutte|résist|révolution|insoumis|combat|mouvement|dégagiste",
}

RACINE = pathlib.Path(__file__).resolve().parent.parent
CANDIDATS = RACINE / "data" / "candidats.jsonl"
TRANSCRIPTS = RACINE / "data" / "transcripts"
SORTIE = RACINE / "site" / "citations.json"

CHOIX = [
    ("80bBtk2lTiI", 2438, "Ne laissez jamais dire que la France manque d'argent."),
    ("80bBtk2lTiI", 4403, "Mesdames, messieurs, camarades, ne vous laissez jamais aller au désespoir sur votre patrie."),
    ("80bBtk2lTiI", 4561, "Ici, il existe une gauche radicale qui pense que la première valeur d'un peuple, c'est lui-même, c'est sa démocratie, c'est sa République."),
    ("80bBtk2lTiI", 4476, "Nous les avons tous vaincus parce que, dans cette phase, nous incarnons la liberté, l'égalité, la fraternité, la fin des privilèges."),
    ("eoUZOlUtZeE", 900, "Nous sommes ici tels que nous le sommes par la pensée et par le cœur : Français bien sûr, peuple de France bien sûr, mais citoyens du monde."),
    ("eoUZOlUtZeE", 1243, "Il faut toujours qu'il y ait des hommes, des femmes qui s'avancent, qui les premiers résistent et disent non, parce qu'alors c'est sur eux que tous les autres s'appuient pour aller plus loin."),
    ("eoUZOlUtZeE", 1679, "Étant semblables par nos besoins, nous sommes égaux en droit."),
    ("eoUZOlUtZeE", 3019, "Tout le monde sait ça, sauf quelques brutes qui n'ont jamais vu la mer."),
    ("eoUZOlUtZeE", 4033, "Ils sont là toujours pour prendre la défense des riches. Seuls quelques naïfs et des imbéciles peuvent les croire quand ils disent qu'ils sont du peuple."),
    ("eoUZOlUtZeE", 4371, "Nous ne pouvons être Français que parce que nous adhérons à la devise de notre République, qui est liberté, égalité, fraternité, que nous pouvons mettre en partage avec l'humanité tout entière."),
    ("eoUZOlUtZeE", 4656, "De ce peuple, j'en suis certain, une nouvelle fois va jaillir l'immense étincelle de l'esprit, du goût de vivre, qui va nous rassembler."),
    ("G_SLHQgnbGk", 4409, "Personne ne nous a jamais parlé comme ça dans l'histoire politique de France, comme l'a fait Macron en disant que nous étions des gens de rien, alors qu'avant on nous disait gens de peu."),
    ("G_SLHQgnbGk", 4934, "Il vous faut un pouvoir qui voit clair, qui prend des décisions, qui les applique, qui n'a pas peur, qui n'a peur de personne, et surtout pas de ceux qui vont finir par couler le monde dans lequel on vit."),
    ("G_SLHQgnbGk", 5727, "Ce n'est pas vrai qu'il n'y a pas de solution autre que de faire des sacrifices, parce que c'est toujours vous qui les faites et c'est jamais eux."),
    ("G_SLHQgnbGk", 6412, "Quelle que soit sa classe sociale, quelle que soit son adresse, […] quel que soit son genre, quelle que soit sa religion, quelle que soit sa couleur de peau : vive l'école publique !"),
    ("G_SLHQgnbGk", 7265, "Nous allons guérir le pays à coups de démocratie : à la place de l'autorité absolue, le pouvoir populaire."),
    ("mcI40Nu7k94", 64, "Ce qui compte, c'est la résistance, c'est la volonté de changer, c'est la volonté de modifier la règle du jeu de ce monde."),
    ("mcI40Nu7k94", 243, "Nous, les Français, qui avons payé par deux siècles et demi de guerres de religion, nous devons affirmer que plus jamais sur le sol de notre patrie il n'y aura de guerre de religion."),
    ("mcI40Nu7k94", 1060, "Il faut que nous tous, le peuple en France, nous puissions profiter de la vie sans avoir à craindre […] l'inexorable cancer, les deuils qui vont avec, le diabète et les autres maladies, qui sont toutes des maladies politiques."),
    ("mcI40Nu7k94", 1688, "Ils n'ont pas compris que ce peuple est plus éduqué qu'il ne l'a jamais été de toute son histoire, qu'il sait lire, écrire, compter."),
    ("N406os8VSkE", 18, "Cette magie obscurantiste n'a jamais fonctionné que pour produire un seul résultat : accumuler toujours davantage d'un côté et dépouiller toujours davantage de l'autre."),
    ("oixGs6UFZoA", 4294, "La politique révolutionnaire et collectiviste vise à ce que le capital financier n'ait plus le pouvoir sur les États, les peuples et les nations."),
    ("PfNNlBhukBk", 1059, "De même que vous arrivez toujours à trouver des ouvriers et des ouvrières moins chers, nous, on trouvera des patrons moins chers et qui distribuent moins d'argent aux actionnaires."),
    ("pP8SV-O7kwo", 1496, "Pas la guerre : la paix. L'organiser, savoir la faire vivre."),
    ("pP8SV-O7kwo", 1890, "Quand on a un président de la République qui ne respecte pas le résultat des élections, ce n'est plus une démocratie ni un état de droit."),
    ("sBvVfHxcJp4", 2209, "Nous n'aurons jamais qu'un seul intérêt : celui de l'humanité."),
    ("sBvVfHxcJp4", 2595, "La France est et reste plus riche qu'elle ne l'a jamais été."),
    ("sBvVfHxcJp4", 3942, "Il faut que le peuple français apprenne, apprenne, apprenne encore."),
    ("sBvVfHxcJp4", 4528, "Il faut que les petits patrons soient mieux représentés, parce que ceux-là, ils ne parlent pas de s'enfuir de France."),
    ("sBvVfHxcJp4", 5585, "Nous allons fonder la 6e République, celle du pouvoir populaire, avec le référendum citoyen et le référendum révocatoire."),
    ("SlX43tAq3jA", 322, "Dans la nouvelle France, nous ne voudrons plus jamais entendre parler d'un raciste où que ce soit dans une fonction d'autorité."),
    ("UnqRe3RVYtY", 443, "Le sujet central de la démocratie sera le peuple."),
    ("UnqRe3RVYtY", 789, "Que ça plaise ou non aux racistes et aux xénophobes, nous sommes des peuples dorénavant très mélangés."),
    ("UnqRe3RVYtY", 2064, "Le Monde lui-même dit que je suis partagé entre ma quête de respectabilité et mon sentiment d'union avec les luttes. Pauvres gens, comme je vous plains."),
    ("UnqRe3RVYtY", 2253, "À chaque fois on me dit : « Alors vous voulez récupérer le mouvement ? » Et à chaque fois je réponds : pas du tout, on a l'intention de se faire récupérer par le mouvement."),
    ("UnqRe3RVYtY", 3774, "Ce n'est pas seulement la France qui est en impasse, c'est le monde entier, et l'ère néolibérale qui se finit en trébuchant, en cahotant."),
    ("vPZdCClg92c", 6659, "Il faut regarder et répondre au grand défi de notre époque, et pour cela il faut les identifier, les nommer : appeler génocide un génocide, et pas tortiller."),
    ("vPZdCClg92c", 7995, "Oui, nous pensons, nous les insoumis, que le capitalisme est dangereux pour la vie sur cette planète, mais nous ne demandons à personne d'être d'accord avec nous sur ce point pour voter avec nous."),
    ("vPZdCClg92c", 8507, "Cette nouvelle France, elle s'avance avec fierté, et je lui demande de ne jamais baisser les yeux."),
    ("vPZdCClg92c", 8865, "C'est l'ère de l'égalité en dignité de tous les êtres humains, quelle que soit leur condition sociale."),
    ("xZoKroZbxbA", 2542, "La dernière fois qu'il y a eu des gros malins qui se sont risqués à vouloir résister à tout le monde, ils se sont mangé Mai 68."),
    ("xZoKroZbxbA", 2935, "Il faut enrichir les plus pauvres pour qu'on soit tous plus riches."),
    ("xZoKroZbxbA", 4383, "La France est forte quand son peuple est uni."),
    ("xZoKroZbxbA", 4735, "Nous sortirons du commandement de l'OTAN, car nous n'avons rien à faire dans les guerres américaines."),
    ("xZoKroZbxbA", 5332, "La France, c'est un projet politique, ça n'a jamais été quelque chose d'autre."),
    ("ZdXVMq-_Cwk", 192, "10 millions de morts dans le monde. Maudite soit la guerre."),
    ("ZdXVMq-_Cwk", 414, "Voilà comment la France est grande, voilà comment son peuple est fort : être les partisans de la paix."),
    ("ZdXVMq-_Cwk", 591, "Liberté, égalité, fraternité : voilà notre message universel à nous, notre langue de paix, de justice."),
    ("9MxbK3UKLAM", 801, "En France, on a l'habitude de dire une bêtise qui se porte très bien dans le beau monde : il faut d'abord produire avant de distribuer."),
    # --- Ajout du 8 décembre : 48 nouveaux discours ---
    ("-udVtPMgeHk", 607, "Gloire à la lutte : seule la lutte fait vivre et tient debout."),
    ("-udVtPMgeHk", 433, "Le peuple français, le voici, il est devant vous."),
    ("3wEX-7q9l5o", 325, "La révolution n'est pas un processus aveugle d'agitation."),
    ("7l-OzKOGhwA", 65, "À jamais est indépassable la formule d'après laquelle il n'y a pas de forme plus élevée du bonheur que de comprendre ce qui se passe pour pouvoir y trouver sa place."),
    ("7l-OzKOGhwA", 235, "Notre tâche, celle de notre génération politique, est d'éviter qu'il y ait besoin d'une guerre mondiale pour construire le nouvel ordre géopolitique."),
    ("GWtpqIVyqo8", 2124, "En démocratie, et quand on est vraiment démocrate, il ne faut pas seulement être capable de respecter la victoire, il faut aussi être capable d'accepter de perdre."),
    ("GWtpqIVyqo8", 266, "Oui, la France est entrée dans une nouvelle saison dégagiste."),
    ("Hi1A5E2mqH8", 2951, "Rappelez-vous qu'être Français, ce n'est rien d'autre que de proclamer pour soi-même et pour les autres : liberté, égalité, fraternité."),
    ("Hi1A5E2mqH8", 5909, "Ceux qui préparent la guerre n'auront pas la paix."),
    ("Hi1A5E2mqH8", 6161, "La paix est une méthode politique, celle du non-alignement."),
    ("Hi1A5E2mqH8", 4899, "Le peuple kanak, dans le dictionnaire de 1953, il était écrit « peuple en voie de disparition ». Il est toujours là."),
    ("KWpGgsROkPk", 3345, "Quand vous préparez la guerre, vous avez la guerre, vous n'avez pas la paix."),
    ("Uk3Pj2i0vIY", 554, "La crise de ce monde est l'opportunité d'en inventer un plus beau, un meilleur, ouvert à l'humanité."),
    ("Uk3Pj2i0vIY", 4623, "Leur monde est fini, un autre monde est né, il faut lui donner le pouvoir."),
    ("Uk3Pj2i0vIY", 3682, "L'émancipation du peuple sera l'œuvre du peuple lui-même."),
    ("VYi3oSnUrn0", 702, "L'obéissance ne se suffit jamais à elle-même comme motif d'action."),
    ("YjwTugNGLaQ", 385, "La langue est à ceux qui la parlent."),
    ("YjwTugNGLaQ", 318, "La vérité, c'est que la langue française n'appartient plus à la France et aux Français depuis fort longtemps."),
    ("YjwTugNGLaQ", 1236, "Les vainqueurs par les armes ne sont pas vainqueurs longtemps, et ne le sont jamais définitivement."),
    ("avBMMTBAYwQ", 245, "Personne n'a le droit d'envahir son voisin pour faire régler les problèmes."),
    ("avBMMTBAYwQ", 520, "Un devoir de résistance acharnée s'impose à nous tous, dans toutes les circonstances."),
    ("fqcZOo4JJhA", 126, "Il ne faut jamais dire une liste si vous ne l'avez pas écrite sur votre table, parce qu'au dernier moment, vous oubliez le nom de votre mère."),
    ("fqcZOo4JJhA", 484, "Le peuple français ne sera jamais un peuple raciste."),
    ("g_n9ZbaceEA", 4237, "Leur erreur, c'est toujours la même : c'est de prendre les gens pour des imbéciles."),
    ("p4T6m8yj0bw", 2699, "La France est un grand peuple mêlé de toutes sortes, et nous sommes heureux comme ça."),
    ("p4T6m8yj0bw", 4058, "Cette constitution politique, elle tient en trois mots qu'on peut partager avec l'humanité : liberté, égalité, fraternité."),
    ("tu_ztOwoojQ", 304, "Élevez votre regard et comprenez que la France n'est pas une puissance moyenne, parce que la moyenne de 196 nations du monde, ce n'est pas la 7e, c'est la 93e, mes amis."),
    ("tu_ztOwoojQ", 1324, "Depuis quand y a-t-il des riches sans qu'il y ait des pauvres ?"),
    ("tu_ztOwoojQ", 2224, "La seule chose qui est au-dessus de nos moyens, c'est nos capitalistes qui n'investissent pas 1 € en France et qui vivent aux dépens du peuple français."),
    ("uSjGIGpJxE8", 87, "Le racisme, c'est un luxe pour les riches."),
    ("uSjGIGpJxE8", 232, "C'est la ville des rois morts et du peuple vivant."),
    ("vj0nzZttl80", 58, "Les problèmes et leurs solutions appartiennent au peuple qui, dans chaque pays, en est le seul maître."),
    ("zGVTGnzGBMc", 1449, "Il faut toujours nous rappeler de ne jamais confondre les gouvernements et les peuples."),
    ("zGVTGnzGBMc", 3290, "Un régime théocratique est toujours un danger pour le reste de l'humanité."),
    ("Yc46p2zQZxY", 828, "Qu'on ne s'y trompe pas, puissants de la terre : la résignation n'a toujours pas domestiqué notre peuple."),
    ("Yc46p2zQZxY", 169, "La France vit désormais tout entière dans une même civilisation urbaine."),
    ("fl10wIW1Mi8", 3924, "La France est son peuple, et son peuple ne veut pas coloniser la Kanaky."),
    ("mAqSImdoNus", 2584, "Je viens vous parler de paix, mais je ne me présente pas devant vous avec des états d'âme : avec des états de service."),
    ("mAqSImdoNus", 2912, "La guerre ne résout rien, jamais."),
    ("MJSjtM8p4R0", 5085, "Si la France est gouvernée par les insoumis, l'histoire du monde change."),
    ("WubxEpIF04Q", 4452, "Nous sommes toujours, le premier jour et le dernier, du côté de ceux qui résistent à l'oppression."),
    ("oiTzU8-XyLE", 4001, "Le peuple français sait qu'il est le peuple de la liberté aux yeux du monde, même quand nous n'en sommes pas dignes."),
    ("9rvQhMbLY-o", 1782, "Si la France le fait, alors le monde change, parce que nous sommes un grand peuple."),
]


def main():
    cands = {}
    for l in CANDIDATS.open(encoding="utf-8"):
        c = json.loads(l)
        cands.setdefault(c["id"], []).append(c)
    meta = {}
    sortie = []
    for vid, t, texte in CHOIX:
        if vid not in meta:
            d = json.loads((TRANSCRIPTS / f"{vid}.json").read_text(encoding="utf-8"))
            meta[vid] = {"titre": d["titre"], "date": d["date"], "phrases": list(phrases(d))}
        c = min(cands.get(vid, []), key=lambda c: abs(c["debut"] - t), default=None)
        if c is None or abs(c["debut"] - t) > 3:
            raise SystemExit(f"Phrase introuvable : {vid} @ {t}")
        d = meta[vid]["date"]
        ph = meta[vid]["phrases"]
        k = min(range(len(ph)), key=lambda j: abs(ph[j][0] - c["debut"]))
        nettoie = lambda t: re.sub(r"\s*\[[^\]]*\]\s*", " ", t).strip()
        themes = [n for n, rx in THEMES.items() if re.search(rx, texte, re.I)] or ["Divers"]
        sortie.append({
            "id": f"{vid}-{int(c['debut'])}",
            "themes": themes,
            "avant": nettoie(ph[k - 1][2]) if k > 0 else "",
            "apres": nettoie(ph[k + 1][2]) if k + 1 < len(ph) else "",
            "texte": texte,
            "brut": c["texte"],
            "video": vid,
            "debut": max(0, int(c["debut"]) - 2),
            "fin": int(c["fin"]) + 2,
            "titre": meta[vid]["titre"],
            "date": f"{d[:4]}-{d[4:6]}-{d[6:]}",
        })
    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    SORTIE.write_text(json.dumps(sortie, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(sortie)} citations, {len(meta)} discours -> {SORTIE}")


if __name__ == "__main__":
    main()
