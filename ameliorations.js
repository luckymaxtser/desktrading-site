/* site/ameliorations.js — améliorations propres au site public (chargé après la page du tableau de bord) :
   1) choix de la période (boutons, dates, molette pour zoomer, glisser pour se déplacer) et des versions affichées ;
   2) nuage Ichimoku coloré (vert haussier, rouge baissier) ;
   3) carte « capacité des stratégies » dans l'onglet Performance ;
   4) schéma de l'architecture de Valhalla 1.0. */
(function () {
  const DT = window.DT || {};
  const DAY = 864e5;
  const fr = d3.timeFormatLocale({dateTime: "%A %e %B %Y à %X", date: "%d/%m/%Y", time: "%H:%M:%S", periods: ["", ""],
    days: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"], shortDays: ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."],
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    shortMonths: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]});
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

  /* ---------- 1. période et versions ---------- */
  const CARTES = [
    {id: "graph-capital", ds: {capital: "date"}, cache: ["[data-rg]", "#btn-btc"],
     series: [["v51", "Version v5.1", ["perte_v51"]], ["v5", "Version v5", ["perte_v5"]], ["v3", "Version v3", ["perte_v3"]], ["btc", "BTC acheté et gardé", []]]},
    {id: "graph-etf-capital", ds: {etf_capital: "date"}, cache: ["[data-erg]", "#btn-ev2"],
     series: [["A", "Version A (2×)", ["perte_A"]], ["A1", "A sans levier", ["perte_A1"]], ["A_v2", "A v2", ["perte_A_v2"]], ["spy", "SPY", []]]},
    {id: "graph-mx-capital", ds: {melange_capital: "date", melange_reequilibrages: "date_decision"},
     series: [["melange", "Mélange 60/40", []], ["etf_seul", "ETF A ×1,5 seul", []], ["crypto_seule", "Crypto v5.1 seule", []]]},
    {id: "graph-ichimoku", ds: {ichimoku: "j"}, defaut: 240},
    {id: "graph-signaux", ds: {signaux_4h: "t"}, defaut: 120},
    {id: "graph-etf-signaux", ds: {etf_signaux: "date"}},
  ];
  const PRESETS = [["1M", 31], ["3M", 92], ["6M", 183], ["1A", 366], ["2A", 731], ["Tout", 0]];

  function etendue(c) {
    let lo = Infinity, hi = -Infinity;
    for (const [id, f] of Object.entries(c.ds)) { const e = dash.extent(id, f); if (e) { lo = Math.min(lo, e[0]); hi = Math.max(hi, e[1]); } }
    return isFinite(lo) ? [lo, hi] : null;
  }
  let raf = {};
  function redessiner(c) { cancelAnimationFrame(raf[c.id]); raf[c.id] = requestAnimationFrame(() => { dash.redrawCard(c.id); majBarre(c); }); }
  function fixer(c, t0, t1) {
    const v = dash.view(c.id), E = c.E; if (!v || !E) return;
    const span = Math.max(t1 - t0, 5 * DAY);
    if (span >= E[1] - E[0]) { t0 = E[0]; t1 = E[1]; }
    else { if (t0 < E[0]) { t0 = E[0]; t1 = t0 + span; } if (t1 > E[1]) { t1 = E[1]; t0 = t1 - span; } }
    v.t0 = t0; v.t1 = t1; redessiner(c);
  }
  function majBarre(c) {
    const v = dash.view(c.id), b = c.barre; if (!v || !b) return;
    b.querySelector(".pv-du").value = iso(v.t0); b.querySelector(".pv-au").value = iso(v.t1);
    const span = (v.t1 - v.t0) / DAY;
    b.querySelectorAll(".pv-pre").forEach((x) => {
      const d = +x.dataset.j; x.setAttribute("aria-pressed", String(d ? Math.abs(span - d) < 2 && Math.abs(v.t1 - c.E[1]) < DAY : v.t0 <= c.E[0] && v.t1 >= c.E[1]));
    });
  }
  function installer(c) {
    const carte = document.getElementById(c.id); if (!carte) return;
    c.E = etendue(c); if (!c.E) return;
    const v = {fields: c.ds, t0: c.E[0], t1: c.E[1], hide: new Set()};
    if (c.defaut) v.t0 = Math.max(c.E[0], c.E[1] - c.defaut * DAY);
    dash.view(c.id, v);
    (c.cache || []).forEach((sel) => carte.querySelectorAll(sel).forEach((x) => { x.style.display = "none"; }));
    const b = document.createElement("div"); b.className = "pv-barre";
    b.innerHTML = `<div class="pv-ligne"><span class="pv-groupe">${PRESETS.map(([t, j]) => `<button class="pv-btn pv-pre" data-j="${j}">${t}</button>`).join("")}</span>
      <span class="pv-groupe pv-dates"><label>du <input type="date" class="pv-du"></label><label>au <input type="date" class="pv-au"></label></span></div>
      ${c.series ? `<div class="pv-ligne pv-series">${c.series.map(([col, lab]) => `<button class="pv-btn pv-serie" data-col="${col}" aria-pressed="true"><i></i>${lab}</button>`).join("")}</div>` : ""}
      <div class="pv-aide">Molette (ou boutons) pour zoomer · glisser pour se déplacer dans le temps · double-clic pour tout revoir</div>`;
    const fig = carte.querySelector(".dt-fig");
    fig.parentNode.insertBefore(b, fig);
    c.barre = b;
    b.querySelectorAll(".pv-pre").forEach((x) => x.addEventListener("click", () => {
      const j = +x.dataset.j; fixer(c, j ? c.E[1] - j * DAY : c.E[0], c.E[1]);
    }));
    const du = b.querySelector(".pv-du"), au = b.querySelector(".pv-au");
    du.min = au.min = iso(c.E[0]); du.max = au.max = iso(c.E[1]);
    const dates = () => { const a = Date.parse(du.value + "T00:00:00Z"), z = Date.parse(au.value + "T23:59:59Z"); if (isFinite(a) && isFinite(z) && z > a) fixer(c, a, z); };
    du.addEventListener("change", dates); au.addEventListener("change", dates);
    b.querySelectorAll(".pv-serie").forEach((x) => x.addEventListener("click", () => {
      const on = x.getAttribute("aria-pressed") !== "true"; x.setAttribute("aria-pressed", String(on));
      const s = c.series.find((q) => q[0] === x.dataset.col), cols = [s[0], ...s[2]];
      cols.forEach((k) => (on ? v.hide.delete(k) : v.hide.add(k))); v.cache = {}; redessiner(c);
    }));
    carte.querySelectorAll(".dt-fig").forEach((f) => gestes(c, f));
    majBarre(c);
  }
  function gestes(c, f) {
    f.style.touchAction = "pan-y"; f.style.cursor = "grab";
    const frac = (ev) => { const r = f.getBoundingClientRect(); return Math.min(1, Math.max(0, (ev.clientX - r.left - 46) / Math.max(50, r.width - 46 - 100))); };
    f.addEventListener("wheel", (ev) => {
      const v = dash.view(c.id); if (!v) return; ev.preventDefault();
      const k = ev.deltaY > 0 ? 1.25 : 0.8, p = frac(ev), tm = v.t0 + p * (v.t1 - v.t0), span = (v.t1 - v.t0) * k;
      fixer(c, tm - p * span, tm + (1 - p) * span);
    }, {passive: false});
    let drag = null;
    f.addEventListener("pointerdown", (ev) => { if (ev.button) return; const v = dash.view(c.id); drag = {x: ev.clientX, t0: v.t0, t1: v.t1, w: f.getBoundingClientRect().width - 146}; f.style.cursor = "grabbing"; });
    window.addEventListener("pointermove", (ev) => {
      if (!drag) return; const dx = ev.clientX - drag.x; if (Math.abs(dx) < 3) return;
      const dt = -dx / Math.max(50, drag.w) * (drag.t1 - drag.t0); fixer(c, drag.t0 + dt, drag.t1 + dt);
    });
    window.addEventListener("pointerup", () => { drag = null; f.style.cursor = "grab"; });
    f.addEventListener("dblclick", () => fixer(c, c.E[0], c.E[1]));
  }

  /* ---------- 2. nuage Ichimoku coloré ---------- */
  function ichimoku(el) {
    const {f0, num, rows, ok, svgIn, placeTip, failText, parseDay, fmtDay, C} = DT;
    if (!ok("ichimoku")) return failText(el, "ichimoku");
    const sel = document.getElementById("ichi-actif"), act = sel ? sel.value : "BTC";
    const d = rows("ichimoku").filter((r) => r.actif === act).map((r) => ({t: parseDay(r.j), o: +r.o, h: +r.h, l: +r.l, c: +r.c, tk: num(r.tenkan), kj: num(r.kijun),
      sa: num(r.senkou_a), sb: num(r.senkou_b)}));
    if (!d.length) return failText(el, "ichimoku");
    const {svg, tip, W, H} = svgIn(el, 380);
    svg.attr("aria-label", `Prix journalier de ${act} avec nuage Ichimoku coloré`);
    const m = {t: 10, r: 64, b: 24, l: 8};
    const x = d3.scaleUtc().domain(d3.extent(d, (r) => r.t)).range([m.l, W - m.r]);
    const vals = d.flatMap((r) => [r.l, r.h, r.sa, r.sb]).filter(isFinite);
    const y = d3.scaleLinear().domain(d3.extent(vals)).nice().range([H - m.b, m.t]);
    svg.append("g").attr("class", "grid").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(6).tickSize(-(W - m.l - m.r)).tickFormat("")).call((g) => g.select(".domain").remove());
    svg.append("g").attr("class", "axis").attr("transform", `translate(${W - m.r},0)`).call(d3.axisRight(y).ticks(6).tickFormat(f0)).call((g) => g.select(".domain").remove());
    const span = (x.domain()[1] - x.domain()[0]) / DAY;
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(W < 520 ? 4 : 8).tickFormat(fr.format(span < 100 ? "%d %b" : "%b %y")));
    const nuage = (haussier) => d3.area().defined((r, i) => {
      if (!isFinite(r.sa) || !isFinite(r.sb)) return false;
      const up = r.sa >= r.sb, nx = d[i + 1], pv = d[i - 1];
      return up === haussier || (nx && isFinite(nx.sa) && (nx.sa >= nx.sb) === haussier) || (pv && isFinite(pv.sa) && (pv.sa >= pv.sb) === haussier);
    }).x((r) => x(r.t)).y0((r) => y(haussier ? Math.min(r.sa, r.sb) : Math.max(r.sa, r.sb))).y1((r) => y(haussier ? Math.max(r.sa, r.sb) : Math.min(r.sa, r.sb))).curve(d3.curveStepAfter);
    svg.append("path").datum(d.map((r) => (r.sa >= r.sb ? r : {...r, sa: NaN}))).attr("d", nuage(true)).style("fill", "color-mix(in srgb, var(--up) 28%, transparent)");
    svg.append("path").datum(d.map((r) => (r.sa < r.sb ? r : {...r, sa: NaN}))).attr("d", nuage(false)).style("fill", "color-mix(in srgb, var(--dn) 26%, transparent)");
    for (const [k, col, w] of [["sa", "var(--up)", 0.8], ["sb", "var(--dn)", 0.8]])
      svg.append("path").datum(d.filter((r) => isFinite(r[k]))).attr("d", d3.line().x((r) => x(r.t)).y((r) => y(r[k])).curve(d3.curveStepAfter))
        .style("fill", "none").style("stroke", col).style("stroke-width", w).style("opacity", 0.7);
    const bw = Math.max(1, (W - m.l - m.r) / d.length * 0.7);
    svg.append("g").selectAll("line").data(d).join("line").attr("x1", (r) => x(r.t)).attr("x2", (r) => x(r.t)).attr("y1", (r) => y(r.h)).attr("y2", (r) => y(r.l))
      .style("stroke", (r) => (r.c >= r.o ? "var(--up)" : "var(--dn)"));
    svg.append("g").selectAll("rect").data(d).join("rect").attr("x", (r) => x(r.t) - bw / 2).attr("width", bw)
      .attr("y", (r) => y(Math.max(r.o, r.c))).attr("height", (r) => Math.max(1, Math.abs(y(r.o) - y(r.c)))).style("fill", (r) => (r.c >= r.o ? "var(--up)" : "var(--dn)"));
    const ln = (k, col, nom) => {
      const dd = d.filter((r) => isFinite(r[k]));
      svg.append("path").datum(dd).attr("d", d3.line().x((r) => x(r.t)).y((r) => y(r[k]))).style("fill", "none").style("stroke", col).style("stroke-width", 1.6);
      const lr = dd[dd.length - 1]; if (lr) svg.append("text").attr("x", W - m.r + 6).attr("y", y(lr[k]) + (k === "tk" ? 14 : -6)).text(nom).style("fill", col).style("font-weight", 600);
    };
    ln("kj", C()[1], "Kijun"); ln("tk", C()[0], "Tenkan");
    const cross = svg.append("line").style("stroke", "var(--cds-chart-reference)").style("display", "none").attr("y1", m.t).attr("y2", H - m.b);
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).style("fill", "transparent")
      .on("pointermove", (ev) => { const [px, py] = d3.pointer(ev); const r = d[d3.bisector((q) => q.t).center(d, x.invert(px))];
        cross.style("display", null).attr("x1", x(r.t)).attr("x2", x(r.t));
        const etat = isFinite(r.sa) && isFinite(r.sb) ? (r.sa >= r.sb ? "nuage haussier" : "nuage baissier") : "";
        const pos = isFinite(r.sa) && isFinite(r.sb) ? (r.c > Math.max(r.sa, r.sb) ? "prix au-dessus du nuage" : r.c < Math.min(r.sa, r.sb) ? "prix sous le nuage" : "prix dans le nuage") : "";
        placeTip(tip, el, px, py, `<b>${fmtDay(r.t)}</b><br>Ouv. ${f0(r.o)} · Haut ${f0(r.h)} · Bas ${f0(r.l)} · Clôt. ${f0(r.c)}<br>Tenkan ${f0(r.tk)} · Kijun ${f0(r.kj)}<br>Senkou A ${f0(r.sa)} · Senkou B ${f0(r.sb)}<br>${etat}${pos ? " · " + pos : ""}`); })
      .on("pointerleave", () => { cross.style("display", "none"); tip.style("display", "none"); });
  }

  /* recul crypto : ne dessine que les versions affichées */
  function reculCrypto(el) {
    const {f0, f1, num, rows, ok, svgIn, placeTip, failText, parseDay, fmtDay, C} = DT;
    if (!ok("capital")) return failText(el, "capital");
    const d = rows("capital").map((r) => ({t: parseDay(r.date), a: num(r.perte_v51), m: num(r.perte_v5), s: num(r.perte_v3)}));
    if (!d.length) return failText(el, "capital");
    const S3 = [["a", "v5.1", "var(--dn)"], ["m", "v5", C()[2]], ["s", "v3", C()[1]]].filter(([k]) => d.some((r) => isFinite(r[k])));
    const {svg, tip, W, H} = svgIn(el, 150);
    const m = {t: 6, r: W < 520 ? 70 : 104, b: 22, l: 46};
    const x = d3.scaleUtc().domain(d3.extent(d, (r) => r.t)).range([m.l, W - m.r]);
    const lo = d3.min(d, (r) => d3.min(S3, ([k]) => (isFinite(r[k]) ? r[k] : 0))) ?? -5;
    const y = d3.scaleLinear().domain([Math.min(-5, lo), 0]).nice().range([H - m.b, m.t]);
    const span = (x.domain()[1] - x.domain()[0]) / DAY;
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(3).tickFormat((v) => f0(v) + " %")).call((g) => g.select(".domain").remove());
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(W < 520 ? 4 : 7).tickFormat(fr.format(span < 100 ? "%d %b" : "%b %y")));
    S3.forEach(([k, nom, col], i) => {
      const dd = d.filter((r) => isFinite(r[k]));
      if (k === "a") svg.append("path").datum(dd).attr("d", d3.area().x((r) => x(r.t)).y0(y(0)).y1((r) => y(r[k]))).style("fill", "color-mix(in srgb, var(--dn) 30%, transparent)");
      else svg.append("path").datum(dd).attr("d", d3.line().x((r) => x(r.t)).y((r) => y(r[k]))).style("fill", "none").style("stroke", col).style("stroke-width", 1.2).style("stroke-dasharray", k === "m" ? "4 2" : null);
      svg.append("text").attr("x", W - m.r + 6).attr("y", m.t + 12 + 16 * i).text(nom).style("fill", col).style("font-weight", 600);
    });
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).style("fill", "transparent")
      .on("pointermove", (ev) => { const [px, py] = d3.pointer(ev); const r = d[d3.bisector((q) => q.t).center(d, x.invert(px))];
        placeTip(tip, el, px, py, `<b>${fmtDay(r.t)}</b><br>` + S3.map(([k, nom]) => `Version ${nom} : ${f1(r[k])} %`).join("<br>")); })
      .on("pointerleave", () => tip.style("display", "none"));
  }

  /* ---------- 3. capacité des stratégies ---------- */
  function carteCapacite(section, id) {
    const s = document.getElementById(section); if (!s || document.getElementById(id)) return;
    const c = document.createElement("div"); c.className = "dt-card dt-sec"; c.id = id;
    c.innerHTML = `<h2 class="dt-h2">Capacité des stratégies</h2>
      <p class="dt-sub">Rendement par an que garderait chaque stratégie selon le capital investi, une fois payé l'impact de ses propres ordres sur les prix.</p>
      <div class="dt-fig" data-draw="capacite" style="min-height:320px"></div>
      <div class="pv-tab" data-draw="capacite-t"></div>
      <p class="pv-note">Comment lire ce graphique : plus le capital est gros, plus chaque ordre pèse dans le volume échangé chaque jour, et plus il fait monter le prix quand on achète (ou baisser quand on vend). Ce coût caché, l'impact de marché, grandit comme la racine carrée de la taille de l'ordre. La courbe part du rendement de la stratégie (à gauche, presque sans impact) et descend quand le capital grossit. La « capacité » est le capital à partir duquel l'impact mange une part notable du rendement : les points marquent 10 %, 25 % et 50 % de rendement perdu. Estimation d'ordre de grandeur : modèle classique en racine carrée (coût ≈ volatilité du jour × √(ordre ÷ volume quotidien)), ordres reconstitués à partir des changements de position (crypto v5.1 depuis 2025, ETF A depuis 2017), volume crypto pris sur Binance au comptant seulement (le marché réel, perpétuels compris, est bien plus profond, donc la capacité crypto est sous-estimée). Ce n'est pas une prévision ni un conseil financier.</p>`;
    s.appendChild(c);
  }
  function capacite(el) {
    const {f0, f1, num, rows, ok, svgIn, placeTip, failText, C} = DT;
    if (!ok("dg_capacite")) return failText(el, "dg_capacite");
    const R = rows("dg_capacite").map((r) => ({m: r.marche, c: num(r.capital), n: num(r.rendement_net_pct_an), b: num(r.rendement_brut_pct_an), i: num(r.impact_pct_an), p: num(r.participation_mediane_pct)}));
    const marches = [...new Set(R.map((r) => r.m))], col = {}; marches.forEach((m, i) => { col[m] = C()[i]; });
    const res = ok("dg_capacite_resume") ? rows("dg_capacite_resume") : [];
    const {svg, tip, W, H} = svgIn(el, 320);
    const m = {t: 14, r: W < 520 ? 90 : 130, b: 34, l: 46};
    const x = d3.scaleLog().domain([1e4, 1e10]).range([m.l, W - m.r]);
    const YMIN = -20;
    const y = d3.scaleLinear().domain([YMIN, d3.max(R, (r) => r.b) * 1.08]).nice().range([H - m.b, m.t]).clamp(true);
    svg.append("defs").append("clipPath").attr("id", "pv-clip-" + el.closest(".dt-card").id).append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b);
    svg.append("g").attr("class", "grid").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(6).tickSize(-(W - m.l - m.r)).tickFormat("")).call((g) => g.select(".domain").remove());
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(6).tickFormat((v) => f0(v) + " %")).call((g) => g.select(".domain").remove());
    const lab = (v) => (v >= 1e9 ? f0(v / 1e9) + " Md" : v >= 1e6 ? f0(v / 1e6) + " M" : f0(v / 1e3) + " k");
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues([1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10]).tickFormat((v) => lab(v) + " $"));
    svg.append("text").attr("x", W - m.r).attr("y", H - 4).attr("text-anchor", "end").text("capital investi (échelle logarithmique)");
    svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(0)).attr("y2", y(0)).style("stroke", "var(--cds-chart-reference)").style("stroke-dasharray", "3 3");
    for (const mk of marches) {
      const d = R.filter((r) => r.m === mk);
      svg.append("path").datum(d.filter((r) => r.n >= YMIN - 5)).attr("d", d3.line().x((r) => x(r.c)).y((r) => y(r.n))).style("fill", "none").style("stroke", col[mk]).style("stroke-width", 2.2);
      svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(d[0].b)).attr("y2", y(d[0].b)).style("stroke", col[mk]).style("stroke-dasharray", "2 4").style("opacity", 0.6);
      const rr = res.find((q) => q.marche === mk);
      if (rr) for (const p of [10, 25, 50]) { const cap = num(rr[`capital_perte_${p}pct`]); if (!isFinite(cap)) continue;
        const yy = d[0].b * (1 - p / 100);
        svg.append("circle").attr("cx", x(cap)).attr("cy", y(yy)).attr("r", 4.5).style("fill", col[mk]).style("stroke", "var(--color-bg)").style("stroke-width", 1.5);
        svg.append("text").attr("x", x(cap) + 6).attr("y", y(yy) - 6).text(`−${p} %`).style("fill", col[mk]); }
      svg.append("text").attr("x", W - m.r + 6).attr("y", y(Math.max(YMIN, d[d.length - 1].n)) + 4).text(mk).style("fill", col[mk]).style("font-weight", 600);
    }
    const cross = svg.append("line").style("stroke", "var(--cds-chart-reference)").style("display", "none").attr("y1", m.t).attr("y2", H - m.b);
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).style("fill", "transparent")
      .on("pointermove", (ev) => { const [px, py] = d3.pointer(ev), cv = x.invert(px);
        const lignes = marches.map((mk) => { const d = R.filter((r) => r.m === mk); const r = d[d3.bisector((q) => q.c).center(d, cv)];
          return `<span style="color:${col[mk]}">■</span> ${mk} : ${f1(r.n)} %/an (impact ${f1(r.i)} pt) · ordre médian ${r.p < 0.01 ? "< 0,01" : f1(r.p)} % du volume`; });
        cross.style("display", null).attr("x1", px).attr("x2", px);
        placeTip(tip, el, px, py, `<b>Capital ${lab(cv)} $</b><br>${lignes.join("<br>")}`); })
      .on("pointerleave", () => { cross.style("display", "none"); tip.style("display", "none"); });
  }
  function capaciteTable(el) {
    const {num, rows, ok, f1} = DT; el.innerHTML = ""; if (!ok("dg_capacite_resume")) return;
    const lab = (v) => (!isFinite(v) ? "–" : v >= 1e9 ? f1(v / 1e9) + " Md$" : v >= 1e6 ? f1(v / 1e6) + " M$" : f1(v / 1e3) + " k$");
    const t = d3.select(el).append("table").attr("class", "dt-table");
    t.append("thead").append("tr").selectAll("th").data(["Stratégie", "Rendement brut / an", "Sharpe", "−10 % de rendement à", "−25 % à", "−50 % à"]).join("th").text((d) => d);
    for (const r of rows("dg_capacite_resume")) {
      const tr = t.append("tr");
      [r.marche, f1(num(r.rendement_brut_pct_an)) + " %", f1(num(r.sharpe_brut)), lab(num(r.capital_perte_10pct)), lab(num(r.capital_perte_25pct)), lab(num(r.capital_perte_50pct))]
        .forEach((v) => tr.append("td").text(v));
    }
  }

  /* ---------- 4. schéma de l'architecture ---------- */
  const ARBRE = {titre: "Valhalla 1.0 · figée le 15/12/2026", branches: [
    {nom: "Crypto v5.1", sous: "BTC · ETH · SOL", cls: "a", etapes: [
      ["Données", "bougies 4 h et journalières, décision à 00:00 UTC"], ["Tendance", "momentum 10 / 30 / 90 j, plafonné à ±2"],
      ["Retournement", "régression logistique : × (1 − 2p)/(1 − 2b)"], ["Ichimoku", "bonus +20 % nuage, +10 % croisement"],
      ["Rentrée anticipée", "position partielle si la tendance 30 j s'est retournée"], ["Zones sans tendance", "dans le nuage hebdo : tendance coupée ; traversée : 3 semaines"],
      ["Dimensionnement", "volatilité cible 40 %, levier ×2, perpétuels"], ["Entrée à moitié", "pleine taille à +1 ATR et ADX en hausse, ou volume soutenu"],
      ["Frein de volatilité", "BTC 30 j > 75,8 % : positions × 0,5"], ["Coupe après rebond", "vendeur et +6 % en 24 h : vente à 0 pendant 3 j"],
      ["Exécution", "tolérance 25 %, stop 4 ATR · banc d'essai Deribit"]]},
    {nom: "ETF A v3", sous: "10 ETF · levier jusqu'à 2×", cls: "b", etapes: [
      ["Données", "séances journalières (Tiingo)"],
      ["Trois moteurs additionnés", "• Tendance H3 avec règles des zones sans tendance\n• Achat après panique\n• Double 7 protégé (SPY au-dessus de sa moyenne 200 j)"],
      ["Dimensionnement", "volatilité cible 25 %, plafond de levier 2×"], ["Exécution", "ordres à l'ouverture · compte paper Alpaca"]]},
    {nom: "Mélange 60/40", sous: "virtuel · calcul seulement", cls: "c", etapes: [
      ["Jambes", "60 % ETF A au levier ×1,5 · 40 % crypto v5.1"], ["Rééquilibrage", "hors de 35–45 % de crypto : retour à 60/40 (0,2 %, 1 jour)"],
      ["Suivi", "depuis 100 000 $ au 14/12/2026, bandes Monte-Carlo"]]}]};
  function schema(section, id) {
    const s = document.getElementById(section); if (!s || document.getElementById(id)) return;
    const c = document.createElement("div"); c.className = "dt-card dt-sec"; c.id = id;
    c.innerHTML = `<h2 class="dt-h2">Architecture de Valhalla 1.0</h2><p class="dt-sub">Chaque colonne se lit de haut en bas : des données à l'ordre envoyé. Les détails et paramètres suivent plus bas.</p>
      <div class="pv-arbre"><div class="pv-racine">${ARBRE.titre}</div><div class="pv-branches">${ARBRE.branches.map((b) => `
        <div class="pv-branche pv-${b.cls}"><div class="pv-tete"><b>${b.nom}</b><span>${b.sous}</span></div>
          ${b.etapes.map(([t, x]) => `<div class="pv-fleche"></div><div class="pv-etape"><b>${t}</b><span>${x.replace(/\n/g, "<br>")}</span></div>`).join("")}</div>`).join("")}
      </div></div>`;
    s.insertBefore(c, s.firstChild);
  }

  /* ---------- montage ---------- */
  dash.draw("ichichart", ichimoku);
  dash.draw("dd", reculCrypto);
  dash.draw("capacite", capacite);
  dash.draw("capacite-t", capaciteTable);
  carteCapacite("performance", "carte-capacite-crypto");
  carteCapacite("etf-performance", "carte-capacite-etf");
  schema("architecture", "schema-valhalla-crypto");
  schema("etf-architecture", "schema-valhalla-etf");
  document.addEventListener("dash:data", () => CARTES.forEach((c) => { if (!dash.view(c.id)) installer(c); }));
})();
