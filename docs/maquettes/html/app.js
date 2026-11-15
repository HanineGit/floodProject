/* floodProject : structure commune des maquettes (barre latérale, barre supérieure, langue, état dans l'URL). */
(function () {
  const ICONS = {
    accueil: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    quartiers: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15"/><path d="M15 6v15"/>',
    prevision: '<path d="M4 18h16"/><path d="M6 15l4-5 3 3 5-7"/>',
    projection: '<path d="M3 17c3-2 6-2 9 0s6 2 9 0"/><path d="M3 12c3-2 6-2 9 0s6 2 9 0"/><path d="M12 3v5"/>',
    observer: '<circle cx="12" cy="12" r="8"/><path d="M12 12l5-3"/><path d="M12 4v2"/>',
    methode: '<path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6"/><path d="M9 16h6"/>',
    systeme: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
    admin: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>'
  };
  const NAV = [
    { group: { fr: "Vue générale", en: "Overview" } },
    { id: "accueil", href: "01_accueil.html", fr: "Accueil", en: "Home" },
    { group: { fr: "Douala", en: "Douala" } },
    { id: "quartiers", href: "03_quartiers.html", fr: "Quartiers", en: "Neighbourhoods" },
    { id: "prevision", href: "04_prevision.html", fr: "Prévision 72 h", en: "72 h forecast" },
    { id: "projection", href: "05_projection.html", fr: "Projection 2050", en: "2050 projection" },
    { group: { fr: "Extrême-Nord", en: "Far North" } },
    { id: "observer", href: "02_observer.html", fr: "Observation radar", en: "Radar observation" },
    { group: { fr: "Référence", en: "Reference" } },
    { id: "methode", href: "06_methodologie.html", fr: "Méthode et données", en: "Method and data" },
    { id: "systeme", href: "00_systeme.html", fr: "Système de design", en: "Design system" },
    { group: { fr: "Équipe", en: "Team" } },
    { id: "admin", href: "07_admin.html", fr: "Administration", en: "Administration" }
  ];
  const MARK = '<svg class="brand-mark" viewBox="0 0 26 26" aria-hidden="true"><rect class="m1" x="0.5" y="0.5" width="25" height="25" rx="3" fill="none"/><path class="m2" d="M5 10c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0" fill="none" stroke-width="1.6" stroke-linecap="round"/><path class="m1" d="M5 15c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0" fill="none" stroke-width="1.6" stroke-linecap="round"/><path class="m1" d="M5 20c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0" fill="none" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/></svg>';

  /* Thème : A (défaut), B ou C, choisi dans l'URL (#theme=b) ou mémorisé. */
  (function theme() {
    const h = (location.hash.match(/theme=([abc])/) || [])[1];
    let t = h;
    try { if (h) localStorage.setItem("fp-theme", h); else t = localStorage.getItem("fp-theme"); } catch (e) { /* stockage indisponible */ }
    t = t || "b";  // thème retenu : B (bleu nuit)
    if (t !== "a") document.documentElement.dataset.theme = t;
  })();

  function lang() { try { return localStorage.getItem("fp-lang") || "fr"; } catch (e) { return "fr"; } }

  function state() {
    const out = {};
    location.hash.replace(/^#/, "").split("&").filter(Boolean).forEach((kv) => {
      const [k, v] = kv.split("=");
      out[decodeURIComponent(k)] = v === undefined ? true : decodeURIComponent(v);
    });
    return out;
  }
  function setState(patch) {
    const s = Object.assign(state(), patch);
    const h = Object.entries(s).filter(([, v]) => v !== null && v !== false).map(([k, v]) => v === true ? k : k + "=" + encodeURIComponent(v)).join("&");
    history.replaceState(null, "", "#" + h);
  }

  function applyLang(l) {
    document.documentElement.lang = l;
    document.querySelectorAll("[data-en]").forEach((el) => {
      if (!el.dataset.fr) el.dataset.fr = el.textContent;
      el.textContent = l === "en" ? el.dataset.en : el.dataset.fr;
    });
    document.querySelectorAll("[data-nav]").forEach((el) => {
      const item = NAV.find((n) => n.id === el.dataset.nav);
      el.querySelector("span").textContent = item[l];
    });
    document.querySelectorAll("[data-group]").forEach((el) => { el.textContent = NAV[+el.dataset.group].group[l]; });
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
  }

  function mount(opts) {
    const l = lang();
    if (state().cap) document.body.classList.add("capture");
    // Export mobile : la fenêtre sans interface fait au moins 500 px, la page est contrainte à la largeur voulue.
    if (state().w) { document.documentElement.style.width = state().w + "px"; document.documentElement.style.overflowX = "hidden"; }
    const side = document.getElementById("side");
    let nav = "";
    NAV.forEach((n, i) => {
      if (n.group) { nav += `<div class="nav-group" data-group="${i}">${n.group[l]}</div>`; return; }
      nav += `<a href="${n.href}" data-nav="${n.id}"${n.id === opts.page ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n.id]}</svg><span>${n[l]}</span></a>`;
    });
    side.innerHTML = `<a class="brand" href="01_accueil.html">${MARK}<span><span class="brand-name">floodProject</span><span class="brand-sub">Douala · Extrême-Nord</span></span></a>
      <nav class="nav" aria-label="Navigation principale">${nav}</nav>
      <div class="side-foot">NASA Space Apps Challenge 2026<br>Défi « Dancing with the SARs »</div>`;

    const top = document.getElementById("topbar");
    const crumbs = opts.crumbs.map((c, i) => i === opts.crumbs.length - 1 ? `<strong>${c}</strong>` : `<span>${c}</span><span aria-hidden="true">/</span>`).join("");
    const zone = opts.zone ? `<label class="sr" for="zone">Zone d'étude</label><select id="zone" class="select"><option${opts.zone === "DLA" ? " selected" : ""}>Douala</option><option${opts.zone === "EXN" ? " selected" : ""}>Extrême-Nord</option></select>` : "";
    top.innerHTML = `<button class="menu-btn" type="button" aria-label="Ouvrir le menu" aria-controls="side"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      <nav class="crumbs" aria-label="Fil d'Ariane">${crumbs}</nav>
      <div class="top-right">
        ${opts.status ? `<span class="status"><span class="dot" aria-hidden="true"></span>${opts.status}</span>` : ""}
        ${zone}
        <div class="seg lang" role="group" aria-label="Langue"><button type="button" data-lang="fr" aria-pressed="true">FR</button><button type="button" data-lang="en" aria-pressed="false">EN</button></div>
      </div>`;
    top.querySelector(".menu-btn").addEventListener("click", () => side.classList.toggle("open"));
    top.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => {
      try { localStorage.setItem("fp-lang", b.dataset.lang); } catch (e) { /* stockage indisponible */ }
      applyLang(b.dataset.lang);
    }));
    const z = top.querySelector("#zone");
    if (z) z.addEventListener("change", () => { location.href = z.value === "Douala" ? "03_quartiers.html" : "02_observer.html"; });
    if (state().menu) side.classList.add("open");
    applyLang(l);
  }

  /* Cartes Leaflet : imagerie satellite (base "imagery"), fond gris clair Esri (défaut) ou sombre (base "dark"). */
  function map(id, opts) {
    opts = opts || {};
    const m = L.map(id, { zoomControl: opts.zoom !== false, attributionControl: true, scrollWheelZoom: false, preferCanvas: false });
    if (opts.base === "imagery") {
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 17, attribution: "Imagerie &copy; Esri, Maxar, Earthstar Geographics"
      }).addTo(m);
    } else {
      const style = opts.base === "dark" ? "World_Dark_Gray_Base" : "World_Light_Gray_Base";
      L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${style}/MapServer/tile/{z}/{y}/{x}`, {
        maxZoom: 16, attribution: "Fond de carte &copy; Esri, HERE, Garmin, &copy; contributeurs OpenStreetMap"
      }).addTo(m);
    }
    m.attributionControl.setPrefix(false);
    return m;
  }

  /* Couleurs lues dans les variables CSS du thème actif. */
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const SEQ = [1, 2, 3, 4, 5].map((i) => css("--seq-" + i));
  function scoreColor(s) { return SEQ[Math.min(4, Math.floor(s / 20))]; }
  const LEVEL = {
    faible: { label: "Faible", en: "Low", fill: css("--risk-low"), line: css("--risk-low-line") },
    modere: { label: "Modéré", en: "Moderate", fill: css("--risk-mid"), line: css("--risk-mid-line") },
    eleve: { label: "Élevé", en: "High", fill: css("--risk-high"), line: css("--risk-high-line") }
  };
  /* Motifs SVG des niveaux, à insérer dans le SVG d'une carte Leaflet (fillColor: "url(#p-eleve)"). */
  const PATTERNS = `<defs>
    <pattern id="p-faible" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="${css("--risk-low")}"/><circle cx="2.5" cy="2.5" r="0.8" fill="${css("--risk-low-line")}"/></pattern>
    <pattern id="p-modere" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="${css("--risk-mid")}"/><rect width="1.4" height="5" fill="${css("--risk-mid-line")}"/></pattern>
    <pattern id="p-eleve" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="${css("--risk-high")}"/><rect width="1.3" height="4" fill="${css("--risk-high-line")}"/></pattern></defs>`;
  function addPatterns(mapId) { document.querySelector(`#${mapId} .leaflet-overlay-pane svg`).insertAdjacentHTML("afterbegin", PATTERNS); }
  function lvlTag(n) { return `<span class="lvl ${n}"><i class="sw-${n}" aria-hidden="true"></i>${LEVEL[n].label}</span>`; }
  const fr = (v, d) => Number(v).toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const ARR = { DLA1: "Douala I", DLA2: "Douala II", DLA3: "Douala III", DLA4: "Douala IV", DLA5: "Douala V", DLA6: "Douala VI" };

  /* ---------------------------------------------------------------- Composants visuels (SVG) */

  /* Pictogrammes au trait, 24 × 24, couleur du texte. */
  const ICON = {
    rain: '<path d="M7 15a4 4 0 0 1 .6-8 6 6 0 0 1 11.2 1.6A3.5 3.5 0 0 1 18 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
    tide: '<path d="M2 10c3-3 5-3 8 0s5 3 8 0 3-2 4-2"/><path d="M2 16c3-3 5-3 8 0s5 3 8 0 3-2 4-2"/>',
    soil: '<path d="M3 9h18"/><path d="M3 14h18"/><path d="M3 19h18"/><path d="M8 4v5M12 4v5M16 4v5"/>',
    river: '<path d="M4 3c4 4-2 6 2 10s-2 6 2 8"/><path d="M14 3c4 4-2 6 2 10s-2 6 2 8"/>',
    drain: '<path d="M3 6h18v4H3z"/><path d="M6 10v8M12 10v8M18 10v8"/><path d="M3 20h18"/>',
    house: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    people: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c.6-4 3-6 6-6s5.4 2 6 6"/><path d="M14 15.5c1-.9 2-1.3 3-1.3 2.4 0 4.2 1.6 5 5.8"/>',
    height: '<path d="M12 3v18"/><path d="M8 7l4-4 4 4"/><path d="M8 17l4 4 4-4"/><path d="M3 21h18"/>',
    city: '<path d="M3 21V9l5-3v15"/><path d="M8 21V4h8v17"/><path d="M16 21v-9h5v9"/><path d="M11 8h2M11 12h2M11 16h2"/>',
    sat: '<rect x="9" y="9" width="6" height="6" rx="1"/><path d="M2 10h7M15 10h7M2 14h7M15 14h7"/><path d="M12 15v4"/><path d="M8 21c2.5-2 5.5-2 8 0"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l6-5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    model: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="12" r="2"/><path d="M8 6.5l8 5M8 17.5l8-5"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    grid: '<rect x="3" y="3" width="18" height="18"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    alert: '<path d="M12 3L2 21h20z"/><path d="M12 10v5"/><path d="M12 18h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mangrove: '<path d="M12 3v9"/><path d="M12 7c-3-3-6-2-7 0 2 2 5 2 7 0zM12 7c3-3 6-2 7 0-2 2-5 2-7 0z"/><path d="M12 12l-5 9M12 12l5 9M12 12v9"/>',
    publish: '<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 15v5h16v-5"/>',
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/>'
  };
  function icon(name, size, cls) {
    return `<svg class="ico-svg ${cls || ""}" width="${size || 22}" height="${size || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;
  }

  /* Anneau de pourcentage. */
  function ring(v, opts) {
    opts = opts || {};
    const s = opts.size || 96, w = opts.width || 9, r = (s - w) / 2, c = 2 * Math.PI * r;
    const col = opts.color || css("--accent");
    return `<svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" role="img" aria-label="${opts.label || ""} ${fr(v * 100, 0)} %">
      <circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${css("--line")}" stroke-width="${w}"/>
      <circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"
        stroke-dasharray="${c * v} ${c}" transform="rotate(-90 ${s / 2} ${s / 2})"/>
      <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" style="font-family:var(--mono);font-size:${s * 0.22}px;fill:var(--ink)">${opts.text || fr(v * 100, 0) + "%"}</text></svg>`;
  }

  /* Jauge demi-cercle à trois zones (faible, modéré, élevé) et aiguille. */
  function gauge(p, tMod, tEle, opts) {
    opts = opts || {};
    const W = opts.width || 260, cx = W / 2, cy = W * 0.52, R = W * 0.4, th = W * 0.075;
    const pt = (v, rr) => { const a = Math.PI * (1 - v); return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; };
    const arc = (a, b, col) => { const [x1, y1] = pt(a, R), [x2, y2] = pt(b, R); return `<path d="M${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="${th}"/>`; };
    const [nx, ny] = pt(Math.min(1, Math.max(0, p)), R - th * 0.9);
    const tick = (v, l) => { const [x, y] = pt(v, R + th * 0.95); return `<text x="${x}" y="${y}" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--ink-3)">${l}</text>`; };
    return `<svg width="100%" viewBox="0 0 ${W} ${W * 0.74}" role="img" aria-label="Indice ${fr(p, 2)}">
      ${arc(0, tMod - 0.006, css("--risk-low"))}${arc(tMod + 0.006, tEle - 0.006, css("--risk-mid"))}${arc(tEle + 0.006, 1, css("--risk-high"))}
      ${tick(tMod, fr(tMod, 2))}${tick(tEle, fr(tEle, 2))}
      <line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="${css("--ink")}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="7" fill="${css("--ink")}"/>
      <text x="${cx}" y="${cy + 26}" text-anchor="middle" style="font-family:var(--mono);font-size:22px;fill:var(--ink)">${fr(p, 2)}</text></svg>`;
  }

  /* Diagramme de recouvrement : surface officielle et surface détectée (aires proportionnelles). */
  function venn(off, det, com, opts) {
    opts = opts || {};
    const W = opts.width || 320, H = opts.height || 200, k = (H * 0.38) / Math.sqrt(Math.max(off, det) / Math.PI);
    const r1 = k * Math.sqrt(off / Math.PI), r2 = k * Math.sqrt(det / Math.PI);
    // distance entre centres telle que l'aire d'intersection vaille « com » (recherche par dichotomie)
    const inter = (d) => {
      if (d >= r1 + r2) return 0; if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
      const a = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1)), b = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
      return a + b - 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
    };
    const target = com * k * k;  // aire dessinée = k² × aire réelle
    let lo = Math.abs(r1 - r2), hi = r1 + r2;
    for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (inter(mid) > target) lo = mid; else hi = mid; }
    const d = (lo + hi) / 2, cx1 = W / 2 - d / 2, cx2 = W / 2 + d / 2, cy = H / 2 + 8;
    const xOff = (cx1 - r1 + cx2 - r2) / 2, xDet = (cx1 + r1 + cx2 + r2) / 2, xCom = (Math.max(cx1 - r1, cx2 - r2) + Math.min(cx1 + r1, cx2 + r2)) / 2;
    return `<svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="Surface officielle ${fr(off, 1)} km², détectée ${fr(det, 1)} km², commune ${fr(com, 1)} km²">
      <circle cx="${cx1}" cy="${cy}" r="${r1}" fill="${css("--ems")}" fill-opacity="0.18" stroke="${css("--ems")}" stroke-width="2" stroke-dasharray="5 4"/>
      <circle cx="${cx2}" cy="${cy}" r="${r2}" fill="${css("--accent")}" fill-opacity="0.2" stroke="${css("--accent")}" stroke-width="2"/>
      <text x="${xOff}" y="${cy}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--mono);font-size:13px;fill:var(--ink)">${fr(off - com, 1)}</text>
      <text x="${xCom}" y="${cy}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--mono);font-size:18px;font-weight:500;fill:var(--ink)">${fr(com, 1)}</text>
      <text x="${xDet}" y="${cy}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--mono);font-size:13px;fill:var(--ink)">${fr(det - com, 1)}</text>
      <text x="${cx1 - r1 * 0.35}" y="${cy - r1 - 7}" text-anchor="middle" style="font-family:var(--display);font-size:12px;letter-spacing:1px;fill:${css("--ems")}">OFFICIEL</text>
      <text x="${cx2 + r2 * 0.35}" y="${cy - r2 - 7}" text-anchor="middle" style="font-family:var(--display);font-size:12px;letter-spacing:1px;fill:${css("--accent")}">DÉTECTÉ</text>
      <text x="${xCom}" y="${cy + Math.max(r1, r2) + 6}" text-anchor="middle" style="font-family:var(--display);font-size:11px;letter-spacing:1px;fill:var(--ink-3)">COMMUN</text></svg>`;
  }

  /* Profil en radar : valeurs 0-1 sur n axes, comparées à la médiane de la ville. */
  function spider(axes, opts) {
    opts = opts || {};
    const S = opts.size || 300, c = S / 2, R = S * 0.33, n = axes.length;
    const P = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + R * v * Math.cos(a), c + R * v * Math.sin(a)]; };
    const poly = (key) => axes.map((a, i) => P(i, a[key]).join(",")).join(" ");
    let g = "";
    [0.25, 0.5, 0.75, 1].forEach((t) => { g += `<polygon points="${axes.map((_, i) => P(i, t).join(",")).join(" ")}" fill="none" stroke="${css("--line")}"/>`; });
    axes.forEach((a, i) => {
      const [x, y] = P(i, 1), [lx, ly] = P(i, 1.24);
      g += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="${css("--line")}"/>`;
      g += `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--display);font-size:11.5px;letter-spacing:0.5px;fill:var(--ink-2)">${a.label}</text>`;
    });
    g += `<polygon points="${poly("med")}" fill="none" stroke="${css("--ink-3")}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    g += `<polygon points="${poly("v")}" fill="${css("--accent")}" fill-opacity="0.22" stroke="${css("--accent")}" stroke-width="2"/>`;
    axes.forEach((a, i) => { const [x, y] = P(i, a.v); g += `<circle cx="${x}" cy="${y}" r="3.5" fill="${css("--accent")}"/>`; });
    return `<svg width="100%" viewBox="0 0 ${S} ${S}" role="img" aria-label="${opts.label || "Profil du quartier"}">${g}</svg>`;
  }

  /* Rangée de pictogrammes (ex. 10 personnes dont n colorées). */
  function pictos(name, n, total, col) {
    let h = "";
    for (let i = 0; i < total; i++) h += `<span style="color:${i < n ? (col || css("--accent")) : css("--line-2")}">${icon(name, 20)}</span>`;
    return `<span class="pictos" role="img" aria-label="${n} sur ${total}">${h}</span>`;
  }

  window.Shell = { mount, map, state, setState, scoreColor, SEQ, LEVEL, lvlTag, fr, ARR, addPatterns, css, icon, icons: Object.keys(ICON), ring, gauge, venn, spider, pictos };
})();
