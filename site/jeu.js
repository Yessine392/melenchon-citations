"use strict";
/* Jeu « Le mot manquant » : un mot important disparaît de la citation, on le retrouve parmi 4.
   N'utilise que des citations sûres : sans coupe […], sans guillemets, et dont le texte brut des
   sous-titres ne contient ni « ! » ni « ? » (les sous-titres automatiques y perdent souvent le dernier mot). */
const Jeu = (() => {
  const TOURS = 10;
  const VIDES = new Set(("alors aussi autre autres avant avec avoir cette celle celui ceux comme dans depuis donc elles " +
    "encore entre être faire fait leurs leur même mêmes nous notre nôtre parce pendant peut plus pour quand quelque " +
    "rien sans selon seulement sont sous tous toute toutes tout très vous votre vôtre voilà ainsi après chaque " +
    "dont était étaient sera seront serait c'est qu'il qu'ils qu'elle d'un d'une l'on jamais toujours aucun " +
    "vraiment n'est n'a n'y quoi celles ceci cela puis enfin plutôt chose choses moins")
    .split(" "));
  const nu = (m) => m.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
  const sansAccent = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const motOk = (m) => m.length >= 5 && !VIDES.has(m.toLowerCase()) && !/['’]/.test(m) && !/^\p{Lu}/u.test(m) || FORTS.test(m);

  const DEFI = 5;
  let partie = null;

  /* Hasard reproductible : le défi du jour donne les mêmes questions à tout le monde. */
  function graine(texte) {
    let h = 2166136261;
    for (const ch of texte) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const melange = (liste, rnd) => { const a = [...liste]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const lire = (cle) => { try { return JSON.parse(localStorage.getItem(cle) || "null"); } catch (e) { return null; } };
  const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) {} };
  const veille = (jour) => new Date(Date.parse(jour + "T12:00:00Z") - 864e5).toISOString().slice(0, 10);
  const defiDuJour = () => { const d = lire("defi"); return d && d.jour === jourParis() ? d : null; };
  function serieDefi() {
    const s = lire("defiSerie");
    return s && (s.dernier === jourParis() || s.dernier === veille(jourParis())) ? s.n : 0;
  }

  const eligibles = () => C.filter((c) => !/[…«»"]/.test(c.texte) && !/[!?]/.test(c.brut || "") && c.texte.split(" ").length <= 40);
  const lexique = () => [...new Set(eligibles().flatMap((c) => c.texte.split(" ").map(nu).filter(motOk).map((m) => m.toLowerCase())))];

  function question(c, lex, rnd = Math.random) {
    const mots = c.texte.split(" ");
    const cands = mots.map((m, k) => [nu(m), k]).filter(([m]) => m && motOk(m));
    const forts = cands.filter(([m]) => FORTS.test(m));
    const liste = forts.length && rnd() < .75 ? forts : cands;
    const [rep, k] = liste[Math.floor(rnd() * liste.length)] || [];
    if (!rep) return null;
    const repL = sansAccent(rep);
    // Leurres plausibles : même terminaison (souvent même nature de mot), puis longueur proche.
    const fin = (m, n) => sansAccent(m).slice(-n);
    const proximite = (m) => (fin(m, 3) === fin(rep, 3) ? 0 : fin(m, 2) === fin(rep, 2) ? 1 : fin(m, 1) === fin(rep, 1) ? 2 : 3) * 10
      + Math.abs(m.length - rep.length) + rnd() * 3;
    const proches = lex.filter((m) => sansAccent(m) !== repL && !c.texte.toLowerCase().includes(m))
      .map((m) => [proximite(m), m]).sort((a, b) => a[0] - b[0])
      .slice(0, 8).map(([, m]) => m);
    const leurres = melange(proches, rnd).slice(0, 3);
    const cap = (m) => (/^\p{Lu}/u.test(rep) ? m[0].toUpperCase() + m.slice(1) : m);
    const choix = melange([rep, ...leurres.map(cap)], rnd);
    return { c, k, rep, choix };
  }

  function nouvellePartie(defi = false) {
    const lex = lexique();
    const rnd = defi ? graine("defi-" + jourParis()) : Math.random;
    const pool = melange(eligibles(), rnd), voulu = defi ? DEFI : TOURS;
    const qs = [];
    for (const c of pool) { const q = question(c, lex, rnd); if (q && q.choix.length === 4) qs.push(q); if (qs.length === voulu) break; }
    partie = { qs, n: 0, score: 0, serie: 0, repondu: false, defi, grille: [] };
    $("#jeuTitre").textContent = defi ? "Défi du jour" : "Le mot manquant";
    $("#jeuIntro").textContent = defi
      ? `${DEFI} mots manquants, les mêmes pour tout le monde aujourd'hui. Un seul essai : fais mieux que tes potes !`
      : `Un mot a disparu de la citation. Retrouve-le ! ${TOURS} questions, toutes tirées des discours.`;
    afficherQuestion();
  }

  function score() {
    const record = +localStorage.getItem("jeuRecord") || 0;
    const n = partie.qs.length;
    $("#jeuScore").innerHTML = (partie.defi ? `<span class="defi">🎯 Défi du jour</span>` : "") +
      `<span>Question ${Math.min(partie.n + 1, n)}/${n}</span><span>Score ${partie.score}</span>` +
      (partie.serie > 1 ? `<span class="serie">Série ${partie.serie} 🔥</span>` : "") +
      (!partie.defi && record ? `<span>Record ${record}/${TOURS}</span>` : "");
  }

  function texteAvecTrou(q, etat) {
    return q.c.texte.split(" ").map((m, k) => {
      if (k !== q.k) return echappe(m);
      const [avant, mot, apres] = [m.match(/^[^\p{L}]*/u)[0], nu(m), m.match(/[^\p{L}]*$/u)[0]];
      return `${echappe(avant)}<span class="trou${etat ? " " + etat : ""}">${echappe(etat ? mot : "_".repeat(Math.max(4, mot.length)))}</span>${echappe(apres)}`;
    }).join(" ");
  }

  function afficherQuestion() {
    const q = partie.qs[partie.n];
    partie.repondu = false;
    $("#jeuFin").hidden = true;
    $("#jeuCarte").hidden = false;
    $("#jeuSuite").hidden = true;
    $("#jeuSource").hidden = true;
    fermerExtrait();
    $("#jeuTexte").innerHTML = texteAvecTrou(q);
    $("#jeuChoix").hidden = false;
    $("#jeuChoix").innerHTML = q.choix.map((m, i) => `<button data-n="${i + 1}" data-m="${echappe(m)}">${echappe(m)}</button>`).join("");
    score();
  }

  function repondre(m) {
    if (partie.repondu) return;
    partie.repondu = true;
    const q = partie.qs[partie.n];
    const bon = sansAccent(m) === sansAccent(q.rep);
    if (bon) { partie.score++; partie.serie++; } else partie.serie = 0;
    partie.grille.push(bon ? 1 : 0);
    document.querySelectorAll("#jeuChoix button").forEach((b) => {
      b.disabled = true;
      if (sansAccent(b.dataset.m) === sansAccent(q.rep)) b.classList.add("bon");
      else if (b.dataset.m === m) b.classList.add("faux");
    });
    $("#jeuTexte").innerHTML = texteAvecTrou(q, bon ? "bon" : "faux");
    const carte = $("#jeuCarte");
    carte.classList.remove("secoue"); void carte.offsetWidth;
    if (bon) { if (partie.serie >= 3 || partie.n === partie.qs.length - 1) feuDArtifice(); }
    else carte.classList.add("secoue");
    const c = q.c;
    $("#jeuSource").innerHTML = `<span class="qui">Jean-Luc Mélenchon</span><a href="#/c/${encodeURIComponent(c.id)}">${echappe(c.titre)} · ${dateFr(c.date)}</a>`;
    $("#jeuSource").hidden = false;
    $("#jeuSuivant").textContent = partie.n + 1 < partie.qs.length ? "Suivante →" : "Voir mon score →";
    $("#jeuSuite").hidden = false;
    score();
    $("#jeuSuivant").focus({ preventScroll: true });
  }

  /* Extrait vidéo lu dans la page (iframe YouTube calée sur la citation) ; un nouveau clic le relance du début */
  function voirExtrait() {
    const c = partie.qs[partie.n].c;
    const ouvert = !$("#jeuVideo").hidden;
    $("#jeuEcran").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(c.video)}?start=${c.debut}&end=${c.fin + 1}&autoplay=1&playsinline=1&rel=0&modestbranding=1" title="Extrait : ${echappe(c.titre)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    $("#jeuVideo").hidden = false;
    $("#jeuVoir").textContent = "↺ Revoir l'extrait";
    if (!ouvert) $("#jeuVideo").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function fermerExtrait() {
    $("#jeuEcran").innerHTML = "";
    $("#jeuVideo").hidden = true;
    $("#jeuVoir").textContent = "▶ Voir l'extrait";
  }

  function suivant() {
    if (!partie.repondu) return;
    partie.n++;
    if (partie.n < partie.qs.length) return afficherQuestion();
    fin();
  }

  const carres = (g) => g.map((b) => (b ? "🟩" : "🟥")).join("");
  async function partagerTexte(texte, url) {
    if (navigator.share) { try { await navigator.share({ title: "Tribun du jour", text: texte, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(`${texte}\n${url}`); toast("Copié, colle-le où tu veux ✊"); } catch { prompt("Copie :", `${texte}\n${url}`); }
  }

  function fin() {
    const s = partie.score, n = partie.qs.length;
    $("#jeuCarte").hidden = true; $("#jeuChoix").hidden = true; $("#jeuSuite").hidden = true;
    fermerExtrait();
    if (partie.defi) {
      if (!defiDuJour()) {
        ecrire("defi", { jour: jourParis(), score: s, n, grille: partie.grille });
        const prec = lire("defiSerie");
        const k = prec && prec.dernier === veille(jourParis()) ? prec.n + 1 : 1;
        ecrire("defiSerie", { dernier: jourParis(), n: k });
      }
      if (s >= DEFI - 1) feuDArtifice();
      return ecranDefi(true);
    }
    const record = Math.max(s, +localStorage.getItem("jeuRecord") || 0);
    localStorage.setItem("jeuRecord", record);
    const verdict = s === n ? "Tribun suprême. Le peuple t'acclame ! ✊" : s >= 8 ? "Excellent, camarade !" : s >= 5 ? "Pas mal ! Encore un meeting et c'est bon." : s >= 3 ? "Il va falloir réécouter quelques discours…" : "Aïe. Direction la section « Toutes » !";
    $("#jeuFin").innerHTML = `<div class="note">${s}/${n}</div><p class="verdict">${verdict}</p>` +
      `<div class="actions"><button class="btn principal" id="jeuRejouer">↻ Rejouer</button><button class="btn" id="jeuPartager">↗ Partager mon score</button></div>`;
    $("#jeuFin").hidden = false;
    score();
    if (s >= 8) feuDArtifice();
    $("#jeuRejouer").onclick = () => nouvellePartie();
    $("#jeuPartager").onclick = () => partagerTexte(`J'ai fait ${s}/${n} au jeu du mot manquant de Tribun du jour ✊ Les citations de Mélenchon, tu les connais ?`, `${location.origin}/#/jeu`);
  }

  /* Résultat du défi du jour (juste après la partie, ou quand on revient plus tard dans la journée) */
  function ecranDefi(toutDeSuite) {
    const d = defiDuJour(), serie = serieDefi();
    const jour = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" }).format(new Date());
    const verdict = d.score === d.n ? "Sans faute. Le peuple t'acclame ! ✊" : d.score >= d.n - 1 ? "Presque parfait, camarade !" : d.score >= 3 ? "Pas mal ! Revanche demain." : "Aïe. Demain, ça ira mieux !";
    $("#jeuTitre").textContent = "Défi du jour";
    $("#jeuIntro").textContent = toutDeSuite ? "Ton résultat du jour :" : "Tu as déjà relevé le défi aujourd'hui. Le prochain arrive demain !";
    $("#jeuScore").innerHTML = serie ? `<span class="serie">🔥 ${serie} jour${serie > 1 ? "s" : ""} d'affilée</span>` : "";
    $("#jeuCarte").hidden = true; $("#jeuChoix").hidden = true; $("#jeuSuite").hidden = true;
    $("#jeuFin").innerHTML = `<div class="note">${d.score}/${d.n}</div><div class="carres" aria-label="${d.score} bonnes réponses sur ${d.n}">${carres(d.grille)}</div>` +
      `<p class="verdict">${verdict}</p><p class="prochain" id="prochain"></p>` +
      `<div class="actions"><button class="btn principal" id="jeuPartager">↗ Partager mon résultat</button><button class="btn" id="jeuLibre">🎲 Partie libre (${TOURS} questions)</button></div>`;
    $("#jeuFin").hidden = false;
    $("#jeuPartager").onclick = () => partagerTexte(`Tribun du jour · Défi du ${jour}\n${carres(d.grille)} ${d.score}/${d.n}${serie > 1 ? ` · 🔥 ${serie} jours` : ""}`, `${location.origin}/#/jeu`);
    $("#jeuLibre").onclick = () => nouvellePartie();
    compteARebours();
  }

  /* Temps restant avant minuit à Paris, c'est-à-dire avant le prochain défi */
  function compteARebours() {
    clearInterval(compteARebours.t);
    const maj = () => {
      const el = $("#prochain");
      if (!el || $("#jeuFin").hidden) return clearInterval(compteARebours.t);
      if (!defiDuJour()) { clearInterval(compteARebours.t); el.innerHTML = `<button class="btn principal" id="jeuNouveau">🎯 Le nouveau défi est prêt !</button>`; $("#jeuNouveau").onclick = () => nouvellePartie(true); return; }
      const p = Object.fromEntries(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" })
        .formatToParts(new Date()).map((x) => [x.type, +x.value]));
      const reste = 86400 - (p.hour * 3600 + p.minute * 60 + p.second);
      const h = Math.floor(reste / 3600), m = Math.floor(reste % 3600 / 60);
      el.textContent = `Prochain défi dans ${h ? h + " h " : ""}${h ? String(m).padStart(2, "0") : m} min`;
    };
    maj();
    compteARebours.t = setInterval(maj, 20000);
  }

  function brancher() {
    $("#jeuChoix").onclick = (e) => { const b = e.target.closest("button[data-m]"); if (b) repondre(b.dataset.m); };
    $("#jeuSuivant").onclick = suivant;
    $("#jeuVoir").onclick = voirExtrait;
    document.addEventListener("keydown", (e) => {
      if ($("#vueJeu").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[1-4]$/.test(e.key) && partie && !partie.repondu && !$("#jeuChoix").hidden) {
        const b = document.querySelectorAll("#jeuChoix button")[+e.key - 1]; if (b) repondre(b.dataset.m);
      } else if (e.key === "Enter" && partie && partie.repondu && $("#jeuFin").hidden) { e.preventDefault(); suivant(); }
    });
  }

  let branche = false;
  return {
    ouvrir() {
      if (!branche) { brancher(); branche = true; }
      document.title = "Le mot manquant — Tribun du jour";
      if (partie && !(partie.defi && defiDuJour() && partie.n >= partie.qs.length)) return;
      if (!defiDuJour()) nouvellePartie(true);
      else ecranDefi(false);
    },
    defiFait: () => !!defiDuJour(),
    eligibles,
  };
})();
window.Jeu = Jeu;
if (location.hash.startsWith("#/jeu") && C.length) Jeu.ouvrir();
/* Si jeu.js arrive après le premier affichage, on règle quand même l'encart du défi sur la page du jour */
if (C.length && /^(#\/jour|#?\/?)$/.test(location.hash)) $("#defiCta").hidden = Jeu.defiFait();
