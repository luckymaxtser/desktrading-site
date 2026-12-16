/* site/theme.js — habillage « Valhalla » : barre latérale, en-tête, mode clair / sombre, icônes, navigation mobile, couleurs des courbes.
   N'ajoute ni ne retire aucune information : il réorganise seulement la présentation de la page du tableau de bord. */
(function () {
  const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const I = {
    accueil: ic('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>'),
    decisions: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6M7 17h8"/>'),
    perf: ic('<path d="M4 19V5"/><path d="M4 19h16"/><path d="M7 15l4-5 3 3 5-6"/>'),
    signaux: ic('<path d="M3 12h4l3-7 4 14 3-7h4"/>'),
    positions: ic('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'),
    diag: ic('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>'),
    archi: ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
    soleil: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    lune: ic('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
    portefeuille: ic('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h2M3 9h18"/>'),
    hausse: ic('<path d="M4 17l6-6 4 4 6-7"/><path d="M14 8h6v6"/>'),
    baisse: ic('<path d="M4 7l6 6 4-4 6 7"/><path d="M14 16h6v-6"/>'),
    calendrier: ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    balance: ic('<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>'),
    couches: ic('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
    graphe: ic('<path d="M3 17l5-5 4 4 8-9"/><path d="M3 21h18"/>'),
  };
  const MONT = (id) => `<svg viewBox="0 0 64 40" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb35c"/><stop offset="1" stop-color="#e0701a"/></linearGradient></defs>
    <path d="M2 38L22 10l7 9 9-15 24 34z" fill="url(#${id})"/><path d="M38 4l4 7-4-2-3 4 3-9z" fill="#fff" opacity=".85"/><path d="M22 10l3 5-3-2-2 3z" fill="#fff" opacity=".8"/></svg>`;
  const PAYSAGE = `<svg viewBox="0 0 250 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
    <linearGradient id="vh-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1113" stop-opacity="0"/><stop offset=".55" stop-color="#3a1f0b"/><stop offset="1" stop-color="#7a3a10"/></linearGradient>
    <linearGradient id="vh-m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6a54a"/><stop offset="1" stop-color="#7c3a0f"/></linearGradient></defs>
    <rect width="250" height="260" fill="url(#vh-ciel)"/><circle cx="185" cy="120" r="34" fill="#ffcf8a" opacity=".22"/>
    <path d="M0 210L55 120l30 40 45-85 55 95 30-35 35 50v75H0z" fill="url(#vh-m1)" opacity=".85"/>
    <path d="M130 75l10 18-10-6-8 10z" fill="#ffe2b8" opacity=".8"/>
    <path d="M0 235l40-45 25 25 40-50 45 55 35-30 65 50v20H0z" fill="#2a1406"/>
    <g fill="#120a05">${Array.from({length: 18}, (_, i) => { const x = 6 + i * 14, h = 26 + (i * 37) % 22; return `<path d="M${x} 260l7-${h} 7 ${h}z"/>`; }).join("")}</g></svg>`;

  dash.colors = ["#f2902b", "#4ea1ff", "#22c38e", "#f2c94c", "#ee7fac", "#7bd389", "#9b87f5", "#ef5b5b"];
  try { document.documentElement.dataset.theme = localStorage.getItem("vh-theme") || "dark"; } catch (e) { document.documentElement.dataset.theme = "dark"; }

  const NAV = [["accueil", "Tableau de bord", "aujourdhui"], ["perf", "Performances", "performance"], ["signaux", "Signaux & indicateurs", "signaux"],
    ["positions", "Positions et ordres", "ordres"], ["diag", "Diagnostic", "diagnostic"], ["archi", "Architecture", "architecture"]];
  const BAS = [["accueil", "Accueil", "aujourdhui"], ["perf", "Performances", "performance"], ["signaux", "Signaux", "signaux"], ["positions", "Positions", "ordres"], ["diag", "Diagnostic", "diagnostic"]];
  const marche = () => { const b = document.querySelector('[data-mkt][aria-pressed="true"]'); return b ? b.dataset.mkt : "crypto"; };
  function aller(sec) {
    const m = marche();
    if (m === "melange") { const b = document.querySelector('.dt-mkts [data-mkt="crypto"]'); if (b) b.click(); }
    const mm = marche();
    const btn = mm === "etf" ? document.querySelector(`#onglets-etf [data-esec="etf-${sec}"]`) || document.querySelector(`#onglets-etf [data-esec="etf-aujourdhui"]`)
                             : document.querySelector(`#onglets [data-sec="${sec}"]`);
    if (btn) btn.click();
    window.scrollTo({top: 0, behavior: "smooth"});
    setTimeout(marquer, 50);
  }
  function marquer() {
    const m = marche();
    const sel = m === "etf" ? document.querySelector('#onglets-etf [aria-selected="true"]') : m === "crypto" ? document.querySelector('#onglets [aria-selected="true"]') : null;
    const cur = sel ? (sel.dataset.sec || (sel.dataset.esec || "").replace("etf-", "")) : "";
    document.querySelectorAll(".vh-nav button, .vh-bas button").forEach((b) => b.setAttribute("aria-current", String(b.dataset.sec === cur)));
  }
  function iconesTitres() {
    const map = [[/Décision|décide/i, "decisions"], [/Capital|Performance|Rendement|Résultats|Historique/i, "graphe"], [/Prix|nuage|signal|Signaux/i, "signaux"],
      [/Version|versions|Diagnostic/i, "couches"], [/Position|ordres|Ordres/i, "positions"], [/Architecture|modèle|paramètres/i, "archi"], [/Capacité|Suivi réel|Monte/i, "balance"]];
    document.querySelectorAll("#dash-root .dt-card > .dt-h2, #dash-root .dt-card .dt-row .dt-h2, #dash-root .dt-card > div > .dt-h2").forEach((h) => {
      if (h.querySelector(".vh-ic")) return;
      const t = h.textContent, k = (map.find(([re]) => re.test(t)) || [0, "graphe"])[1];
      h.insertAdjacentHTML("afterbegin", I[k].replace("<svg ", '<svg class="vh-ic" '));
    });
  }
  function iconesKpi() {
    document.querySelectorAll("#dash-root .dt-kpis .dt-card").forEach((c, i) => {
      const kl = c.querySelector(".dt-kl"); if (!kl || kl.querySelector(".vh-ki")) return;
      const t = kl.textContent;
      const [k, cls] = /Capital/i.test(t) ? ["portefeuille", ""] : /sommet|recul/i.test(t) ? ["baisse", "rouge"] : /Sharpe/i.test(t) ? ["balance", ""]
        : /Mois|séance|jour/i.test(t) ? ["calendrier", "vert"] : ["hausse", "vert"];
      kl.insertAdjacentHTML("afterbegin", `<span class="vh-ki ${cls}">${I[k]}</span>`);
    });
  }
  function monter() {
    const root = document.getElementById("dash-root"); if (!root || document.querySelector(".vh-app")) return;
    const app = document.createElement("div"); app.className = "vh-app";
    const side = document.createElement("aside"); side.className = "vh-side";
    side.innerHTML = `<div class="vh-logo">${MONT("vh-g1")}<b>Valhalla 1.0</b><span>Desktrading &amp; suivi quotidien</span></div>
      <nav class="vh-nav">${NAV.map(([k, t, s]) => `<button data-sec="${s}">${I[k]}<span>${t}</span></button>`).join("")}</nav>
      <div class="vh-mont">${PAYSAGE}</div>`;
    const main = document.createElement("main"); main.className = "vh-main";
    root.parentNode.insertBefore(app, root); app.appendChild(side); app.appendChild(main); main.appendChild(root);
    const pied = document.querySelector(".site-pied"); if (pied) main.appendChild(pied);
    const head = document.createElement("div"); head.className = "vh-head";
    head.innerHTML = `<div class="vh-mobtete">${MONT("vh-g2")}<div><b>Valhalla 1.0</b><span>Desktrading &amp; suivi quotidien</span></div></div>
      <div><h1>Tableau de bord</h1><p>Suivi du portefeuille fictif et décisions de trading</p></div>
      <div class="vh-mode">Mode <button data-t="light" aria-label="Mode clair">${I.soleil}</button><button data-t="dark" aria-label="Mode sombre">${I.lune}</button></div>`;
    root.insertBefore(head, root.firstChild);
    const majMode = () => head.querySelectorAll("[data-t]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === document.documentElement.dataset.theme)));
    head.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => {
      document.documentElement.dataset.theme = b.dataset.t; try { localStorage.setItem("vh-theme", b.dataset.t); } catch (e) {}
      majMode(); document.querySelectorAll("[data-draw]").forEach((el) => { el.__done = false; }); window.dispatchEvent(new Event("hashchange"));
    }));
    majMode();
    const bas = document.createElement("nav"); bas.className = "vh-bas";
    bas.innerHTML = BAS.map(([k, t, s]) => `<button data-sec="${s}">${I[k]}<span>${t}</span></button>`).join("");
    document.body.appendChild(bas);
    document.querySelectorAll(".vh-nav button, .vh-bas button").forEach((b) => b.addEventListener("click", () => aller(b.dataset.sec)));
    document.addEventListener("click", () => setTimeout(marquer, 30));
    iconesKpi(); iconesTitres(); marquer();
    document.addEventListener("dash:data", () => { iconesTitres(); iconesKpi(); });
  }
  window.addEventListener("DOMContentLoaded", () => setTimeout(monter, 0));
})();
