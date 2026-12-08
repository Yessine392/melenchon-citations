"use strict";
/* Lecteur d'extrait : un seul lecteur YouTube (API IFrame) créé à l'avance et gardé sur la page.
   - préchargement : dès qu'une citation s'affiche, son extrait est chargé et mis en mémoire tampon
     (lecture muette d'une fraction de seconde puis pause), donc « Voir l'extrait » démarre tout de suite ;
   - l'extrait s'arrête tout seul à sa fin (sauf si on choisit « Continuer la vidéo ») ;
   - barre de progression cliquable, « ↺ Revoir depuis le début », raccourci R ;
   - « ⬇ MP4 » télécharge le clip de l'extrait quand il a été généré (pipeline/clips.py).
   Si l'API YouTube ne se charge pas, on retombe sur une simple iframe. */
const Lecteur = (() => {
  const ETAT = { FIN: 0, LECTURE: 1, PAUSE: 2, TAMPON: 3, CALE: 5 };
  let api = null;          // promesse : l'API YouTube est prête
  let yt = null;           // le lecteur
  let pret = false;
  let c = null;            // citation chargée
  let ouvert = false;
  let libre = false;       // « Continuer la vidéo » : ne plus s'arrêter à la fin de l'extrait
  let chauffe = false;     // préchargement en cours (lecture muette)
  let minuteur = null;
  let garde = 0;           // après un saut, getCurrentTime() peut encore renvoyer l'ancienne position
  const econome = () => navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""));

  function chargerApi() {
    if (api) return api;
    api = new Promise((ok, ko) => {
      if (window.YT && YT.Player) return ok();
      const avant = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (avant) avant(); ok(); };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = ko;
      document.head.appendChild(s);
      setTimeout(() => ko(new Error("délai")), 12000);
    });
    return api;
  }

  function creer() {
    return chargerApi().then(() => new Promise((ok) => {
      if (yt) return ok();
      yt = new YT.Player("ytLecteur", {
        host: "https://www.youtube-nocookie.com",
        width: "100%", height: "100%",
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3, origin: location.origin },
        events: {
          onReady: () => { pret = true; ok(); },
          onStateChange: changement,
        },
      });
    }));
  }

  /* ---------- Préparer la citation affichée (préchargement) ---------- */
  function preparer(cit) {
    c = cit;
    libre = false;
    majBoutons();
    progression(0);
    if (ouvert) fermer();
    if (!pret) return;
    chauffe = !econome();
    if (chauffe) {
      yt.mute();
      yt.loadVideoById({ videoId: c.video, startSeconds: c.debut });
    } else {
      yt.cueVideoById({ videoId: c.video, startSeconds: c.debut });
    }
  }

  function changement(e) {
    if (chauffe && e.data === ETAT.LECTURE) {
      // assez de tampon pour démarrer sans attendre : pause, retour au début de l'extrait
      chauffe = false;
      yt.pauseVideo();
      sauter(c.debut);
      yt.unMute();
      if (ouvert) yt.playVideo();
    }
    if (chauffe) return;
    if (e.data === ETAT.LECTURE && c && !libre) {
      // lecture lancée depuis le lecteur YouTube lui-même (clic dans la vidéo) hors de l'extrait : on revient au début
      const t = yt.getCurrentTime();
      if (Date.now() > garde && (t >= c.fin || t < c.debut - 1)) sauter(c.debut);
      $("#video").classList.remove("termine");
    }
    if (e.data === ETAT.FIN && !libre) { progression(1); $("#video").classList.add("termine"); }
    const joue = e.data === ETAT.LECTURE || e.data === ETAT.TAMPON;
    $("#exPlay").textContent = joue ? "❚❚" : "▶";
    $("#exPlay").setAttribute("aria-label", joue ? "Pause" : "Lecture");
    if (joue) suivre(); else arreterSuivi();
  }

  /* ---------- Fin d'extrait et progression ---------- */
  function suivre() {
    if (minuteur) return;
    minuteur = setInterval(() => {
      if (!yt || !c) return;
      if (Date.now() < garde) return;
      const t = yt.getCurrentTime();
      if (!libre && t >= c.fin + 0.6) {
        yt.pauseVideo();
        progression(1);
        $("#video").classList.add("termine");
        return;
      }
      progression((t - c.debut) / Math.max(1, c.fin - c.debut));
    }, 200);
  }
  function arreterSuivi() { clearInterval(minuteur); minuteur = null; }
  function progression(p) {
    p = Math.max(0, Math.min(1, p || 0));
    $("#exBarre").style.setProperty("--p", p);
    $("#exBarre").setAttribute("aria-valuenow", Math.round(p * 100));
    if (c) {
      const duree = c.fin - c.debut;
      $("#exTemps").textContent = libre ? hms(Math.floor(yt && pret ? yt.getCurrentTime() : c.debut)) : `${Math.round(p * duree)} / ${duree} s`;
    }
  }

  /* ---------- Commandes ---------- */
  function sauter(t) { garde = Date.now() + 1200; yt.seekTo(t, true); }
  function jouer() {
    $("#video").classList.remove("termine");
    if (!pret) return;
    chauffe = false;
    yt.unMute();
    const t = yt.getCurrentTime();
    if (!libre && (t < c.debut - 1 || t >= c.fin)) sauter(c.debut);
    yt.playVideo();
  }
  function revoir() {
    if (!c) return;
    if (!ouvert) return ouvrir();
    $("#video").classList.remove("termine");
    if (secours) return iframeSecours(); // recharger l'iframe = repartir du début de l'extrait
    if (!pret) return;
    chauffe = false;
    libre = false;
    majBoutons();
    yt.unMute();
    sauter(c.debut);
    yt.playVideo();
    progression(0);
  }
  function basculer() {
    if (!pret) return;
    const s = yt.getPlayerState();
    if (s === ETAT.LECTURE || s === ETAT.TAMPON) yt.pauseVideo(); else jouer();
  }
  function continuer() {
    libre = true;
    majBoutons();
    $("#video").classList.remove("termine");
    if (pret) { yt.unMute(); yt.playVideo(); }
  }
  function chercher(e) {
    if (!pret || !c || libre) return;
    const r = $("#exBarre").getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    $("#video").classList.remove("termine");
    sauter(c.debut + p * (c.fin - c.debut));
    yt.unMute();
    yt.playVideo();
    progression(p);
  }

  function majBoutons() {
    if (!c) return;
    const mp4 = $("#exMp4");
    mp4.hidden = !c.clip;
    if (c.clip) { mp4.href = `/clips/${encodeURIComponent(c.id)}.mp4`; mp4.download = `melenchon-${c.id}.mp4`; }
    $("#exPartager").hidden = !(c.clip && partageFichiers);
    $("#exContinuer").hidden = libre;
    $("#exYt").href = `https://www.youtube.com/watch?v=${c.video}&t=${c.debut}s`;
    $("#video").classList.toggle("libre", libre);
  }

  /* ---------- Envoyer le clip MP4 (feuille de partage du téléphone) ---------- */
  const partageFichiers = !!(navigator.canShare && navigator.canShare({ files: [new File([""], "x.mp4", { type: "video/mp4" })] }));
  async function partagerVideo() {
    const cit = c;
    const b = $("#exPartager");
    b.disabled = true; b.textContent = "…";
    try {
      const blob = await fetch(`/clips/${encodeURIComponent(cit.id)}.mp4`).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); });
      const fichier = new File([blob], `melenchon-${cit.id}.mp4`, { type: "video/mp4" });
      await navigator.share({ files: [fichier], text: `« ${cit.texte} » — Jean-Luc Mélenchon
${location.origin}/c/${cit.id}` });
    } catch (e) {
      if (e.name !== "AbortError") toast("Partage impossible, utilise ⬇ MP4");
    } finally { b.disabled = false; b.textContent = "↗ Vidéo"; }
  }

  /* ---------- Ouvrir / fermer ---------- */
  let secours = false;     // l'API YouTube n'a pas pu se charger : simple iframe
  function iframeSecours() {
    secours = true;
    $("#ytLecteur").outerHTML = `<iframe id="ytLecteur" src="https://www.youtube-nocookie.com/embed/${c.video}?start=${c.debut}&end=${c.fin}&autoplay=1&rel=0&modestbranding=1&playsinline=1" title="Extrait : ${echappe(c.titre)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }

  function ouvrir() {
    if (!c) return;
    ouvert = true;
    const v = $("#video");
    v.classList.remove("replie", "termine");
    $("#voir").textContent = "✕ Fermer l'extrait";
    v.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (pret) return jouer();
    // API pas encore prête (ou bloquée) : on la charge, et sinon iframe simple
    creer().then(() => {
      if (!ouvert) return;
      chauffe = false;
      yt.unMute();
      yt.loadVideoById({ videoId: c.video, startSeconds: c.debut });
    })
      .catch(() => { if (ouvert) iframeSecours(); });
  }
  function fermer() {
    ouvert = false;
    if (pret) {
      const s = yt.getPlayerState();
      if (s === ETAT.LECTURE || s === ETAT.TAMPON) yt.pauseVideo();
    }
    $("#video").classList.add("replie");
    $("#voir").textContent = "▶ Voir l'extrait";
  }

  function brancher() {
    $("#exRevoir").onclick = revoir;
    $("#exRevoirEcran").onclick = revoir;
    $("#exPlay").onclick = basculer;
    $("#exContinuer").onclick = continuer;
    $("#exPartager").onclick = partagerVideo;
    $("#exBarre").onclick = chercher;
    $("#exBarre").onkeydown = (e) => {
      if (!pret || !c) return;
      const pas = e.key === "ArrowRight" ? 2 : e.key === "ArrowLeft" ? -2 : 0;
      if (pas) { e.preventDefault(); e.stopPropagation(); garde = Date.now() + 1200; yt.seekTo(Math.max(c.debut, Math.min(c.fin, yt.getCurrentTime() + pas)), true); }
    };
    // Préchargement : dès que le navigateur est au repos, ou au premier survol du bouton
    const precharger = () => creer().then(() => { if (c && !ouvert) preparer(c); }).catch(() => {});
    $("#voir").addEventListener("pointerenter", precharger, { once: true });
    $("#voir").addEventListener("touchstart", precharger, { once: true, passive: true });
    (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(precharger, { timeout: 3000 });
  }

  return {
    brancher, preparer, revoir,
    basculerAffichage() { ouvert ? fermer() : ouvrir(); },
    get ouvert() { return ouvert; },
    etat: () => (pret ? { etat: yt.getPlayerState(), t: yt.getCurrentTime(), tampon: yt.getVideoLoadedFraction(), video: (yt.getVideoData() || {}).video_id, chauffe } : { pret }),
  };
})();
window.Lecteur = Lecteur;
