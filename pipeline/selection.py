"""Construit site/citations.json à partir d'une sélection faite à la main.

Chaque choix = (id vidéo, seconde approximative de la phrase, texte nettoyé).
Le texte nettoyé reste fidèle à la transcription automatique : on retire seulement
les « euh », les répétitions et les marqueurs [acclamation], et on rétablit la ponctuation.
Les horodatages (début/fin de l'extrait) viennent de data/candidats.jsonl.

Usage : python pipeline/candidats.py && python pipeline/selection.py
"""
import json
import pathlib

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
            meta[vid] = {"titre": d["titre"], "date": d["date"]}
        c = min(cands.get(vid, []), key=lambda c: abs(c["debut"] - t), default=None)
        if c is None or abs(c["debut"] - t) > 3:
            raise SystemExit(f"Phrase introuvable : {vid} @ {t}")
        d = meta[vid]["date"]
        sortie.append({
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
