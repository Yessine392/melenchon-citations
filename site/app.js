"use strict";
const $ = (s) => document.querySelector(s);
const FORTS = /^(peuple|république|révolution|paix|guerre|liberté|égalité|fraternité|riches?|pauvres|jamais|humanité|démocratie|france|patrie|dignité|résistance)$/i;
const STICKERS = ["LE PEUPLE 🔥", "C'EST NON", "✊", "PAF !", "INSOUMIS", "BRUH", "🔥🔥🔥", "RÉVOLUTION", "OUI !", "BOUM", "📢", "CHEH"];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

let C = [];
let courant = -1;
let modeMeme = localStorage.getItem("meme") === "1";

const dateFr = (iso) => { const [a, m, j] = iso.split("-"); return `${+j} ${MOIS[m - 1]} ${a}`; };
const hms = (s) => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" : "") + String(m).padStart(h ? 2 : 1, "0") + ":" + String(x).padStart(2, "0"); };
const echappe = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ytLien = (c) => `https://www.youtube.com/watch?v=${c.video}&t=${c.debut}s`;

function indexDuJour() {
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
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
  src.textContent = `${c.titre} · ${dateFr(c.date)} · à ${hms(c.debut)}`;
  src.href = ytLien(c);
  $("#video").hidden = true;
  $("#video").innerHTML = "";
  $("#voir").textContent = "▶ Voir l'extrait";
  document.title = `« ${c.texte.slice(0, 60)}${c.texte.length > 60 ? "…" : ""} » — Tribun du jour`;
  if (modeMeme) { dessinerMeme(c); feuDArtifice(); }
}

function voirExtrait() {
  const v = $("#video");
  if (!v.hidden) { v.hidden = true; v.innerHTML = ""; $("#voir").textContent = "▶ Voir l'extrait"; return; }
  const c = C[courant];
  v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${c.video}?start=${c.debut}&end=${c.fin}&autoplay=1&rel=0&modestbranding=1" title="Extrait : ${echappe(c.titre)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  v.hidden = false;
  $("#voir").textContent = "✕ Fermer l'extrait";
  v.scrollIntoView({ behavior: "smooth", block: "nearest" });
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

/* ---------- Liste ---------- */
function grille() {
  const q = $("#filtre").value.trim().toLowerCase();
  const sans = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const qs = sans(q);
  const liste = C.map((c, i) => [c, i]).filter(([c]) => !qs || sans(c.texte + " " + c.titre).includes(qs));
  $("#compte").textContent = `${liste.length} citation${liste.length > 1 ? "s" : ""}`;
  $("#grille").innerHTML = liste.map(([c, i]) => {
    let t = echappe(c.texte);
    if (q) t = t.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => `<mark>${m}</mark>`);
    return `<a class="mini" href="#/c/${i + 1}"><p>« ${t} »</p><small>${echappe(c.titre)} · ${dateFr(c.date)}</small></a>`;
  }).join("");
}

/* ---------- Navigation ---------- */
function route() {
  const [, vue = "jour", n] = location.hash.split("/");
  document.querySelectorAll(".onglets a").forEach((a) => a.classList.toggle("actif", a.dataset.vue === (vue === "c" ? "" : vue)));
  const toutes = vue === "toutes";
  $("#vueToutes").hidden = !toutes;
  $("#vueCitation").hidden = toutes;
  if (toutes) { grille(); return; }
  const num = parseInt(n, 10);
  if (vue === "hasard") {
    if (!(num >= 1 && num <= C.length)) { history.replaceState(null, "", `#/hasard/${auHasard() + 1}`); return route(); }
    afficher(num - 1, `Au hasard · <b>n°${num}</b>`);
  } else if (vue === "c" && num >= 1 && num <= C.length) {
    afficher(num - 1, `Citation <b>n°${num}</b>`);
  } else {
    const jour = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(new Date());
    afficher(indexDuJour(), `Citation du jour · <b>${jour}</b>`);
  }
  $("#autre").textContent = vue === "hasard" ? "🎲 Une autre" : "🎲 Au hasard";
}

function toast(t) {
  const el = $("#toast");
  el.textContent = t; el.classList.add("vu");
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("vu"), 2000);
}
async function partager() {
  const url = `${location.origin}${location.pathname}#/c/${courant + 1}`;
  const texte = `« ${C[courant].texte} » — Jean-Luc Mélenchon`;
  if (navigator.share) { try { await navigator.share({ title: "Tribun du jour", text: texte, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${texte}\n${url}`); toast("Lien copié ✊"); } catch { prompt("Copie ce lien :", url); }
}

async function demarrer() {
  C = await (await fetch("citations.json")).json();
  const discours = new Set(C.map((c) => c.video)).size;
  $("#stats").textContent = `${C.length} citations tirées de ${discours} discours`;
  $("#voir").onclick = voirExtrait;
  $("#autre").onclick = () => { location.hash = `#/hasard/${auHasard() + 1}`; };
  $("#partager").onclick = partager;
  $("#telecharger").onclick = telecharger;
  $("#memeBtn").onclick = () => basculerMeme();
  $("#filtre").oninput = grille;
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space") { e.preventDefault(); location.hash = `#/hasard/${auHasard() + 1}`; }
    else if (e.key === "m" || e.key === "M") basculerMeme();
    else if ((e.key === "v" || e.key === "V") && !$("#vueCitation").hidden) voirExtrait();
  });
  window.addEventListener("hashchange", route);
  basculerMeme(modeMeme);
  route();
}
demarrer();
