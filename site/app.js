"use strict";
const $ = (s) => document.querySelector(s);
const FORTS = /^(peuple|république|révolution|paix|guerre|liberté|égalité|fraternité|riches?|pauvres|jamais|humanité|démocratie|france|patrie|dignité|résistance)$/i;
const STICKERS = ["LE PEUPLE 🔥", "C'EST NON", "✊", "PAF !", "INSOUMIS", "BRUH", "🔥🔥🔥", "RÉVOLUTION", "OUI !", "BOUM", "📢", "CHEH"];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

let C = [];
let CAL = {};
let courant = -1;
let theme = "Toutes";
let favoris = new Set();
try { favoris = new Set(JSON.parse(localStorage.getItem("favoris") || "[]")); } catch (e) {}
const sauverFavoris = () => { try { localStorage.setItem("favoris", JSON.stringify([...favoris])); } catch (e) {} };
const jourParis = (d = new Date()) => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(d);
const parId = (id) => C.findIndex((c) => c.id === id);
function trouve(n) {
  if (!n) return -1;
  const i = parId(decodeURIComponent(n));
  if (i > -1) return i;
  const k = parseInt(n, 10);
  return String(k) === n && k >= 1 && k <= C.length ? k - 1 : -1;
}
let modeMeme = localStorage.getItem("meme") === "1";

const dateFr = (iso) => { const [a, m, j] = iso.split("-"); return `${+j} ${MOIS[m - 1]} ${a}`; };
const hms = (s) => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" : "") + String(m).padStart(h ? 2 : 1, "0") + ":" + String(x).padStart(2, "0"); };
const echappe = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ytLien = (c) => `https://www.youtube.com/watch?v=${c.video}&t=${c.debut}s`;

function indexDuJour() {
  const jour = jourParis();
  const i = parId(CAL[jour]);
  if (i > -1) return i;
  let h = 2166136261;
  for (const ch of jour) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) % C.length;
}
function auHasard() {
  let i; do { i = Math.floor(Math.random() * C.length); } while (C.length > 1 && i === courant);
  return i;
}

/* ---------- Affichage d'une citation ---------- */
function afficher(i, etiquette) {
  courant = i;
  const c = C[i];
  $("#etiquette").innerHTML = etiquette;
  const mots = c.texte.split(" ");
  $("#texte").innerHTML = mots.map((m, k) => {
    const nu = m.replace(/[^\p{L}-]/gu, "");
    return `<span class="m${FORTS.test(nu) ? " fort" : ""}" style="animation-delay:${Math.min(k * 28, 900)}ms">${echappe(m)}</span>`;
  }).join(" ");
  const src = $("#source");
  $("#meme").setAttribute("aria-label", `Mème : « ${c.texte} »`);
  src.textContent = `${c.titre} · ${dateFr(c.date)} · à ${hms(c.debut)}`;
  src.href = ytLien(c);
  Lecteur.preparer(c);
  memeDiscours(c);
  $("#contexte").hidden = true;
  $("#ctxBtn").setAttribute("aria-expanded", "false");
  majFavori();
  document.title = `« ${c.texte.slice(0, 60)}${c.texte.length > 60 ? "…" : ""} » — Tribun du jour`;
  if (modeMeme) { dessinerMeme(c); feuDArtifice(); }
}

function voirExtrait() { Lecteur.basculerAffichage(); }

/* ---------- Du même discours ---------- */
function memeDiscours(c) {
  const autres = C.filter((x) => x.video === c.video && x.id !== c.id).sort((a, b) => a.debut - b.debut);
  const box = $("#memeDiscours");
  box.hidden = !autres.length;
  if (!autres.length) return;
  box.innerHTML = `<h3>Du même discours <small>${autres.length + 1} citations · ${echappe(c.titre)}</small></h3><div class="rangee">` +
    autres.map((x) => `<a class="mini" href="#/c/${encodeURIComponent(x.id)}"><p>« ${echappe(x.texte)} »</p><small>à ${hms(x.debut)}</small></a>`).join("") + "</div>";
}

/* ---------- Partager en image (format story 1080×1920) ---------- */
async function imageStory(c) {
  const cv = document.createElement("canvas"), W = 1080, H = 1920;
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  await Promise.all([document.fonts.load("800 80px 'Bricolage Grotesque'"), document.fonts.load("80px Anton")]).catch(() => {});
  ctx.fillStyle = "#0b0710"; ctx.fillRect(0, 0, W, H);
  for (const [x, y, r, col] of [[120, 260, 900, "255,46,77"], [980, 1700, 1000, "123,60,255"], [700, 900, 500, "255,138,0"]]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  const M = 96, largeur = W - 2 * M;
  // texte : la plus grande taille qui tient dans la zone
  let taille = 110, ls;
  for (; taille > 40; taille -= 4) {
    ctx.font = `800 ${taille}px 'Bricolage Grotesque', system-ui, sans-serif`;
    ls = lignes(ctx, c.texte, largeur);
    if (ls.length * taille * 1.15 <= 980) break;
  }
  const hTexte = ls.length * taille * 1.15;
  let y = Math.max(520, (H - hTexte) / 2 - 40);
  ctx.fillStyle = "#ff2e4d"; ctx.font = "700 340px Georgia, 'Times New Roman', serif"; ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  ctx.fillText("“", M - 20, y + 120);
  ctx.textBaseline = "top"; ctx.font = `800 ${taille}px 'Bricolage Grotesque', system-ui, sans-serif`;
  for (const l of ls) {
    let x = M;
    for (const mot of l.split(" ")) {
      ctx.fillStyle = FORTS.test(mot.replace(/[^\p{L}-]/gu, "")) ? "#ff2e4d" : "#f6f1ea";
      ctx.fillText(mot, x, y);
      x += ctx.measureText(mot + " ").width;
    }
    y += taille * 1.15;
  }
  y += 50;
  ctx.fillStyle = "#f6f1ea"; ctx.font = "800 44px 'Bricolage Grotesque', sans-serif";
  ctx.fillText("— Jean-Luc Mélenchon", M, y);
  ctx.fillStyle = "#b9adc4"; ctx.font = "400 34px 'Bricolage Grotesque', sans-serif";
  lignes(ctx, `${c.titre} · ${dateFr(c.date)}`, largeur).slice(0, 3).forEach((l, k) => ctx.fillText(l, M, y + 66 + k * 44));
  ctx.textAlign = "center"; ctx.fillStyle = "#f6f1ea"; ctx.font = "64px Anton, Impact, sans-serif";
  ctx.fillText("TRIBUN DU JOUR", W / 2, H - 220);
  ctx.fillStyle = "#ff6b9a"; ctx.font = "600 32px 'Bricolage Grotesque', sans-serif";
  ctx.fillText(`${location.host} · l'extrait vidéo y est`, W / 2, H - 140);
  return new Promise((ok) => cv.toBlob(ok, "image/png"));
}
async function partagerImage() {
  const c = C[courant], bouton = $("#image");
  bouton.disabled = true;
  try {
    const blob = await imageStory(c);
    const fichier = new File([blob], `tribun-du-jour-${c.id}.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
      try { await navigator.share({ files: [fichier], text: `« ${c.texte} » — Jean-Luc Mélenchon\n${location.origin}/c/${encodeURIComponent(c.id)}` }); return; }
      catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = fichier.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast("Image téléchargée 🖼");
  } finally { bouton.disabled = false; }
}

/* ---------- Mode mème ---------- */
const miniatures = {};
function miniature(id) {
  if (miniatures[id]) return miniatures[id];
  miniatures[id] = new Promise((ok) => {
    const essai = (q) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => (img.naturalWidth < 200 && q === "maxresdefault") ? essai("hqdefault") : ok(img);
      img.onerror = () => q === "maxresdefault" ? essai("hqdefault") : ok(null);
      img.src = `https://i.ytimg.com/vi/${id}/${q}.jpg`;
    };
    essai("maxresdefault");
  });
  return miniatures[id];
}

function lignes(ctx, texte, largeur) {
  const mots = texte.split(" "), res = [];
  let l = "";
  for (const m of mots) {
    const t = l ? l + " " + m : m;
    if (ctx.measureText(t).width > largeur && l) { res.push(l); l = m; } else l = t;
  }
  if (l) res.push(l);
  return res;
}
function bloc(ctx, texte, y, hautMax, versLeBas) {
  const W = ctx.canvas.width, marge = 60;
  let taille = 120, ls;
  for (; taille > 34; taille -= 4) {
    ctx.font = `${taille}px Anton, Impact, sans-serif`;
    ls = lignes(ctx, texte, W - 2 * marge);
    if (ls.length * taille * 1.08 <= hautMax) break;
  }
  const h = taille * 1.08;
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  ctx.lineJoin = "round"; ctx.lineWidth = taille / 7; ctx.strokeStyle = "#000"; ctx.fillStyle = "#fff";
  let y0 = versLeBas ? y - ls.length * h : y;
  for (const l of ls) { ctx.strokeText(l, W / 2, y0); ctx.fillText(l, W / 2, y0); y0 += h; }
}

async function dessinerMeme(c) {
  const cv = $("#meme"), ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
  const fait = courant;
  await document.fonts.load("80px Anton");
  const img = await miniature(c.video);
  if (fait !== courant) return;
  ctx.fillStyle = "#222"; ctx.fillRect(0, 0, W, H);
  if (img) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(.35, "rgba(0,0,0,.05)");
  g.addColorStop(.65, "rgba(0,0,0,.05)"); g.addColorStop(1, "rgba(0,0,0,.6)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const mots = c.texte.toUpperCase().split(" ");
  let coupe = Math.ceil(mots.length / 2);
  const ponct = mots.findIndex((m, k) => k >= 2 && k < mots.length - 2 && /[,:;.!?]$/.test(m));
  if (ponct > -1 && Math.abs(ponct + 1 - coupe) <= Math.max(3, mots.length / 4)) coupe = ponct + 1;
  bloc(ctx, mots.slice(0, coupe).join(" "), 40, H * 0.4, false);
  bloc(ctx, mots.slice(coupe).join(" "), H - 70, H * 0.4, true);

  ctx.font = "600 24px 'Bricolage Grotesque', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,.8)"; ctx.fillStyle = "#ffe600";
  const pied = `J.-L. Mélenchon · ${dateFr(c.date)} · tribun du jour`;
  ctx.strokeText(pied, W / 2, H - 22); ctx.fillText(pied, W / 2, H - 22);
}

function telecharger() {
  $("#meme").toBlob((b) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `melenchon-meme-${courant + 1}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, "image/png");
}

function feuDArtifice() {
  const carte = $("#carte");
  carte.classList.remove("secoue"); void carte.offsetWidth; carte.classList.add("secoue");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let k = 0; k < 2; k++) {
    const s = document.createElement("div");
    s.className = "sticker";
    s.textContent = STICKERS[Math.floor(Math.random() * STICKERS.length)];
    s.style.left = (8 + Math.random() * 70) + "vw";
    s.style.top = (20 + Math.random() * 55) + "vh";
    s.style.animationDelay = k * 180 + "ms";
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 2200);
  }
  const couleurs = ["#ff2e4d", "#ffe600", "#00e5ff", "#7b3cff", "#fff"];
  for (let k = 0; k < 60; k++) {
    const p = document.createElement("i");
    p.className = "confetti";
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = couleurs[k % couleurs.length];
    p.style.setProperty("--dx", (Math.random() * 200 - 100) + "px");
    p.style.setProperty("--r", (Math.random() * 1080 - 540) + "deg");
    p.style.animationDuration = (1.6 + Math.random() * 1.8) + "s";
    p.style.animationDelay = Math.random() * .3 + "s";
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 4000);
  }
}

function basculerMeme(v = !modeMeme) {
  modeMeme = v;
  localStorage.setItem("meme", v ? "1" : "0");
  document.body.classList.toggle("meme", v);
  $("#memeBtn").setAttribute("aria-pressed", v);
  if (v && courant > -1) { dessinerMeme(C[courant]); feuDArtifice(); }
}

/* ---------- Contexte et favoris ---------- */
function contexte() {
  const box = $("#contexte"), c = C[courant];
  if (!box.hidden) { box.hidden = true; $("#ctxBtn").setAttribute("aria-expanded", "false"); return; }
  box.innerHTML = (c.avant ? `<p>… ${echappe(c.avant)}</p>` : "") + `<mark>${echappe(c.brut || c.texte)}</mark>` +
    (c.apres ? `<p>${echappe(c.apres)} …</p>` : "") +
    `<small>Ce qui est dit juste avant et juste après, tel que dans les sous-titres automatiques. L'extrait vidéo fait foi.</small>`;
  box.hidden = false;
  $("#ctxBtn").setAttribute("aria-expanded", "true");
}
function majFavori() {
  const on = favoris.has(C[courant].id);
  $("#fav").setAttribute("aria-pressed", on);
  $("#fav").textContent = on ? "♥ Favori" : "♡ Favori";
}
function basculerFavori() {
  const id = C[courant].id;
  if (favoris.has(id)) favoris.delete(id); else { favoris.add(id); toast("Ajoutée à tes favoris ♥"); }
  sauverFavoris(); majFavori();
}

/* ---------- Historique ---------- */
function historique() {
  const auj = jourParis();
  const jours = Object.keys(CAL).filter((j) => j <= auj).sort().reverse();
  const longue = (j) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(j + "T12:00:00Z"));
  const demain = Object.keys(CAL).some((j) => j > auj)
    ? `<li class="demain"><time>Demain</time><div class="surprise">Surprise… reviens demain ✊</div></li>` : "";
  $("#histo").innerHTML = demain + jours.map((j) => {
    const i = parId(CAL[j]); if (i < 0) return "";
    const c = C[i];
    return `<li><time datetime="${j}">${j === auj ? "Aujourd'hui · " : ""}${longue(j)}</time><a href="#/c/${encodeURIComponent(c.id)}"><p>« ${echappe(c.texte)} »</p><small>${echappe(c.titre)} · ${dateFr(c.date)}</small></a></li>`;
  }).join("");
}

/* ---------- Liste ---------- */
function grille() {
  const q = $("#filtre").value.trim().toLowerCase();
  const sans = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const qs = sans(q);
  const liste = C.map((c, i) => [c, i])
    .filter(([c]) => theme === "Toutes" || (theme === "♥ Favoris" ? favoris.has(c.id) : (c.themes || []).includes(theme)))
    .filter(([c]) => !qs || sans(c.texte + " " + c.titre).includes(qs));
  const noms = ["Toutes", "♥ Favoris", ...new Set(C.flatMap((c) => c.themes || []))];
  $("#themes").innerHTML = noms.map((n) => `<button data-t="${echappe(n)}" aria-pressed="${n === theme}">${echappe(n)}</button>`).join("");
  $("#compte").textContent = `${liste.length} citation${liste.length > 1 ? "s" : ""}`;
  $("#grille").innerHTML = liste.map(([c, i]) => {
    let t = echappe(c.texte);
    if (q) t = t.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => `<mark>${m}</mark>`);
    return `<a class="mini" href="#/c/${encodeURIComponent(c.id)}"><p>${favoris.has(c.id) ? '<span class="coeur">♥</span>' : ""}« ${t} »</p><small>${echappe(c.titre)} · ${dateFr(c.date)}</small></a>`;
  }).join("") || `<p class="intro">${theme === "♥ Favoris" ? "Pas encore de favori : clique sur ♡ sous une citation." : "Aucune citation ne correspond."}</p>`;
}

/* ---------- Glisser (mobile) et flèches ---------- */
const nouvelleAuHasard = () => { location.hash = `#/hasard/${encodeURIComponent(C[auHasard()].id)}`; };
function sortir(sens, puis) {
  const carte = $("#carte");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return puis();
  carte.style.transition = "transform .22s ease-in, opacity .22s ease-in";
  carte.style.transform = `translateX(${sens * 110}%) rotate(${sens * 8}deg)`;
  carte.style.opacity = "0";
  setTimeout(() => {
    puis();
    carte.style.transition = "none";
    carte.style.transform = `translateX(${-sens * 40}%)`;
    requestAnimationFrame(() => {
      carte.style.transition = "transform .3s cubic-bezier(.2,.8,.2,1), opacity .3s";
      carte.style.transform = ""; carte.style.opacity = "";
    });
  }, 200);
}
const suivante = () => sortir(-1, nouvelleAuHasard);
/* « Précédente » ne revient en arrière que dans le site : sur la première page vue, history.back() faisait quitter Tribun du jour. */
let profondeur = -1;
function rebond() {
  const carte = $("#carte");
  carte.style.transition = "transform .3s cubic-bezier(.2,.8,.2,1)";
  carte.style.transform = "";
  carte.classList.remove("secoue"); void carte.offsetWidth; carte.classList.add("secoue");
}
const precedente = () => {
  if ((history.state && history.state.d) > 0) sortir(1, () => history.back());
  else { rebond(); toast("Pas de citation avant celle-ci. 🎲 pour une autre !"); }
};
function glisser() {
  const carte = $("#carte");
  let x0 = null, y0 = 0, dx = 0;
  carte.addEventListener("touchstart", (e) => { if (e.touches.length !== 1) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; carte.style.transition = "none"; }, { passive: true });
  carte.addEventListener("touchmove", (e) => {
    if (x0 === null) return;
    dx = e.touches[0].clientX - x0;
    if (Math.abs(dx) < Math.abs(e.touches[0].clientY - y0)) return;
    carte.style.transform = `translateX(${dx}px) rotate(${dx / 30}deg)`;
  }, { passive: true });
  carte.addEventListener("touchend", () => {
    if (x0 === null) return;
    x0 = null;
    if (dx < -70) suivante();
    else if (dx > 70) precedente();
    else { carte.style.transition = "transform .25s"; carte.style.transform = ""; }
  });
}

/* ---------- Navigation ---------- */
function route() {
  if (!history.state || typeof history.state.d !== "number") history.replaceState({ d: profondeur + 1 }, "");
  profondeur = history.state.d;
  const [, vue = "jour", n] = location.hash.split("/");
  document.querySelectorAll(".onglets a").forEach((a) => a.classList.toggle("actif", a.dataset.vue === (vue === "c" ? "" : vue)));
  const toutes = vue === "toutes", histo = vue === "historique", jeu = vue === "jeu";
  $("#vueToutes").hidden = !toutes;
  $("#vueHisto").hidden = !histo;
  $("#vueJeu").hidden = !jeu;
  $("#vueCitation").hidden = toutes || histo || jeu;
  if (toutes) { grille(); return; }
  if (histo) { historique(); return; }
  if (jeu) { if (window.Jeu) Jeu.ouvrir(); return; }
  const i = trouve(n);
  const jourDe = (k) => Object.keys(CAL).filter((j) => CAL[j] === C[k].id && j <= jourParis()).sort().pop();
  if (vue === "hasard") {
    if (i < 0) { history.replaceState(history.state, "", `#/hasard/${encodeURIComponent(C[auHasard()].id)}`); return route(); }
    afficher(i, `Au hasard · <b>n°${i + 1}</b>`);
  } else if (vue === "c" && i > -1) {
    const j = jourDe(i);
    afficher(i, j ? `Citation du <b>${dateFr(j)}</b>` : `Citation <b>n°${i + 1}</b>`);
  } else {
    const jour = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(new Date());
    afficher(indexDuJour(), `Citation du jour · <b>${jour}</b>`);
  }
  $("#autre").textContent = vue === "hasard" ? "🎲 Une autre" : "🎲 Au hasard";
  $("#defiCta").hidden = vue !== "jour" || !window.Jeu || Jeu.defiFait();
}

function toast(t) {
  const el = $("#toast");
  el.textContent = t; el.classList.add("vu");
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("vu"), 2000);
}
async function partager() {
  const url = `${location.origin}/c/${encodeURIComponent(C[courant].id)}`;
  const texte = `« ${C[courant].texte} » — Jean-Luc Mélenchon`;
  if (navigator.share) { try { await navigator.share({ title: "Tribun du jour", text: texte, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${texte}\n${url}`); toast("Lien copié ✊"); } catch { prompt("Copie ce lien :", url); }
}

async function demarrer() {
  [C, CAL] = await Promise.all([
    fetch("citations.json").then((r) => r.json()),
    fetch("calendrier.json").then((r) => r.ok ? r.json() : {}).catch(() => ({})),
  ]);
  const discours = new Set(C.map((c) => c.video)).size;
  $("#stats").textContent = `${C.length} citations tirées de ${discours} discours`;
  $("#voir").onclick = voirExtrait;
  $("#autre").onclick = suivante;
  $("#partager").onclick = partager;
  $("#image").onclick = partagerImage;
  $("#telecharger").onclick = telecharger;
  $("#fav").onclick = basculerFavori;
  $("#ctxBtn").onclick = contexte;
  $("#themes").onclick = (e) => { const b = e.target.closest("button[data-t]"); if (!b) return; theme = b.dataset.t; grille(); };
  $("#memeBtn").onclick = () => basculerMeme();
  $("#filtre").oninput = grille;
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$("#vueJeu").hidden) return; // le jeu a ses propres raccourcis
    const surCitation = !$("#vueCitation").hidden;
    if (e.code === "Space" && surCitation) { e.preventDefault(); suivante(); }
    else if (e.key === "ArrowRight" && surCitation) suivante();
    else if (e.key === "ArrowLeft" && surCitation) precedente();
    else if (e.key === "m" || e.key === "M") basculerMeme();
    else if ((e.key === "v" || e.key === "V") && !$("#vueCitation").hidden) voirExtrait();
    else if ((e.key === "r" || e.key === "R") && surCitation) Lecteur.revoir();
  });
  window.addEventListener("hashchange", route);
  glisser();
  Lecteur.brancher();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(() => {});
  basculerMeme(modeMeme);
  route();
}
demarrer();
