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

  let partie = null;

  const eligibles = () => C.filter((c) => !/[…«»"]/.test(c.texte) && !/[!?]/.test(c.brut || "") && c.texte.split(" ").length <= 40);
  const lexique = () => [...new Set(eligibles().flatMap((c) => c.texte.split(" ").map(nu).filter(motOk).map((m) => m.toLowerCase())))];

  function question(c, lex) {
    const mots = c.texte.split(" ");
    const cands = mots.map((m, k) => [nu(m), k]).filter(([m]) => m && motOk(m));
    const forts = cands.filter(([m]) => FORTS.test(m));
    const liste = forts.length && Math.random() < .75 ? forts : cands;
    const [rep, k] = liste[Math.floor(Math.random() * liste.length)] || [];
    if (!rep) return null;
    const repL = sansAccent(rep);
    // Leurres plausibles : même terminaison (souvent même nature de mot), puis longueur proche.
    const fin = (m, n) => sansAccent(m).slice(-n);
    const proximite = (m) => (fin(m, 3) === fin(rep, 3) ? 0 : fin(m, 2) === fin(rep, 2) ? 1 : fin(m, 1) === fin(rep, 1) ? 2 : 3) * 10
      + Math.abs(m.length - rep.length) + Math.random() * 3;
    const proches = lex.filter((m) => sansAccent(m) !== repL && !c.texte.toLowerCase().includes(m))
      .map((m) => [proximite(m), m]).sort((a, b) => a[0] - b[0])
      .slice(0, 8).map(([, m]) => m).sort(() => Math.random() - .5).slice(0, 3);
    const cap = (m) => (/^\p{Lu}/u.test(rep) ? m[0].toUpperCase() + m.slice(1) : m);
    const choix = [rep, ...proches.map(cap)].sort(() => Math.random() - .5);
    return { c, k, rep, choix };
  }

  function nouvellePartie() {
    const lex = lexique();
    const pool = eligibles().sort(() => Math.random() - .5);
    const qs = [];
    for (const c of pool) { const q = question(c, lex); if (q && q.choix.length === 4) qs.push(q); if (qs.length === TOURS) break; }
    partie = { qs, n: 0, score: 0, serie: 0, repondu: false };
    afficherQuestion();
  }

  function score() {
    const record = +localStorage.getItem("jeuRecord") || 0;
    $("#jeuScore").innerHTML = `<span>Question ${Math.min(partie.n + 1, TOURS)}/${partie.qs.length}</span><span>Score ${partie.score}</span>` +
      (partie.serie > 1 ? `<span class="serie">Série ${partie.serie} 🔥</span>` : "") + (record ? `<span>Record ${record}/${TOURS}</span>` : "");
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

  function fin() {
    const s = partie.score, n = partie.qs.length;
    const record = Math.max(s, +localStorage.getItem("jeuRecord") || 0);
    localStorage.setItem("jeuRecord", record);
    const verdict = s === n ? "Tribun suprême. Le peuple t'acclame ! ✊" : s >= 8 ? "Excellent, camarade !" : s >= 5 ? "Pas mal ! Encore un meeting et c'est bon." : s >= 3 ? "Il va falloir réécouter quelques discours…" : "Aïe. Direction la section « Toutes » !";
    $("#jeuCarte").hidden = true; $("#jeuChoix").hidden = true; $("#jeuSuite").hidden = true;
    fermerExtrait();
    $("#jeuFin").innerHTML = `<div class="note">${s}/${n}</div><p class="verdict">${verdict}</p>` +
      `<div class="actions"><button class="btn principal" id="jeuRejouer">↻ Rejouer</button><button class="btn" id="jeuPartager">↗ Partager mon score</button></div>`;
    $("#jeuFin").hidden = false;
    score();
    if (s >= 8) feuDArtifice();
    $("#jeuRejouer").onclick = nouvellePartie;
    $("#jeuPartager").onclick = async () => {
      const texte = `J'ai fait ${s}/${n} au jeu du mot manquant de Tribun du jour ✊ Les citations de Mélenchon, tu les connais ?`;
      const url = `${location.origin}/#/jeu`;
      if (navigator.share) { try { await navigator.share({ title: "Tribun du jour", text: texte, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
      try { await navigator.clipboard.writeText(`${texte}\n${url}`); toast("Score copié ✊"); } catch { prompt("Copie :", `${texte}\n${url}`); }
    };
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
      if (!partie || (partie.n >= partie.qs.length && $("#jeuFin").hidden)) nouvellePartie();
    },
    eligibles,
  };
})();
window.Jeu = Jeu;
if (location.hash.startsWith("#/jeu") && C.length) Jeu.ouvrir();
