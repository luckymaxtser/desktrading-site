/* Section « Robustesse » des onglets Diagnostic (crypto v5 et ETF A).
   Données : data/robustesse.json (research/138_robustesse_site.py). */
(function () {
  const NF = (d) => (v) => (v == null || !isFinite(v) ? "–" : v.toFixed(d).replace(".", ",").replace("-", "−"));
  const f1 = NF(1), f2 = NF(2), sg = (v) => (v > 0 ? "+" : "") + f1(v);
  const ACC = "var(--vh-accent, #f2902b)";
  let DATA = null;

  function boite(el, H) {
    const W = Math.max(300, el.clientWidth || 640); el.innerHTML = "";
    const svg = d3.select(el).append("svg").attr("width", W).attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);
    const tip = d3.select(el).append("div").attr("class", "dt-tip").style("display", "none");
    const show = (ev, html) => { const [x, y] = d3.pointer(ev, el); tip.style("display", null).html(html);
      const w = tip.node().offsetWidth; tip.style("left", Math.max(0, Math.min(W - w, x + 14)) + "px").style("top", Math.max(0, y - 10) + "px"); };
    return {svg, W, show, hide: () => tip.style("display", "none")};
  }
  const txt = (g, x, y, s, o = {}) => { const t = g.append("text").attr("x", x).attr("y", y).text(s);
    for (const [k, v] of Object.entries(o)) (k.startsWith("_") ? t.style(k.slice(1), v) : t.attr(k, v)); return t; };

  /* 1. carte de sensibilité : Sharpe quand un réglage est multiplié par 0,5 à 1,5 */
  function sens(el, M, seuil) {
    const R = M.sens, B = M.base, noms = [...new Set(R.map((r) => r.p))];
    const ecart = (p) => { const s = R.filter((r) => r.p === p); return d3.max(s, (r) => Math.abs(r.a - B.a)) + d3.max(s, (r) => Math.abs(r.b - B.b)); };
    noms.sort((u, w) => ecart(w) - ecart(u));
    const etroit = (el.clientWidth || 640) < 620, lw = etroit ? 150 : 230, rh = 24, y0 = 46, H = y0 + noms.length * rh + 40;
    const {svg, W, show, hide} = boite(el, H);
    const pw = (W - lw - 30) / 2, pans = [{k: "a", x0: lw + 10, t: B.pa}, {k: "b", x0: lw + 20 + pw, t: B.pb}];
    const op = {0.5: 0.25, 0.75: 0.5, 1.25: 0.78, 1.5: 1};
    for (const P of pans) {
      const v = R.map((r) => r[P.k]).concat([B[P.k]]);
      const x = d3.scaleLinear().domain([d3.min(v) - 0.03, d3.max(v) + 0.03]).nice().range([P.x0 + 6, P.x0 + pw - 6]); P.x = x;
      txt(svg, P.x0 + 6, 14, P.t, {"_font-weight": 600, _fill: "var(--color-fg)"});
      for (const t of x.ticks(5)) { svg.append("line").attr("x1", x(t)).attr("x2", x(t)).attr("y1", y0 - 4).attr("y2", H - 34).style("stroke", "var(--cds-chart-grid)");
        txt(svg, x(t), H - 20, (x.domain()[1] - x.domain()[0] < 0.5 ? f2 : f1)(t), {"text-anchor": "middle"}); }
      svg.append("line").attr("x1", x(B[P.k])).attr("x2", x(B[P.k])).attr("y1", y0 - 10).attr("y2", H - 34).style("stroke", "var(--cds-chart-reference)").style("stroke-dasharray", "4 3");
      txt(svg, x(B[P.k]), y0 - 14, "actuel " + f2(B[P.k]), {"text-anchor": "middle"});
    }
    noms.forEach((p, i) => {
      const y = y0 + i * rh + rh / 2, s = R.filter((r) => r.p === p), chaud = ecart(p) > seuil;
      txt(svg, lw, y + 4, etroit && p.length > 24 ? p.slice(0, 23) + "…" : p, {"text-anchor": "end", _fill: chaud ? "var(--color-fg)" : "var(--color-fg-muted)", "_font-weight": chaud ? 600 : 400});
      if (i % 2 === 0) svg.insert("rect", ":first-child").attr("x", 0).attr("y", y - rh / 2).attr("width", W).attr("height", rh).style("fill", "var(--color-panel)").style("opacity", 0.5);
      for (const P of pans) {
        const vs = s.map((r) => r[P.k]);
        svg.append("line").attr("x1", P.x(d3.min(vs))).attr("x2", P.x(d3.max(vs))).attr("y1", y).attr("y2", y).style("stroke", "var(--cds-chart-muted)").style("stroke-width", 2);
        for (const r of s) svg.append("circle").attr("cx", P.x(r[P.k])).attr("cy", y).attr("r", 5).style("fill", ACC).style("fill-opacity", op[r.f]).style("stroke", ACC)
          .on("pointermove", (ev) => show(ev, `<b>${p}</b><br>× ${String(r.f).replace(".", ",")} (${r.v})<br>${P.t} : Sharpe ${f2(r[P.k])} (actuel ${f2(B[P.k])})`)).on("pointerleave", hide);
      }
    });
    const lg = svg.append("g").attr("transform", `translate(${lw + 10},${H - 6})`);
    txt(lg, 0, 0, "facteur appliqué :");
    [0.5, 0.75, 1.25, 1.5].forEach((f, j) => { lg.append("circle").attr("cx", 110 + j * 58).attr("cy", -4).attr("r", 5).style("fill", ACC).style("fill-opacity", op[f]).style("stroke", ACC);
      txt(lg, 118 + j * 58, 0, "× " + String(f).replace(".", ",")); });
  }

  /* 2. date de départ : rendement sur 12 mois et par an sur 36 mois selon le mois d'entrée */
  function departs(el, M) {
    const d = M.departs.map((r) => ({...r, t: d3.timeParse("%Y-%m")(r.d)}));
    const {svg, W, show, hide} = boite(el, 300), m = {t: 26, r: 14, b: 26, l: 54}, H = 300;
    const L = (v) => Math.log(1 + v / 100), all = d.flatMap((r) => (r.b == null ? [r.a] : [r.a, r.b]));
    const y = d3.scaleLinear().domain([L(d3.min(all)) - 0.03, L(d3.max(all)) + 0.03]).range([H - m.b, m.t]);
    const x = d3.scaleTime().domain(d3.extent(d, (r) => r.t)).range([m.l, W - m.r]);
    const ticks = [-20, 0, 10, 25, 50, 100, 200, 400].filter((t) => L(t) >= y.domain()[0] && L(t) <= y.domain()[1]);
    for (const t of ticks) { svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(L(t))).attr("y2", y(L(t))).style("stroke", t === 0 ? "var(--cds-chart-axis)" : "var(--cds-chart-grid)");
      txt(svg, m.l - 6, y(L(t)) + 4, (t > 0 ? "+" : t < 0 ? "−" : "") + Math.abs(t) + " %", {"text-anchor": "end"}); }
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(W < 500 ? 5 : 9).tickFormat(d3.timeFormat("%Y")));
    const ln = (k) => d3.line().defined((r) => r[k] != null).x((r) => x(r.t)).y((r) => y(L(r[k])));
    svg.append("path").datum(d).attr("d", ln("a")).style("fill", "none").style("stroke", ACC).style("stroke-opacity", 0.4).style("stroke-width", 1.5);
    svg.append("path").datum(d).attr("d", ln("b")).style("fill", "none").style("stroke", ACC).style("stroke-width", 2.6);
    for (const r of d.filter((q) => q.a < 0)) svg.append("circle").attr("cx", x(r.t)).attr("cy", y(L(r.a))).attr("r", 3).style("fill", "var(--color-bad)");
    const lg = svg.append("g").attr("transform", `translate(${m.l},12)`);
    lg.append("line").attr("x2", 20).attr("y1", -4).attr("y2", -4).style("stroke", ACC).style("stroke-opacity", 0.4).style("stroke-width", 1.5); txt(lg, 26, 0, "sur 12 mois");
    lg.append("line").attr("x1", 110).attr("x2", 130).attr("y1", -4).attr("y2", -4).style("stroke", ACC).style("stroke-width", 2.6); txt(lg, 136, 0, "par an sur 36 mois");
    lg.append("circle").attr("cx", 270).attr("cy", -4).attr("r", 3).style("fill", "var(--color-bad)"); txt(lg, 278, 0, "départ perdant sur 12 mois");
    const cross = svg.append("line").style("stroke", "var(--cds-chart-reference)").style("display", "none").attr("y1", m.t).attr("y2", H - m.b);
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).style("fill", "transparent")
      .on("pointermove", (ev) => { const [px] = d3.pointer(ev); const r = d[d3.bisector((q) => q.t).center(d, x.invert(px))];
        cross.style("display", null).attr("x1", x(r.t)).attr("x2", x(r.t));
        show(ev, `<b>Départ ${r.d}</b><br>12 mois : ${sg(r.a)} %<br>36 mois : ${r.b == null ? "pas encore 3 ans" : sg(r.b) + " % par an"}`); })
      .on("pointerleave", () => { cross.style("display", "none"); hide(); });
  }
  function departsTable(el, M) {
    const d = M.departs, ligne = (k) => { const s = d.filter((r) => r[k] != null), pire = d3.least(s, (r) => r[k]);
      return [Math.round(100 * s.filter((r) => r[k] < 0).length / s.length) + " %", sg(pire[k]) + " %" + (k === "b" ? " par an" : "") + ` (départ ${pire.d})`, sg(d3.median(s, (r) => r[k])) + " %" + (k === "b" ? " par an" : ""), s.length]; };
    tableau(el, ["Durée", "Départs perdants", "Pire cas", "Médiane", "Départs"], [["12 mois", ...ligne("a")], ["36 mois", ...ligne("b")]]);
  }

  /* 3. ordre des trades : ordre réel contre 5 000 ordres tirés au hasard */
  function ordre(el, M) {
    const R = M.mc, etroit = (el.clientWidth || 640) < 620, lw = etroit ? 110 : 190, rh = 58, y0 = 40, H = y0 + R.length * rh + 30;
    const {svg, W, show, hide} = boite(el, H), pw = (W - lw - 30) / 2;
    const pans = [{k: "d", x0: lw + 10, t: "Pire recul", max: Math.ceil(d3.max(R, (r) => -Math.min(r.rd, r.d100)) / 10) * 10, u: (v) => "−" + f1(v) + " %"},
      {k: "s", x0: lw + 20 + pw, t: "Plus longue série perdante", max: Math.ceil(d3.max(R, (r) => Math.max(r.rs, r.s100)) / 10) * 10, u: (v) => v + " positions"}];
    const v = (r, k, q) => (k === "d" ? -r[{r: "rd", m: "dm", 10: "d10", 100: "d100"}[q]] : r[{r: "rs", m: "sm", 10: "s10", 100: "s100"}[q]]);
    for (const P of pans) { P.x = d3.scaleLinear().domain([0, P.max]).range([P.x0 + 4, P.x0 + pw - 8]);
      txt(svg, P.x0 + 4, 14, P.t, {"_font-weight": 600, _fill: "var(--color-fg)"});
      for (const t of P.x.ticks(4)) { svg.append("line").attr("x1", P.x(t)).attr("x2", P.x(t)).attr("y1", y0 - 10).attr("y2", H - 26).style("stroke", "var(--cds-chart-grid)");
        txt(svg, P.x(t), H - 12, P.k === "d" ? (t ? "−" + t + " %" : "0") : String(t), {"text-anchor": "middle"}); } }
    R.forEach((r, i) => { const y = y0 + i * rh + 18;
      txt(svg, 0, y, r.p === "tout" ? "tout l'historique" : r.p, {_fill: "var(--color-fg)"});
      txt(svg, 0, y + 15, `${r.n} positions · pire que ${r.pct} %`, {"_font-size": "10px"});
      for (const P of pans) {
        const g = svg.append("g").on("pointermove", (ev) => show(ev, `<b>${r.p}</b> — ${P.t.toLowerCase()}<br>ordre réel : <b>${P.u(v(r, P.k, "r"))}</b><br>tirages : médiane ${P.u(v(r, P.k, "m"))}, 1 sur 10 ${P.u(v(r, P.k, 10))}, 1 sur 100 ${P.u(v(r, P.k, 100))}`)).on("pointerleave", hide);
        g.append("line").attr("x1", P.x(v(r, P.k, "m"))).attr("x2", P.x(v(r, P.k, 100))).attr("y1", y).attr("y2", y).style("stroke", "var(--cds-chart-muted)").style("stroke-opacity", 0.55).style("stroke-width", 9).style("stroke-linecap", "round");
        g.append("line").attr("x1", P.x(v(r, P.k, 10))).attr("x2", P.x(v(r, P.k, 10))).attr("y1", y - 9).attr("y2", y + 9).style("stroke", "var(--color-fg-muted)").style("stroke-width", 2);
        const hors = v(r, P.k, "r") > v(r, P.k, 100);
        g.append("circle").attr("cx", P.x(v(r, P.k, "r"))).attr("cy", y).attr("r", 6.5).style("fill", hors ? "var(--color-bad)" : ACC).style("stroke", "var(--color-bg)").style("stroke-width", 1.5);
        txt(g, P.x(v(r, P.k, "r")), y + 20, P.k === "d" ? "−" + f1(v(r, P.k, "r")) : String(v(r, P.k, "r")), {"text-anchor": "middle", _fill: hors ? "var(--color-bad)" : ACC, "_font-weight": 600});
      } });
  }

  /* 4. crypto : calendrier mensuel et lien avec le BTC */
  function calendrier(el, M) {
    const R = M.mois, ans = [...new Set(R.map((r) => r.t.slice(0, 4)))], mois = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
    const W0 = Math.max(640, el.clientWidth || 640), x0 = 44, cw = (W0 - x0 - 70) / 12, rh = 26, y0 = 22, H = y0 + ans.length * rh + 8;
    el.style.overflowX = "auto";
    const {svg, show, hide} = boite(el, H); svg.attr("width", W0).attr("viewBox", `0 0 ${W0} ${H}`);
    mois.forEach((m, j) => txt(svg, x0 + j * cw + cw / 2, 12, m, {"text-anchor": "middle"}));
    txt(svg, x0 + 12 * cw + 34, 12, "année", {"text-anchor": "middle", "_font-weight": 600, _fill: "var(--color-fg)"});
    for (const r of R) { const j = +r.t.slice(5, 7) - 1, i = ans.indexOf(r.t.slice(0, 4));
      svg.append("rect").attr("x", x0 + j * cw + 1).attr("y", y0 + i * rh + 1).attr("width", cw - 2).attr("height", rh - 2).attr("rx", 3)
        .style("fill", r.v5 > 0 ? "var(--color-ok)" : "var(--color-bad)").style("fill-opacity", Math.min(0.65, 0.1 + Math.abs(r.v5) / 55))
        .on("pointermove", (ev) => show(ev, `<b>${r.t}</b><br>v5 : ${sg(r.v5)} %${r.btc == null ? "" : `<br>BTC : ${sg(r.btc)} %`}`)).on("pointerleave", hide);
      txt(svg, x0 + j * cw + cw / 2, y0 + i * rh + rh / 2 + 4, sg(r.v5), {"text-anchor": "middle", "pointer-events": "none", _fill: "var(--color-fg)", "_font-weight": Math.abs(r.v5) >= 20 ? 600 : 400}); }
    ans.forEach((a, i) => { const s = R.filter((r) => r.t.startsWith(a)), tot = s.reduce((p, r) => p * (1 + r.v5 / 100), 1) - 1;
      txt(svg, x0 - 6, y0 + i * rh + rh / 2 + 4, a, {"text-anchor": "end", _fill: "var(--color-fg)"});
      txt(svg, x0 + 12 * cw + 34, y0 + i * rh + rh / 2 + 4, sg(tot * 100) + " %" + (s.length < 12 ? "*" : ""), {"text-anchor": "middle", "_font-weight": 600, _fill: "var(--color-fg)"}); });
  }
  function calendrierTable(el, M) {
    const R = M.mois, g = R.filter((r) => r.v5 > 0), p = R.filter((r) => r.v5 <= 0), rec = R.filter((r) => r.t >= "2023");
    const best = d3.greatest(R, (r) => r.v5), worst = d3.least(R, (r) => r.v5);
    tableau(el, ["Mesure (" + R.length + " mois)", "Crypto v5"], [
      ["Mois gagnants", Math.round(100 * g.length / R.length) + " % (depuis 2023 : " + Math.round(100 * rec.filter((r) => r.v5 > 0).length / rec.length) + " %)"],
      ["Rendement moyen / médian par mois", sg(d3.mean(R, (r) => r.v5)) + " % / " + sg(d3.median(R, (r) => r.v5)) + " %"],
      ["Gain moyen / perte moyenne", sg(d3.mean(g, (r) => r.v5)) + " % / " + sg(d3.mean(p, (r) => r.v5)) + " % (ratio " + f1(d3.mean(g, (r) => r.v5) / -d3.mean(p, (r) => r.v5)) + ")"],
      ["Écart-type mensuel", f1(d3.deviation(R, (r) => r.v5)) + " %"],
      ["Meilleur / pire mois", `${sg(best.v5)} % (${best.t}) / ${sg(worst.v5)} % (${worst.t})`]]);
  }
  function sourire(el, M) {
    const R = M.mois.filter((r) => r.btc != null), H = 340, m = {t: 54, r: 14, b: 36, l: 50};
    const {svg, W, show, hide} = boite(el, H);
    const x = d3.scaleLinear().domain([Math.min(-45, d3.min(R, (r) => r.btc)), Math.max(65, d3.max(R, (r) => r.btc))]).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([Math.min(-20, d3.min(R, (r) => r.v5)), Math.max(60, d3.max(R, (r) => r.v5))]).nice().range([H - m.b, m.t]);
    for (const t of x.ticks(6)) { svg.append("line").attr("x1", x(t)).attr("x2", x(t)).attr("y1", m.t).attr("y2", H - m.b).style("stroke", t === 0 ? "var(--cds-chart-axis)" : "var(--cds-chart-grid)");
      txt(svg, x(t), H - m.b + 15, sg(t) + " %", {"text-anchor": "middle"}); }
    for (const t of y.ticks(5)) { svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(t)).attr("y2", y(t)).style("stroke", t === 0 ? "var(--cds-chart-axis)" : "var(--cds-chart-grid)");
      txt(svg, m.l - 6, y(t) + 4, sg(t) + " %", {"text-anchor": "end"}); }
    txt(svg, (m.l + W - m.r) / 2, H - 4, "variation du BTC dans le mois", {"text-anchor": "middle"});
    txt(svg, m.l, m.t - 40, "rendement de la v5 dans le mois");
    for (const r of R) svg.append("circle").attr("cx", x(r.btc)).attr("cy", y(r.v5)).attr("r", 4).style("fill", "var(--cds-chart-muted)").style("fill-opacity", 0.75)
      .on("pointermove", (ev) => show(ev, `<b>${r.t}</b><br>BTC ${sg(r.btc)} % · v5 ${sg(r.v5)} %`)).on("pointerleave", hide);
    for (const [lo, hi] of [[-100, -20], [-20, -5], [-5, 5], [5, 20], [20, 100]]) {
      const s = R.filter((r) => r.btc > lo && r.btc <= hi); if (!s.length) continue;
      const mm = d3.mean(s, (r) => r.v5), a = x(Math.max(lo, x.domain()[0])) + 3, b = x(Math.min(hi, x.domain()[1])) - 3;
      svg.append("line").attr("x1", a).attr("x2", b).attr("y1", y(mm)).attr("y2", y(mm)).style("stroke", ACC).style("stroke-width", 3);
      txt(svg, (a + b) / 2, m.t - 22, sg(mm) + " %", {"text-anchor": "middle", _fill: ACC, "_font-weight": 600});
      txt(svg, (a + b) / 2, m.t - 9, `${Math.round(100 * s.filter((r) => r.v5 > 0).length / s.length)} % gagn. · ${s.length} m`, {"text-anchor": "middle", "_font-size": "10px"});
    }
  }

  function synth(el, M, S) {
    const d = M.departs, l = (k, n) => { const s = d.filter((r) => r[k] != null), p = d3.least(s, (r) => r[k]), nb = s.filter((r) => r[k] < 0).length;
      return [`Départ au hasard, ${n}`, (nb ? Math.round(100 * nb / s.length) + " % des départs perdent" : "aucun départ perdant") + ` (pire ${sg(p[k])} %${k === "b" ? " par an" : ""})`]; };
    tableau(el, ["Point", "Résultat"], [...S.synth.slice(0, 2), l("a", "1 an"), l("b", "3 ans"), ...S.synth.slice(2)]);
  }
  function tableau(el, tete, lignes) {
    el.innerHTML = ""; const t = d3.select(el).append("table").attr("class", "dt-table");
    t.append("thead").append("tr").selectAll("th").data(tete).join("th").text((d) => d);
    for (const l of lignes) t.append("tr").selectAll("td").data(l).join("td").text((d) => d);
  }

  /* ---------- textes ---------- */
  const NOTE = (s) => `<p class="pv-note">${s}</p>`, FIG = (k, h) => `<div class="dt-fig rb-fig" data-rb="${k}" style="min-height:${h}px;position:relative"></div>`;
  const TAB = (k) => `<div class="pv-tab rb-fig" data-rb="${k}"></div>`, H3 = (s) => `<h3 class="rb-h3">${s}</h3>`;
  const LECTURE_SENS = "Comment lire : chaque ligne est un réglage du modèle. On le multiplie par 0,5, 0,75, 1,25 puis 1,5 (un seul à la fois, tout le reste figé) et on note le Sharpe obtenu ; plus le point est foncé, plus le facteur est grand. Le trait pointillé est le modèle actuel. Des points serrés autour du pointillé = un <b>plateau</b> : le résultat ne tient pas à un réglage précis. Des points qui montent d'un côté = une <b>pente</b>. Des points tous à gauche du pointillé = un <b>pic</b> : le réglage actuel est le meilleur mais tout écart coûte, signe possible d'un ajustement au passé. Les réglages sont triés du plus sensible (en haut, en gras) au moins sensible. Le panneau de gauche est la période qui a servi à construire le modèle, celui de droite la période récente : si le classement des réglages est le même des deux côtés, le résultat n'est pas un hasard de période.";
  const LECTURE_DEP = "Comment lire : chaque point est un mois d'entrée possible. La ligne pâle donne ce qu'aurait rapporté le modèle sur les 12 mois suivants, la ligne épaisse ce qu'il aurait rapporté par an sur les 36 mois suivants (elle s'arrête 3 ans avant aujourd'hui). L'axe est logarithmique pour que +100 % et −50 % pèsent pareil. Les points rouges sont les départs qui perdaient de l'argent au bout d'un an. Le tableau compte ces départs perdants et donne le pire cas. Ce qu'il faut retenir : sur 1 an, le résultat dépend beaucoup du moment où l'on commence ; sur 3 ans, il n'y a eu aucun départ perdant. Chiffres recalculés depuis la courbe du diagnostic, fin de mois ; ils peuvent différer d'un dixième de ceux du document de robustesse.";
  const LECTURE_MC = "Comment lire : on garde les gains et pertes de chaque position réelle, mais on les enchaîne 5 000 fois dans un ordre tiré au hasard. La barre grise va de la médiane de ces tirages (à gauche) au pire tirage sur 100 (à droite) ; le petit trait vertical est le pire tirage sur 10. Le rond est l'ordre réel, en rouge s'il sort de la barre. « Pire que x % » dit combien de tirages font mieux que la réalité. Un ordre réel à gauche de la barre = le backtest a eu de la chance ; à droite = les pertes se suivent davantage dans la réalité que par hasard. Conséquence pratique : un Monte-Carlo qui mélange les trades un par un sous-estime le risque ; les bandes Monte-Carlo par blocs de 20 jours (plus haut dans ce diagnostic) gardent les mauvaises périodes entières et restent la bonne mesure.";

  const SECTIONS = {
    crypto: {sec: "diagnostic", id: "carte-robustesse-crypto", titre: "Robustesse du modèle crypto (v5)", seuil: 0.25,
      synth: [["Réglages", "13 sur 17 en plateau"], ["Points sensibles", "horizons du momentum (pic), seuil du frein (irrégulier), stop à 2–3 ATR (falaise), plafond du signal (pente)"],
        ["Ordre des trades", "dans la moyenne sur tout l'historique ; défavorable depuis 2023 (pire que 88 % des tirages)"],
        ["Mois gagnants", "49 % (gain moyen +16,0 %, perte moyenne −4,9 %)"]],
      conc: "Le modèle crypto tient sur la plupart de ses réglages. Son point fragile est le choix des horizons du momentum (10/30/90 jours) : c'est le meilleur de la carte et tout écart coûte de 0,1 à 0,5 de Sharpe. Il gagne par quelques gros mois, pas par sa régularité, et se juge sur 2 à 3 ans.",
      sensTxt: "Lecture des quatre réglages sensibles : <b>horizons</b> — pic net, et des horizons plus longs tombent sous 1 sur la période récente ; <b>seuil du frein</b> — courbe en dents de scie (37,9 % très bon, 56,9 % mauvais, 75,8 % bon), l'apport du frein dépend de quelques épisodes de forte volatilité ; <b>stop</b> — rien ne change à 5 ou 6 ATR, mais à 2–3 ATR le stop coupe de bonnes tendances ; <b>plafond du signal</b> — plus il est bas, meilleur est le Sharpe et plus petit le recul, mais le rendement baisse (piste notée, à valider par protocole figé)."},
    etf: {sec: "etf-diagnostic", id: "carte-robustesse-etf", titre: "Robustesse du modèle ETF A", seuil: 0.15,
      synth: [["Réglages", "12 sur 16 en plateau, la plupart à ±0,03 de Sharpe"], ["Points sensibles", "fenêtre et moyenne du Double 7, panique à 2 jours, levier (meilleur à 1×)"],
        ["Ordre des trades", "ordre réel pire que 90 à 95 % des tirages : pertes groupées"]],
      conc: "Le modèle ETF est encore plus stable que le modèle crypto : il ne repose sur aucun réglage fin. Le seul choix qui mérite un test dédié est le levier : 1× à 1,5× donne un meilleur Sharpe que 2× sur les deux périodes. Sur 3 ans il n'a jamais perdu, mais il a connu de longues périodes à faible rendement.",
      sensTxt: "Lecture des réglages sensibles : <b>levier maximal</b> — pente, le Sharpe baisse quand le levier monte (0,85/0,98 à 1×, 0,81/0,87 à 2×) et le coût de marge réel est plus élevé que les 2 %/an du modèle ; <b>moyenne longue du Double 7</b> — bascule, plus courte fait mieux récemment et moins bien avant, 200 jours est un compromis ; <b>fenêtre du Double 7</b> — falaise sous 7 jours ; <b>durée de la panique</b> — acheter après 2 jours de baisse seulement fait tomber le Sharpe à 0,74/0,75."},
  };

  function carte(k) {
    const S = SECTIONS[k], s = document.getElementById(S.sec); if (!s || document.getElementById(S.id)) return;
    const c = document.createElement("div"); c.className = "dt-card dt-sec rb-carte"; c.id = S.id;
    c.innerHTML = `<h2 class="dt-h2">${S.titre}</h2>
      <p class="dt-sub">Trois tests vérifient que les résultats ne tiennent pas à un réglage précis, à une date de départ ou à un ordre chanceux des trades. Ce sont des tests d'information : aucun réglage n'a été changé. Backtests du 14/12/2026, code de production, frais compris.</p>
      ${H3("Synthèse")}${TAB("synth")}<p class="rb-conc">${S.conc}</p>
      ${H3("1. Sensibilité des réglages")}${FIG("sens", 420)}${NOTE(LECTURE_SENS)}<p class="rb-txt">${S.sensTxt}</p>
      ${H3("2. Date de départ")}${FIG("departs", 300)}${TAB("departs-t")}${NOTE(LECTURE_DEP)}
      ${H3("3. Ordre des trades (Monte-Carlo)")}${FIG("ordre", 230)}${NOTE(LECTURE_MC)}
      ${k === "crypto" ? `${H3("4. Distribution mensuelle")}${FIG("cal", 280)}${TAB("cal-t")}
        ${NOTE("Comment lire : une case par mois, vert pour un gain, rouge pour une perte, d'autant plus foncée que le mois est fort ; la dernière colonne donne l'année entière (* = année incomplète). Le tableau résume la distribution. Profil typique d'un suivi de tendance : un mois sur deux perd un peu, et 3 à 5 gros mois par an font l'année. Couper le modèle après quelques mois perdants ferait souvent rater les gros mois qui suivent.")}
        ${H3("5. Quand la v5 gagne-t-elle ?")}${FIG("sourire", 340)}
        ${NOTE("Comment lire : chaque point est un mois, placé selon la variation du BTC (horizontal) et le rendement de la v5 (vertical). Les traits orange donnent le rendement moyen de la v5 par tranche de variation du BTC, avec la part de mois gagnants et le nombre de mois au-dessus. La forme en « sourire » dit que la v5 gagne quand le BTC bouge fort, à la hausse comme à la baisse (positions vendeuses), et perd un peu quand il stagne entre −5 % et +5 % : c'est un pari sur les grands mouvements, pas sur la hausse du BTC.")}` : ""}
      ${NOTE("Limites : les réglages varient un à la fois ; la période récente a déjà été lue plusieurs fois au cours du projet ; pas de retard d'exécution ni de panne de broker dans les backtests ; une seule source de données par marché. Résultats de backtests : ils ne garantissent rien pour l'avenir et ne sont pas un conseil financier.")}`;
    s.appendChild(c);
    const ro = new ResizeObserver((es) => es.forEach((e) => { if (e.contentRect.width > 0 && DATA) dessiner(e.target, k); }));
    c.querySelectorAll(".rb-fig").forEach((el) => ro.observe(el));
  }
  const largeur = {};
  function dessiner(el, k) {
    const w = Math.round(el.clientWidth), cle = k + el.dataset.rb; if (largeur[cle] === w) return; largeur[cle] = w;
    const M = DATA[k], S = SECTIONS[k];
    try { ({sens: () => sens(el, M, S.seuil), departs: () => departs(el, M), "departs-t": () => departsTable(el, M), ordre: () => ordre(el, M),
      synth: () => synth(el, M, S), cal: () => calendrier(el, M), "cal-t": () => calendrierTable(el, M), sourire: () => sourire(el, M)}[el.dataset.rb] || (() => {}))(); }
    catch (e) { console.error("robustesse", el.dataset.rb, e); el.textContent = "Graphique indisponible."; }
  }

  const css = document.createElement("style");
  css.textContent = `.rb-h3{font-size:15px;margin:22px 0 8px;color:var(--color-fg)}.rb-conc{margin:10px 0 4px;font-size:14px;line-height:1.5;color:var(--color-fg)}
    .rb-txt{font-size:13px;line-height:1.5;color:var(--color-fg-muted);margin:6px 0}.rb-carte .dt-fig{position:relative}.rb-carte .pv-tab{overflow-x:auto}
    .rb-carte svg text{font-size:11px}`;
  document.head.appendChild(css);
  carte("crypto"); carte("etf");
  fetch("data/robustesse.json", {cache: "no-store"}).then((r) => r.json()).then((d) => { DATA = d;
    document.querySelectorAll(".rb-fig").forEach((el) => { if (el.clientWidth > 0) dessiner(el, el.closest("#carte-robustesse-etf") ? "etf" : "crypto"); }); })
    .catch((e) => console.error("robustesse.json", e));
})();
