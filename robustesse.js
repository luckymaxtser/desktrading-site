/* Sections « Robustesse » (crypto v5.1, ETF A, mélange 60/40) et « Diagnostic du mélange ».
   Données : data/robustesse.json (research/139 et research/140). */
(function () {
  const NF = (d) => (v) => (v == null || !isFinite(v) ? "–" : v.toFixed(d).replace(".", ",").replace("-", "−"));
  const f0 = NF(0), f1 = NF(1), f2 = NF(2), sg = (v) => (v > 0 ? "+" : "") + f1(v);
  const pv = (p) => (p == null ? "–" : p < 0.001 ? "< 0,001" : NF(3)(p));
  const ACC = "var(--vh-accent, #f2902b)", BAD = "var(--color-bad)", OK = "var(--color-ok)";
  let DATA = null;

  function boite(el, H, Wmin = 300) {
    const W = Math.max(Wmin, el.clientWidth || 640); el.innerHTML = "";
    const svg = d3.select(el).append("svg").attr("width", W).attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);
    const tip = d3.select(el).append("div").attr("class", "dt-tip").style("display", "none");
    const show = (ev, html) => { const [x, y] = d3.pointer(ev, el); tip.style("display", null).html(html);
      const w = tip.node().offsetWidth; tip.style("left", Math.max(0, Math.min(el.clientWidth - w, x + 14)) + "px").style("top", Math.max(0, y - 10) + "px"); };
    return {svg, W, show, hide: () => tip.style("display", "none")};
  }
  const txt = (g, x, y, s, o = {}) => { const t = g.append("text").attr("x", x).attr("y", y).text(s);
    for (const [k, v] of Object.entries(o)) (k.startsWith("_") ? t.style(k.slice(1), v) : t.attr(k, v)); return t; };
  const ligneH = (svg, x1, x2, y, c = "var(--cds-chart-grid)") => svg.append("line").attr("x1", x1).attr("x2", x2).attr("y1", y).attr("y2", y).style("stroke", c);
  const ligneV = (svg, x, y1, y2, c = "var(--cds-chart-grid)") => svg.append("line").attr("x1", x).attr("x2", x).attr("y1", y1).attr("y2", y2).style("stroke", c);
  function tableau(el, tete, lignes) {
    el.innerHTML = ""; const t = d3.select(el).append("table").attr("class", "dt-table");
    t.append("thead").append("tr").selectAll("th").data(tete).join("th").text((d) => d);
    for (const l of lignes) t.append("tr").selectAll("td").data(l).join("td").html((d) => d);
  }

  /* ---------- sensibilité : Sharpe quand un réglage est multiplié par 0,5 à 1,5 ---------- */
  function sens(el, R, B, seuil) {
    const noms = [...new Set(R.map((r) => r.p))];
    const ecart = (p) => { const s = R.filter((r) => r.p === p); return d3.max(s, (r) => Math.abs(r.a - B.a)) + d3.max(s, (r) => Math.abs(r.b - B.b)); };
    noms.sort((u, w) => ecart(w) - ecart(u));
    const etroit = (el.clientWidth || 640) < 620, lw = etroit ? 150 : 250, rh = 24, y0 = 46, H = y0 + noms.length * rh + 40;
    const {svg, W, show, hide} = boite(el, H);
    const pw = (W - lw - 30) / 2, pans = [{k: "a", x0: lw + 10, t: B.pa}, {k: "b", x0: lw + 20 + pw, t: B.pb}];
    const op = {0.5: 0.25, 0.75: 0.5, 1.25: 0.78, 1.5: 1, 1: 0.6};
    noms.forEach((p, i) => { if (i % 2 === 0) svg.append("rect").attr("x", 0).attr("y", y0 + i * rh).attr("width", W).attr("height", rh).style("fill", "var(--color-panel)").style("opacity", 0.5); });
    for (const P of pans) {
      const v = R.map((r) => r[P.k]).concat([B[P.k]]);
      const x = d3.scaleLinear().domain([d3.min(v) - 0.03, d3.max(v) + 0.03]).nice().range([P.x0 + 6, P.x0 + pw - 6]); P.x = x;
      const fmt = x.domain()[1] - x.domain()[0] < 0.5 ? f2 : f1;
      txt(svg, P.x0 + 6, 14, P.t, {"_font-weight": 600, _fill: "var(--color-fg)"});
      for (const t of x.ticks(5)) { ligneV(svg, x(t), y0 - 4, H - 34); txt(svg, x(t), H - 20, fmt(t), {"text-anchor": "middle"}); }
      ligneV(svg, x(B[P.k]), y0 - 10, H - 34, "var(--cds-chart-reference)").style("stroke-dasharray", "4 3");
      txt(svg, x(B[P.k]), y0 - 14, "actuel " + f2(B[P.k]), {"text-anchor": "middle"});
    }
    noms.forEach((p, i) => {
      const y = y0 + i * rh + rh / 2, s = R.filter((r) => r.p === p), chaud = ecart(p) > seuil;
      txt(svg, lw, y + 4, etroit && p.length > 24 ? p.slice(0, 23) + "…" : p, {"text-anchor": "end", _fill: chaud ? "var(--color-fg)" : "var(--color-fg-muted)", "_font-weight": chaud ? 600 : 400});
      for (const P of pans) {
        const vs = s.map((r) => r[P.k]).concat([B[P.k]]);
        svg.append("line").attr("x1", P.x(d3.min(vs))).attr("x2", P.x(d3.max(vs))).attr("y1", y).attr("y2", y).style("stroke", "var(--cds-chart-muted)").style("stroke-width", 2);
        for (const r of s) svg.append("circle").attr("cx", P.x(r[P.k])).attr("cy", y).attr("r", 5).style("fill", ACC).style("fill-opacity", op[r.f] ?? 0.6).style("stroke", ACC)
          .on("pointermove", (ev) => show(ev, `<b>${p}</b><br>× ${String(r.f).replace(".", ",")} (${r.v})<br>${P.t} : Sharpe ${f2(r[P.k])} (actuel ${f2(B[P.k])})`
            + (r["dd_" + P.k] != null ? `<br>pire recul ${f1(r["dd_" + P.k])} %, ${f1(r["cagr_" + P.k])} %/an` : ""))).on("pointerleave", hide);
      }
    });
    const lg = svg.append("g").attr("transform", `translate(${lw + 10},${H - 6})`);
    txt(lg, 0, 0, "facteur appliqué :");
    [0.5, 0.75, 1.25, 1.5].forEach((f, j) => { lg.append("circle").attr("cx", 110 + j * 58).attr("cy", -4).attr("r", 5).style("fill", ACC).style("fill-opacity", op[f]).style("stroke", ACC);
      txt(lg, 118 + j * 58, 0, "× " + String(f).replace(".", ",")); });
  }

  /* ---------- date de départ ---------- */
  function departs(el, D) {
    const d = D.map((r) => ({...r, t: d3.timeParse("%Y-%m")(r.d)}));
    const H = 300, {svg, W, show, hide} = boite(el, H), m = {t: 26, r: 14, b: 26, l: 54};
    const L = (v) => Math.log(1 + v / 100), all = d.flatMap((r) => (r.b == null ? [r.a] : [r.a, r.b]));
    const y = d3.scaleLinear().domain([L(d3.min(all)) - 0.03, L(d3.max(all)) + 0.03]).range([H - m.b, m.t]);
    const x = d3.scaleTime().domain(d3.extent(d, (r) => r.t)).range([m.l, W - m.r]);
    for (const t of [-20, -10, 0, 10, 25, 50, 100, 200, 400].filter((t) => L(t) >= y.domain()[0] && L(t) <= y.domain()[1])) {
      ligneH(svg, m.l, W - m.r, y(L(t)), t === 0 ? "var(--cds-chart-axis)" : "var(--cds-chart-grid)");
      txt(svg, m.l - 6, y(L(t)) + 4, (t > 0 ? "+" : t < 0 ? "−" : "") + Math.abs(t) + " %", {"text-anchor": "end"}); }
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(W < 500 ? 5 : 9).tickFormat(d3.timeFormat("%Y")));
    const ln = (k) => d3.line().defined((r) => r[k] != null).x((r) => x(r.t)).y((r) => y(L(r[k])));
    svg.append("path").datum(d).attr("d", ln("a")).style("fill", "none").style("stroke", ACC).style("stroke-opacity", 0.4).style("stroke-width", 1.5);
    svg.append("path").datum(d).attr("d", ln("b")).style("fill", "none").style("stroke", ACC).style("stroke-width", 2.6);
    for (const r of d.filter((q) => q.a < 0)) svg.append("circle").attr("cx", x(r.t)).attr("cy", y(L(r.a))).attr("r", 3).style("fill", BAD);
    const lg = svg.append("g").attr("transform", `translate(${m.l},12)`);
    lg.append("line").attr("x2", 20).attr("y1", -4).attr("y2", -4).style("stroke", ACC).style("stroke-opacity", 0.4).style("stroke-width", 1.5); txt(lg, 26, 0, "sur 12 mois");
    lg.append("line").attr("x1", 110).attr("x2", 130).attr("y1", -4).attr("y2", -4).style("stroke", ACC).style("stroke-width", 2.6); txt(lg, 136, 0, "par an sur 36 mois");
    lg.append("circle").attr("cx", 270).attr("cy", -4).attr("r", 3).style("fill", BAD); txt(lg, 278, 0, "départ perdant sur 12 mois");
    const cross = ligneV(svg, 0, m.t, H - m.b, "var(--cds-chart-reference)").style("display", "none");
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).style("fill", "transparent")
      .on("pointermove", (ev) => { const [px] = d3.pointer(ev); const r = d[d3.bisector((q) => q.t).center(d, x.invert(px))];
        cross.style("display", null).attr("x1", x(r.t)).attr("x2", x(r.t));
        show(ev, `<b>Départ ${r.d}</b><br>12 mois : ${sg(r.a)} % (pire recul ${f1(r.dd)} %)<br>36 mois : ${r.b == null ? "pas encore 3 ans" : sg(r.b) + " % par an"}`); })
      .on("pointerleave", () => { cross.style("display", "none"); hide(); });
  }
  function departsTable(el, d) {
    const ligne = (k, lab) => { const s = d.filter((r) => r[k] != null), pire = d3.least(s, (r) => r[k]), u = k === "b" ? " par an" : "";
      return [lab, f0(100 * s.filter((r) => r[k] < 0).length / s.length) + " %", `${sg(pire[k])} %${u} (départ ${pire.d})`, sg(d3.median(s, (r) => r[k])) + " %" + u, String(s.length)]; };
    tableau(el, ["Durée", "Départs perdants", "Pire cas", "Médiane", "Départs"], [ligne("a", "12 mois"), ligne("b", "36 mois")]);
  }

  /* ---------- pires reculs probables : Monte-Carlo par blocs ---------- */
  function mcHist(el, M) {
    const H = 260, {svg, W, show, hide} = boite(el, H), m = {t: 30, r: 14, b: 30, l: 40}, T = M.tout;
    const bins = T.hist_bins, n = T.hist_dd, tot = d3.sum(n), pas = bins[1] - bins[0];
    const i0 = Math.max(0, n.findIndex((c) => c > 0) - 1);
    const x = d3.scaleLinear().domain([bins[i0], 0]).range([m.l, W - m.r]), y = d3.scaleLinear().domain([0, d3.max(n) / tot * 100]).nice().range([H - m.b, m.t]);
    for (const t of y.ticks(4)) { ligneH(svg, m.l, W - m.r, y(t)); txt(svg, m.l - 6, y(t) + 4, f0(t) + " %", {"text-anchor": "end"}); }
    for (const t of x.ticks(8)) txt(svg, x(t), H - m.b + 16, (t ? "−" + Math.abs(t) : "0") + " %", {"text-anchor": "middle"});
    n.forEach((c, i) => { if (i < i0) return; const a = bins[i], b = a + pas;
      svg.append("rect").attr("x", x(a) + 1).attr("width", Math.max(1, x(b) - x(a) - 2)).attr("y", y(c / tot * 100)).attr("height", H - m.b - y(c / tot * 100))
        .style("fill", a < T.dd_10 ? BAD : ACC).style("fill-opacity", a < T.dd_10 ? 0.55 : 0.7)
        .on("pointermove", (ev) => show(ev, `Pire recul entre −${f1(-a)} et −${f1(-b)} % : ${f1(c / tot * 100)} % des trajectoires`)).on("pointerleave", hide); });
    for (const [v, lab, dy] of [[T.dd_med, "médiane", 0], [T.dd_10, "1 sur 10", 11], [T.dd_1, "1 sur 100", 0]]) {
      ligneV(svg, x(v), m.t - 6 + dy, H - m.b, "var(--color-fg)").style("stroke-dasharray", "4 3");
      txt(svg, x(v), m.t - 10 + dy, `${lab} ${f1(v)} %`, {"text-anchor": "middle", "_font-weight": 600, _fill: "var(--color-fg)", "_font-size": "10px"}); }
    txt(svg, (m.l + W - m.r) / 2, H - 2, "pire recul sur 3 ans (5 000 trajectoires tirées de tout l'historique)", {"text-anchor": "middle"});
  }
  function mcTable(el, M, lab) {
    const L = (k, t) => { const s = M[k]; return [t, `${f1(s.dd_med)} %`, `${f1(s.dd_10)} %`, `${f1(s.dd_1)} %`, `${sg(s.fin_med)} %`, `${sg(s.fin_10)} %`, `${f1(s.p_perte)} %`]; };
    tableau(el, ["Rendements tirés de", "Pire recul médian", "1 fois sur 10", "1 fois sur 100", "Résultat médian à 3 ans", "1 fois sur 10, au plus", "Perte à 3 ans"],
      [L("tout", "tout l'historique"), L("recent", lab)]);
  }

  /* ---------- comparaison au hasard ---------- */
  function hasardHist(el, Z) {
    const H = 250, {svg, W, show, hide} = boite(el, H), m = {t: 34, r: 14, b: 30, l: 40}, T = Z.t, bins = Z.bins, n = T.hist, tot = d3.sum(n);
    const first = n.findIndex((c) => c > 0), last = n.length - 1 - [...n].reverse().findIndex((c) => c > 0);
    const x = d3.scaleLinear().domain([Math.min(bins[first], T.sharpe_reel) - 0.2, Math.max(bins[last] + 0.1, T.sharpe_reel) + 0.2]).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([0, d3.max(n) / tot * 100]).nice().range([H - m.b, m.t]);
    for (const t of y.ticks(4)) { ligneH(svg, m.l, W - m.r, y(t)); txt(svg, m.l - 6, y(t) + 4, f0(t) + " %", {"text-anchor": "end"}); }
    for (const t of x.ticks(8)) txt(svg, x(t), H - m.b + 16, f1(t), {"text-anchor": "middle"});
    n.forEach((c, i) => { if (!c) return; const a = bins[i], b = a + 0.1;
      svg.append("rect").attr("x", x(a) + 1).attr("width", Math.max(1, x(b) - x(a) - 2)).attr("y", y(c / tot * 100)).attr("height", H - m.b - y(c / tot * 100))
        .style("fill", "var(--cds-chart-muted)").style("fill-opacity", 0.7)
        .on("pointermove", (ev) => show(ev, `Sharpe entre ${f1(a)} et ${f1(b)} : ${f1(c / tot * 100)} % des stratégies au hasard`)).on("pointerleave", hide); });
    ligneV(svg, x(T.sharpe_95), m.t + 10, H - m.b, "var(--color-fg-muted)").style("stroke-dasharray", "3 3");
    txt(svg, x(T.sharpe_95), m.t + 6, "95 % du hasard à gauche", {"text-anchor": "end", "_font-size": "10px"});
    ligneV(svg, x(T.sharpe_reel), m.t - 14, H - m.b, ACC).style("stroke-width", 3);
    txt(svg, x(T.sharpe_reel), m.t - 18, `modèle ${f2(T.sharpe_reel)}`, {"text-anchor": x(T.sharpe_reel) > W - 80 ? "end" : "middle", _fill: ACC, "_font-weight": 600});
    txt(svg, (m.l + W - m.r) / 2, H - 2, "Sharpe avant frais, toute la période — en gris : 1 000 stratégies au hasard", {"text-anchor": "middle"});
  }
  function hasardTable(el, Z, per) {
    tableau(el, ["Période", "Sharpe du modèle", "Sharpe médian au hasard", "Meilleurs 5 % du hasard", "Meilleur tirage", "p-value"],
      per.map(([k, lab]) => { const z = Z[k]; return [lab, `<b>${f2(z.sharpe_reel)}</b>`, f2(z.sharpe_med), f2(z.sharpe_95), f2(z.sharpe_max),
        `<b style="color:${z.p < 0.05 ? OK : BAD}">${pv(z.p)}</b>`]; }));
  }

  /* ---------- espérance de gain ---------- */
  function espChart(el, E) {
    const H = 40 + 2 * (40 + E.length * 30), {svg, W, show, hide} = boite(el, H), lw = (el.clientWidth || 640) < 560 ? 112 : 150;
    const pans = [{k: "rend_an", lo: "rend_an_lo", hi: "rend_an_hi", t: "Rendement attendu par an, intervalle de confiance à 95 %", u: (v) => sg(v) + " %", tk: (t) => f0(t) + " %"},
      {k: "sharpe", lo: "sharpe_lo", hi: "sharpe_hi", t: "Sharpe, intervalle de confiance à 95 %", u: f2, tk: f1}];
    let y = 16;
    for (const P of pans) {
      const x = d3.scaleLinear().domain([Math.min(0, d3.min(E, (r) => r[P.lo])), d3.max(E, (r) => r[P.hi])]).nice().range([lw, W - 20]);
      txt(svg, 0, y, P.t, {"_font-weight": 600, _fill: "var(--color-fg)"});
      ligneV(svg, x(0), y + 8, y + 10 + E.length * 30, "var(--cds-chart-axis)");
      for (const t of x.ticks(5)) txt(svg, x(t), y + 24 + E.length * 30, P.tk(t), {"text-anchor": "middle", "_font-size": "10px"});
      E.forEach((r, i) => { const yy = y + 24 + i * 30;
        txt(svg, lw - 8, yy + 4, r.periode, {"text-anchor": "end", _fill: "var(--color-fg)"});
        const g = svg.append("g").on("pointermove", (ev) => show(ev, `<b>${r.periode}</b><br>${P.u(r[P.k])}, entre ${P.u(r[P.lo])} et ${P.u(r[P.hi])}`)).on("pointerleave", hide);
        g.append("line").attr("x1", x(r[P.lo])).attr("x2", x(r[P.hi])).attr("y1", yy).attr("y2", yy).style("stroke", ACC).style("stroke-width", 8).style("stroke-opacity", 0.3).style("stroke-linecap", "round");
        g.append("circle").attr("cx", x(r[P.k])).attr("cy", yy).attr("r", 5.5).style("fill", ACC);
        txt(g, x(r[P.k]), yy - 9, P.u(r[P.k]), {"text-anchor": "middle", "_font-size": "10px", _fill: "var(--color-fg)"}); });
      y += 40 + E.length * 30;
    }
  }
  function espTable(el, E) {
    tableau(el, ["Période", "Mois", "Rendement moyen par mois", "Médiane", "Mois gagnants", "Trimestres gagnants (3 mois glissants)", "Sharpe", "p-value (bootstrap)", "p-value (test t)"],
      E.map((e) => [e.periode, String(e.mois), `<b>${sg(e.mois_moy)} %</b> <span class="rb-ic">[${sg(e.mois_lo)} ; ${sg(e.mois_hi)}]</span>`, sg(e.mois_med) + " %",
        `${f0(e.gagnants)} % <span class="rb-ic">[${f0(e.gagnants_lo)} ; ${f0(e.gagnants_hi)}]</span>`,
        `${f0(e.trim_gagnants)} % <span class="rb-ic">[${f0(e.trim_lo)} ; ${f0(e.trim_hi)}]</span>`, `${f2(e.sharpe)} <span class="rb-ic">[${f2(e.sharpe_lo)} ; ${f2(e.sharpe_hi)}]</span>`,
        `<b style="color:${e.p_boot < 0.05 ? OK : BAD}">${pv(e.p_boot)}</b>`, pv(e.p_t)]));
  }
  function cagrTable(el, E) {
    tableau(el, ["Période", "Durée", "Rendement annuel composé", "Rendement attendu par an (moyenne journalière)"],
      E.map((e) => [e.periode, f1(e.cagr_ans) + " ans", `<b>${sg(e.cagr)} %</b> <span class="rb-ic">[${sg(e.cagr_lo)} ; ${sg(e.cagr_hi)}]</span>`, sg(e.rend_an) + " %"]));
  }
  function campTable(el, C) {
    tableau(el, ["Période", "Campagnes", "Espérance par campagne", "p-value", "Gagnantes", "Gain moyen", "Perte moyenne", "Gain / perte"],
      C.map((c) => [c.periode, String(c.n), `<b>${sg(c.esp)} %</b> <span class="rb-ic">[${sg(c.esp_lo)} ; ${sg(c.esp_hi)}]</span>`, pv(c.p), f0(c.gagnantes) + " %",
        sg(c.gain_moy) + " %", sg(c.perte_moy) + " %", f1(c.ratio)]));
  }


  /* ---------- distribution des mois et des trimestres ---------- */
  function distHist(el, D, cle, lab) {
    const T = D.tout[cle], Hh = D.hors[cle], H = 300, {svg, W, show, hide} = boite(el, H), m = {t: 56, r: 14, b: 54, l: 40};
    const tous = T.vals.concat(Hh.vals), x = d3.scaleLinear().domain(d3.extent(tous)).nice().range([m.l, W - m.r]);
    const bin = d3.bin().domain(x.domain()).thresholds(x.ticks(Math.min(26, Math.max(10, Math.round((W - m.l - m.r) / 22)))));
    const bt = bin(T.vals), bh = bin(Hh.vals);
    const pt = (b, tot) => b.map((a) => a.length / tot * 100), yt = pt(bt, T.n), yh = pt(bh, Hh.n);
    const y = d3.scaleLinear().domain([0, d3.max(yt.concat(yh))]).nice().range([H - m.b, m.t]);
    for (const t of y.ticks(4)) { ligneH(svg, m.l, W - m.r, y(t)); txt(svg, m.l - 6, y(t) + 4, f0(t) + " %", {"text-anchor": "end"}); }
    for (const t of x.ticks(W < 520 ? 5 : 8)) txt(svg, x(t), H - m.b + 16, (t > 0 ? "+" : "") + f0(t) + " %", {"text-anchor": "middle"});
    ligneV(svg, x(0), m.t, H - m.b, "var(--cds-chart-reference)");
    bt.forEach((b, i) => svg.append("rect").attr("x", x(b.x0) + 1).attr("width", Math.max(1, x(b.x1) - x(b.x0) - 2)).attr("y", y(yt[i])).attr("height", H - m.b - y(yt[i]))
      .style("fill", ACC).style("fill-opacity", 0.55)
      .on("pointermove", (ev) => show(ev, `${sg(b.x0)} à ${sg(b.x1)} % : ${f1(yt[i])} % des ${lab} (${b.length} sur ${T.n})`)).on("pointerleave", hide));
    const ligne = d3.line().curve(d3.curveStepAfter).x((d) => x(d[0])).y((d) => y(d[1]));
    svg.append("path").attr("d", ligne(bh.map((b, i) => [b.x0, yh[i]]).concat([[bh[bh.length - 1].x1, yh[yh.length - 1]], [bh[bh.length - 1].x1, 0]])))
      .style("fill", "none").style("stroke", "var(--color-fg)").style("stroke-width", 1.5);
    const large = W >= 520, ordre = [[T.q[0], large ? "5e" : "5e", 0], [T.q[1], "25e", 0], [T.q[2], large ? "médiane" : "méd.", 0], [T.q[3], "75e", 0], [T.q[4], "95e", 0], [T.moy, large ? "moyenne" : "moy.", 1]]
      .sort((u, w) => u[0] - w[0]);
    ordre.forEach(([v, nom, moy], i) => { const r = i % 3, yy = m.t - 12 + r * 12, etiq = large ? `${nom} ${sg(v)} %` : nom;
      ligneV(svg, x(v), yy + 4, H - m.b, moy ? OK : "var(--color-fg)").style("stroke-dasharray", moy ? null : "4 3").style("stroke-width", moy ? 2 : 1);
      txt(svg, x(v), yy, etiq, {"text-anchor": "middle", "_font-size": "10px", "_font-weight": moy ? 600 : 400, _fill: moy ? OK : "var(--color-fg)"}); });
    const lg = svg.append("g").attr("transform", `translate(${m.l},${H - 6})`);
    const dx = large ? 185 : 0, dy = large ? 0 : 15;
    lg.append("rect").attr("y", -9 - dy).attr("width", 10).attr("height", 10).style("fill", ACC).style("fill-opacity", 0.55); txt(lg, 15, -dy, "toute la période (barres)");
    lg.append("line").attr("x1", dx).attr("x2", dx + 16).attr("y1", -4).attr("y2", -4).style("stroke", "var(--color-fg)").style("stroke-width", 1.5); txt(lg, dx + 22, 0, "hors construction (trait)");
  }
  function distTable(el, D) {
    const L = (nom, cle, p, t) => { const s = D[p][cle]; return [nom, t, String(s.n), ...s.q.map((v) => sg(v) + " %"), `<b>${sg(s.moy)} %</b>`]; };
    tableau(el, ["Durée", "Période", "Nombre", "5e centile", "25e", "Médiane", "75e", "95e centile", "Moyenne"],
      [L("Mois", "mois", "tout", "toute la période"), L("Mois", "mois", "hors", "hors construction"), L("Trimestre (3 mois glissants)", "trim", "tout", "toute la période"), L("Trimestre (3 mois glissants)", "trim", "hors", "hors construction")]);
  }


  /* ---------- temps passé sous le sommet ---------- */
  function sousHist(el, S) {
    const H = 280, {svg, W, show, hide} = boite(el, H), m = {t: 50, r: 14, b: 54, l: 40}, large = W >= 520;
    const tj = S.episodes.map((e) => e.j), hj = S.episodes.filter((e) => e.s >= S.coupure).map((e) => e.j);
    if (!tj.length) { txt(svg, W / 2, H / 2, "aucune baisse de " + S.seuil + " % ou plus", {"text-anchor": "middle"}); return; }
    const x = d3.scaleLinear().domain([0, d3.max(tj)]).nice().range([m.l, W - m.r]);
    const bin = d3.bin().domain(x.domain()).thresholds(x.ticks(large ? 14 : 8)), bt = bin(tj), bh = bin(hj);
    const y = d3.scaleLinear().domain([0, d3.max(bt.map((b) => b.length).concat(bh.map((b) => b.length)))]).nice().range([H - m.b, m.t]);
    for (const t of y.ticks(4)) { if (t !== Math.round(t)) continue; ligneH(svg, m.l, W - m.r, y(t)); txt(svg, m.l - 6, y(t) + 4, String(t), {"text-anchor": "end"}); }
    for (const t of x.ticks(large ? 8 : 5)) txt(svg, x(t), H - m.b + 16, t >= 365 ? f1(t / 365).replace(",0", "") + " an" + (t >= 730 ? "s" : "") : t + " j", {"text-anchor": "middle"});
    bt.forEach((b) => svg.append("rect").attr("x", x(b.x0) + 1).attr("width", Math.max(1, x(b.x1) - x(b.x0) - 2)).attr("y", y(b.length)).attr("height", H - m.b - y(b.length))
      .style("fill", ACC).style("fill-opacity", 0.55)
      .on("pointermove", (ev) => show(ev, `${b.length} baisse(s) restée(s) sous le sommet de ${f0(b.x0)} à ${f0(b.x1)} jours`)).on("pointerleave", hide));
    const ligne = d3.line().curve(d3.curveStepAfter).x((d) => x(d[0])).y((d) => y(d[1]));
    if (hj.length) svg.append("path").attr("d", ligne(bh.map((b) => [b.x0, b.length]).concat([[bh[bh.length - 1].x1, bh[bh.length - 1].length], [bh[bh.length - 1].x1, 0]])))
      .style("fill", "none").style("stroke", "var(--color-fg)").style("stroke-width", 1.5);
    const T = S.tout, mq = [[T.med, large ? "médiane " + f0(T.med) + " j" : "méd.", 0], [T.max, large ? "la plus longue " + f0(T.max) + " j" : "max", 1]].sort((u, w) => u[0] - w[0]);
    mq.forEach(([v, nom, r], i) => { const yy = m.t - 14 + i * 12; ligneV(svg, x(v), yy + 4, H - m.b, "var(--color-fg)").style("stroke-dasharray", "4 3");
      txt(svg, Math.min(x(v), W - 70), yy, nom, {"text-anchor": x(v) > W - 70 ? "start" : "middle", "_font-size": "10px", _fill: "var(--color-fg)"}); });
    const lg = svg.append("g").attr("transform", `translate(${m.l},${H - 6})`), dx = large ? 185 : 0, dy = large ? 0 : 15;
    lg.append("rect").attr("y", -9 - dy).attr("width", 10).attr("height", 10).style("fill", ACC).style("fill-opacity", 0.55); txt(lg, 15, -dy, "toute la période (barres)");
    lg.append("line").attr("x1", dx).attr("x2", dx + 16).attr("y1", -4).attr("y2", -4).style("stroke", "var(--color-fg)").style("stroke-width", 1.5); txt(lg, dx + 22, 0, "hors construction (trait)");
  }
  function sousTable(el, S) {
    const j = (v) => (v >= 365 ? `${f0(v)} j (${f1(v / 365)} an${v >= 730 ? "s" : ""})` : `${f0(v)} j`);
    const L = (t, d) => [t, String(d.n), j(d.med), j(d.q75), d.plus_longue ? `<b>${j(d.max)}</b> <span class="rb-ic">(${d.plus_longue.s} → ${d.plus_longue.r}, ${f1(d.plus_longue.p)} %)</span>` : "–", f0(d.pct_sous) + " %"];
    const rows = [L("Toute la période", S.tout), L("Hors construction", S.hors)];
    if (S.en_cours) rows.push([`<i>Baisse en cours</i>`, "", `depuis le ${S.en_cours.s} : ${f0(S.en_cours.jours)} j`, `creux ${f1(S.en_cours.creux_pct)} %, actuel ${f1(S.en_cours.actuel_pct)} %`, "pas encore rattrapée", ""]);
    tableau(el, ["Période", `Baisses ≥ ${S.seuil} %`, "Durée médiane", "3 sur 4 durent moins de", "La plus longue", "Part du temps sous le sommet"], rows);
  }

  /* ---------- mois par mois ---------- */
  function calendrier(el, R) {
    const ans = [...new Set(R.map((r) => r.t.slice(0, 4)))], mois = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
    const W0 = Math.max(640, el.clientWidth || 640), x0 = 44, cw = (W0 - x0 - 70) / 12, rh = 24, y0 = 22, H = y0 + ans.length * rh + 8;
    el.style.overflowX = "auto";
    const {svg, show, hide} = boite(el, H, 640);
    const ech = d3.max(R, (r) => Math.abs(r.v)) > 25 ? 55 : 22;
    mois.forEach((m, j) => txt(svg, x0 + j * cw + cw / 2, 12, m, {"text-anchor": "middle"}));
    txt(svg, x0 + 12 * cw + 34, 12, "année", {"text-anchor": "middle", "_font-weight": 600, _fill: "var(--color-fg)"});
    for (const r of R) { const j = +r.t.slice(5, 7) - 1, i = ans.indexOf(r.t.slice(0, 4));
      svg.append("rect").attr("x", x0 + j * cw + 1).attr("y", y0 + i * rh + 1).attr("width", cw - 2).attr("height", rh - 2).attr("rx", 3)
        .style("fill", r.v > 0 ? OK : BAD).style("fill-opacity", Math.min(0.65, 0.1 + Math.abs(r.v) / ech))
        .on("pointermove", (ev) => show(ev, `<b>${r.t}</b><br>${sg(r.v)} %${r.btc == null ? "" : `<br>BTC : ${sg(r.btc)} %`}`)).on("pointerleave", hide);
      txt(svg, x0 + j * cw + cw / 2, y0 + i * rh + rh / 2 + 4, sg(r.v), {"text-anchor": "middle", "pointer-events": "none", _fill: "var(--color-fg)", "_font-weight": Math.abs(r.v) >= ech / 2.75 ? 600 : 400}); }
    ans.forEach((a, i) => { const s = R.filter((r) => r.t.startsWith(a)), tot = s.reduce((p, r) => p * (1 + r.v / 100), 1) - 1;
      txt(svg, x0 - 6, y0 + i * rh + rh / 2 + 4, a, {"text-anchor": "end", _fill: "var(--color-fg)"});
      txt(svg, x0 + 12 * cw + 34, y0 + i * rh + rh / 2 + 4, sg(tot * 100) + " %" + (s.length < 12 ? "*" : ""), {"text-anchor": "middle", "_font-weight": 600, _fill: tot >= 0 ? "var(--color-fg)" : BAD}); });
  }
  function calTable(el, R, nom) {
    const g = R.filter((r) => r.v > 0), p = R.filter((r) => r.v <= 0), rec = R.filter((r) => r.t >= "2023");
    const best = d3.greatest(R, (r) => r.v), worst = d3.least(R, (r) => r.v);
    tableau(el, [`Mesure (${R.length} mois)`, nom], [
      ["Mois gagnants", f0(100 * g.length / R.length) + " % (depuis 2023 : " + f0(100 * rec.filter((r) => r.v > 0).length / rec.length) + " %)"],
      ["Rendement moyen / médian par mois", sg(d3.mean(R, (r) => r.v)) + " % / " + sg(d3.median(R, (r) => r.v)) + " %"],
      ["Gain moyen / perte moyenne", sg(d3.mean(g, (r) => r.v)) + " % / " + sg(d3.mean(p, (r) => r.v)) + " % (ratio " + f1(d3.mean(g, (r) => r.v) / -d3.mean(p, (r) => r.v)) + ")"],
      ["Écart-type mensuel", f1(d3.deviation(R, (r) => r.v)) + " %"],
      ["Meilleur / pire mois", `${sg(best.v)} % (${best.t}) / ${sg(worst.v)} % (${worst.t})`]]);
  }
  function sourire(el, Rr) {
    const R = Rr.filter((r) => r.btc != null), H = 340, m = {t: 54, r: 14, b: 36, l: 50}, {svg, W, show, hide} = boite(el, H);
    const x = d3.scaleLinear().domain([Math.min(-45, d3.min(R, (r) => r.btc)), Math.max(65, d3.max(R, (r) => r.btc))]).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([Math.min(-20, d3.min(R, (r) => r.v)), Math.max(60, d3.max(R, (r) => r.v))]).nice().range([H - m.b, m.t]);
    for (const t of x.ticks(6)) { ligneV(svg, x(t), m.t, H - m.b, t === 0 ? "var(--cds-chart-axis)" : "var(--cds-chart-grid)"); txt(svg, x(t), H - m.b + 15, sg(t) + " %", {"text-anchor": "middle"}); }
    for (const t of y.ticks(5)) { ligneH(svg, m.l, W - m.r, y(t), t === 0 ? "var(--cds-chart-axis)" : "var(--cds-chart-grid)"); txt(svg, m.l - 6, y(t) + 4, sg(t) + " %", {"text-anchor": "end"}); }
    txt(svg, (m.l + W - m.r) / 2, H - 4, "variation du BTC dans le mois", {"text-anchor": "middle"}); txt(svg, m.l, m.t - 40, "rendement de la v5.1 dans le mois");
    for (const r of R) svg.append("circle").attr("cx", x(r.btc)).attr("cy", y(r.v)).attr("r", 4).style("fill", "var(--cds-chart-muted)").style("fill-opacity", 0.75)
      .on("pointermove", (ev) => show(ev, `<b>${r.t}</b><br>BTC ${sg(r.btc)} % · v5.1 ${sg(r.v)} %`)).on("pointerleave", hide);
    for (const [lo, hi] of [[-100, -20], [-20, -5], [-5, 5], [5, 20], [20, 100]]) {
      const s = R.filter((r) => r.btc > lo && r.btc <= hi); if (!s.length) continue;
      const mm = d3.mean(s, (r) => r.v), a = x(Math.max(lo, x.domain()[0])) + 3, b = x(Math.min(hi, x.domain()[1])) - 3;
      svg.append("line").attr("x1", a).attr("x2", b).attr("y1", y(mm)).attr("y2", y(mm)).style("stroke", ACC).style("stroke-width", 3);
      txt(svg, (a + b) / 2, m.t - 22, sg(mm) + " %", {"text-anchor": "middle", _fill: ACC, "_font-weight": 600});
      txt(svg, (a + b) / 2, m.t - 9, `${f0(100 * s.filter((r) => r.v > 0).length / s.length)} % gagn. · ${s.length} m`, {"text-anchor": "middle", "_font-size": "10px"}); }
  }

  /* ---------- mélange ---------- */
  function poidsChart(el, P) {
    const H = 300, {svg, W, show, hide} = boite(el, H), pw = (W - 70) / 2;
    const pans = [{x0: 40, t: "Sharpe", ka: "s_a", kb: "s_b", tk: f1}, {x0: 70 + pw, t: "Pire recul", ka: "dd_a", kb: "dd_b", tk: (v) => f0(v) + " %"}];
    for (const Pn of pans) {
      const x = d3.scaleLinear().domain([0, 100]).range([Pn.x0, Pn.x0 + pw - 10]);
      const y = d3.scaleLinear().domain(d3.extent(P.flatMap((r) => [r[Pn.ka], r[Pn.kb]]))).nice().range([H - 40, 40]);
      txt(svg, Pn.x0, 16, Pn.t, {"_font-weight": 600, _fill: "var(--color-fg)"});
      for (const t of y.ticks(5)) { ligneH(svg, Pn.x0, Pn.x0 + pw - 10, y(t)); txt(svg, Pn.x0 - 4, y(t) + 4, Pn.tk(t), {"text-anchor": "end", "_font-size": "10px"}); }
      for (const t of [0, 20, 40, 60, 80, 100]) txt(svg, x(t), H - 24, t + " %", {"text-anchor": "middle", "_font-size": "10px"});
      ligneV(svg, x(40), 34, H - 40, "var(--cds-chart-reference)").style("stroke-dasharray", "4 3"); txt(svg, x(40), 32, "actuel 40 %", {"text-anchor": "middle", "_font-size": "10px"});
      for (const [k, o] of [[Pn.ka, 0.4], [Pn.kb, 1]]) {
        svg.append("path").datum(P).attr("d", d3.line().x((r) => x(r.w)).y((r) => y(r[k]))).style("fill", "none").style("stroke", ACC).style("stroke-opacity", o).style("stroke-width", 2.4);
        for (const r of P) svg.append("circle").attr("cx", x(r.w)).attr("cy", y(r[k])).attr("r", 3.5).style("fill", ACC).style("fill-opacity", o)
          .on("pointermove", (ev) => show(ev, `<b>${r.w} % de crypto</b><br>2018–2022 : Sharpe ${f2(r.s_a)}, recul ${f1(r.dd_a)} %, ${f1(r.r_a)} %/an<br>2023–2026 : Sharpe ${f2(r.s_b)}, recul ${f1(r.dd_b)} %, ${f1(r.r_b)} %/an`)).on("pointerleave", hide);
      }
    }
    txt(svg, W / 2, H - 4, "part de la crypto v5.1 — trait pâle 2018–2022, trait plein 2023–2026", {"text-anchor": "middle"});
  }
  function reculsChart(el, R) {
    const d = R.map((r) => ({...r, t: d3.timeParse("%Y-%m-%d")(r.t)})), H = 300, m = {t: 26, r: 14, b: 26, l: 44}, {svg, W, show, hide} = boite(el, H);
    const x = d3.scaleTime().domain(d3.extent(d, (r) => r.t)).range([m.l, W - m.r]), y = d3.scaleLinear().domain([d3.min(d, (r) => Math.min(r.m, r.c, r.e)), 0]).nice().range([H - m.b, m.t]);
    for (const t of y.ticks(5)) { ligneH(svg, m.l, W - m.r, y(t), t === 0 ? "var(--cds-chart-axis)" : "var(--cds-chart-grid)"); txt(svg, m.l - 6, y(t) + 4, f0(t) + " %", {"text-anchor": "end"}); }
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(W < 500 ? 5 : 9).tickFormat(d3.timeFormat("%Y")));
    const S = [["c", "Crypto v5.1 seule", "var(--cds-chart-muted)", 1.3, ""], ["e", "ETF A ×1,5 seul", "var(--color-fg-muted)", 1.3, "4 3"], ["m", "Mélange 60/40", ACC, 2.6, ""]];
    for (const [k, , c, w, da] of S) svg.append("path").datum(d).attr("d", d3.line().x((r) => x(r.t)).y((r) => y(r[k]))).style("fill", "none").style("stroke", c).style("stroke-width", w).style("stroke-dasharray", da);
    S.forEach(([, lab, c, w, da], i) => { svg.append("line").attr("x1", m.l + i * 140).attr("x2", m.l + 20 + i * 140).attr("y1", 10).attr("y2", 10).style("stroke", c).style("stroke-width", w).style("stroke-dasharray", da);
      txt(svg, m.l + 26 + i * 140, 14, lab); });
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).style("fill", "transparent")
      .on("pointermove", (ev) => { const [px] = d3.pointer(ev); const r = d[d3.bisector((q) => q.t).center(d, x.invert(px))];
        show(ev, `<b>${d3.timeFormat("%d/%m/%Y")(r.t)}</b><br>Mélange ${f1(r.m)} %<br>Crypto ${f1(r.c)} %<br>ETF ${f1(r.e)} %`); }).on("pointerleave", hide);
  }
  function serieChart(el, D, k, lab, fmt, ref) {
    const d = D.map((r) => ({t: d3.timeParse("%Y-%m-%d")(r.t), v: r[k]})), H = 220, m = {t: 16, r: 14, b: 26, l: 44}, {svg, W, show, hide} = boite(el, H);
    const x = d3.scaleTime().domain(d3.extent(d, (r) => r.t)).range([m.l, W - m.r]), y = d3.scaleLinear().domain(d3.extent(d.map((r) => r.v).concat(ref))).nice().range([H - m.b, m.t]);
    for (const t of y.ticks(5)) { ligneH(svg, m.l, W - m.r, y(t)); txt(svg, m.l - 6, y(t) + 4, fmt(t), {"text-anchor": "end"}); }
    for (const v of ref) ligneH(svg, m.l, W - m.r, y(v), "var(--cds-chart-reference)").style("stroke-dasharray", "4 3");
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(W < 500 ? 5 : 9).tickFormat(d3.timeFormat("%Y")));
    svg.append("path").datum(d).attr("d", d3.line().x((r) => x(r.t)).y((r) => y(r.v))).style("fill", "none").style("stroke", ACC).style("stroke-width", 1.8);
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).style("fill", "transparent")
      .on("pointermove", (ev) => { const [px] = d3.pointer(ev); const r = d[d3.bisector((q) => q.t).center(d, x.invert(px))];
        show(ev, `<b>${d3.timeFormat("%d/%m/%Y")(r.t)}</b><br>${lab} : ${fmt(r.v)}`); }).on("pointerleave", hide);
  }

  /* ---------- textes ---------- */
  const NOTE = (s) => `<p class="pv-note">${s}</p>`, FIG = (k, h) => `<div class="dt-fig rb-fig" data-rb="${k}" style="min-height:${h}px"></div>`;
  const TAB = (k) => `<div class="pv-tab rb-fig" data-rb="${k}"></div>`, H3 = (s) => `<h3 class="rb-h3">${s}</h3>`, TXT = (s) => (s ? `<p class="rb-txt">${s}</p>` : "");
  const L_SENS = "Comment lire : chaque ligne est un réglage. On le multiplie par 0,5, 0,75, 1,25 puis 1,5 (un seul à la fois, tout le reste figé) et on note le Sharpe ; plus le point est foncé, plus le facteur est grand. Le pointillé est le modèle actuel. Points serrés autour du pointillé = <b>plateau</b> (le résultat ne tient pas à un réglage précis) ; points qui montent d'un côté = <b>pente</b> ; points tous à gauche du pointillé = <b>pic</b> (tout écart coûte, signe possible d'ajustement au passé) ; chute brutale d'un seul côté = <b>falaise</b>. Les réglages sont triés du plus sensible (en haut, en gras) au moins sensible. Si le classement est le même à gauche (construction) et à droite (période récente), le résultat n'est pas un hasard de période. Survolez un point pour le détail.";
  const L_DEP = "Comment lire : chaque point est un mois d'entrée possible. Ligne pâle : ce qu'aurait rapporté le modèle sur les 12 mois suivants ; ligne épaisse : par an sur les 36 mois suivants (elle s'arrête 3 ans avant aujourd'hui). Axe logarithmique pour que +100 % et −50 % pèsent pareil. Points rouges : départs qui perdaient de l'argent au bout d'un an. Le tableau compte ces départs et donne le pire cas et la médiane.";
  const L_MC = "Comment lire : on fabrique 5 000 avenirs possibles de 3 ans en recollant au hasard des morceaux de 20 séances pris dans l'historique réel. Les morceaux gardent les mauvaises périodes entières (les pertes arrivent groupées), ce que ne fait pas un tirage trade par trade, qui sous-estime le risque. L'histogramme montre le pire recul (la plus forte baisse depuis un sommet) de chaque avenir simulé ; pointillés : médiane, 1 fois sur 10, 1 fois sur 100 ; en rouge, le dixième le plus défavorable. Le tableau compare deux sources de tirage : tout l'historique, ou seulement la période récente. « Perte à 3 ans » = part des avenirs qui finissent sous le capital de départ. Un recul de cette taille fait partie du fonctionnement normal : c'est l'ordre de grandeur à accepter avant d'investir.";
  const L_HZ = "Comment lire : on fabrique 1 000 stratégies « au hasard » qui gardent exactement les positions du modèle (même taille, même levier, même durée, même sens), mais décalées dans le temps au hasard, actif par actif. Elles ont la même exposition au marché ; seul le moment d'entrée et de sortie est tiré au sort. En gris, leurs Sharpe ; en orange, celui du modèle. La <b>p-value</b> est la part des stratégies au hasard qui font au moins aussi bien que le modèle : sous 0,05 (vert), il est très peu probable que le résultat vienne de la chance ; au-dessus (rouge), le hasard fait aussi bien assez souvent. Sharpe avant frais pour comparer à armes égales.";
  const L_ESP = "Comment lire : l'<b>espérance</b> est ce que l'on gagne en moyenne. L'<b>intervalle de confiance à 95 %</b> (entre crochets, ou la barre pâle) est la fourchette où se trouve probablement la vraie valeur, compte tenu du nombre limité de mois observés : plus il est large, moins on est sûr. Il est calculé par bootstrap par blocs (on retire au hasard des morceaux de l'historique des milliers de fois), ce qui respecte les pertes groupées. La <b>p-value</b> répond à : « si le modèle ne gagnait rien en moyenne, quelle chance aurait-on de voir un résultat aussi bon ? ». Sous 0,05, le gain moyen est statistiquement différent de zéro. Le test t est la version classique, donnée pour comparaison. Ces chiffres disent que le gain a été réel sur le passé ; ils ne disent pas qu'il continuera.";
  const L_CAL = "Comment lire : une case par mois, vert pour un gain, rouge pour une perte, d'autant plus foncée que le mois est fort ; la dernière colonne donne l'année entière (* = année incomplète). Survolez une case pour le détail.";
  const LIM = NOTE("Limites : les réglages varient un à la fois ; la période récente a déjà été lue plusieurs fois au cours du projet ; pas de retard d'exécution ni de panne de broker dans les backtests ; une seule source de données par marché ; les intervalles de confiance supposent que l'avenir ressemble au passé. Résultats de backtests : ils ne garantissent rien pour l'avenir et ne sont pas un conseil financier.");

  const depSynth = (M) => { const d = M.departs, a = d.filter((r) => r.a < 0).length, s = d.filter((r) => r.b != null), pa = d3.least(d, (r) => r.a), pb = d3.least(s, (r) => r.b);
    return [["Départ au hasard, 1 an", `${a ? f0(100 * a / d.length) + " % des départs perdent" : "aucun départ perdant"} (pire ${sg(pa.a)} %)`],
      ["Départ au hasard, 3 ans", `${s.some((r) => r.b < 0) ? "des départs perdent" : "aucun départ perdant"} (pire ${sg(pb.b)} % par an)`]]; };
  const mcSynth = (M) => [["Pire recul probable sur 3 ans", `${f1(M.mc.tout.dd_med)} % en médiane, ${f1(M.mc.tout.dd_10)} % une fois sur 10 (${f1(M.mc.recent.dd_10)} % si l'avenir ressemble à la période récente)`]];
  const hzSynth = (M) => [["Contre le hasard", `Sharpe ${f2(M.hasard.t.sharpe_reel)} contre ${f2(M.hasard.t.sharpe_med)} en médiane au hasard ; p-value ${pv(M.hasard.t.p)}`]];
  const espSynth = (M) => { const e = M.esperance.find((x) => x.periode === "Hors construction");
    return [["Espérance hors construction", `${sg(e.mois_moy)} % par mois [${sg(e.mois_lo)} ; ${sg(e.mois_hi)}], p-value ${pv(e.p_boot)}`]]; };

  const SECTIONS = {
    crypto: {sec: "diagnostic", id: "carte-robustesse-crypto", titre: "Robustesse du modèle crypto (v5.1)", seuil: 0.3, nom: "Crypto v5.1", recent: "2023–2026 seulement",
      hz: [["t", "Toute la période"], ["a", "2018–2022 (construction)"], ["b", "2023–2026 (hors construction)"]],
      synth: (M) => [["Réglages", "16 sur 20 en plateau"], ["Points sensibles", "horizons du momentum (pic), stop à 2–3 ATR (falaise), seuil de la coupe à 3 % (falaise), seuil du frein (irrégulier)"],
        ...depSynth(M), ...mcSynth(M), ...hzSynth(M), ...espSynth(M)],
      conc: "La v5.1 tient sur 16 de ses 20 réglages, y compris la durée et la fenêtre de la coupe après rebond. Son résultat bat nettement le hasard sur toutes les périodes, et l'espérance reste positive et significative sur 2023–2026. Le point fragile reste le choix des horizons du momentum. Le prix à payer est le risque : sur 3 ans, un recul de plus de 44 % arrive une fois sur 10 (plus de 51 % si l'avenir ressemble à 2023–2026).",
      sensTxt: "Lecture des réglages sensibles : <b>horizons</b> — pic, des horizons plus longs font tomber le Sharpe récent à 1,00 puis 0,93 ; <b>stop</b> — rien ne change à 5 ou 6 ATR, mais à 2–3 ATR il coupe de bonnes tendances ; <b>seuil de la coupe</b> — de 4,5 % à 9 % c'est un plateau (1,74 à 1,79 sur la construction), mais à 3 % la coupe se déclenche trop souvent (1,54 / 1,03) : 6 % est au milieu du plateau ; <b>seuil du frein</b> — en dents de scie (37,9 % très bon, 56,9 % mauvais, 75,8 % bon), l'apport du frein dépend de quelques épisodes. La durée (3 j) et la fenêtre (24 h) de la coupe forment des plateaux."},
    etf: {sec: "etf-diagnostic", id: "carte-robustesse-etf", titre: "Robustesse du modèle ETF A", seuil: 0.15, nom: "ETF A", recent: "2021–2026 seulement",
      hz: [["t", "2002–2026"], ["a", "2002–2020 (construction)"], ["b", "2021–2026 (hors construction)"]],
      synth: (M) => [["Réglages", "12 sur 16 en plateau, la plupart à ±0,03 de Sharpe"], ["Points sensibles", "fenêtre et moyenne du Double 7, panique à 2 jours, levier (meilleur à 1×)"],
        ...depSynth(M), ...mcSynth(M), ...hzSynth(M), ...espSynth(M)],
      conc: "Le modèle ETF ne repose sur aucun réglage fin et son espérance est positive et significative sur toutes les périodes. Sur 2002–2026, il bat nettement des stratégies qui gardent ses positions mais les placent à des moments tirés au sort (p-value 0,001) : son choix du moment compte. Depuis 2021, en revanche, l'avantage sur le hasard n'est plus net (Sharpe 0,98 contre 1,04 pour les meilleurs 5 % du hasard, p-value ≈ 0,10) : la période récente a surtout récompensé le fait d'être investi. C'est cohérent avec le diagnostic de 2021 (corrélation actions–obligations devenue positive) et un argument pour la piste diversification.",
      sensTxt: "Lecture des réglages sensibles (modèle inchangé depuis le 14/12/2026, même carte) : <b>levier maximal</b> — pente, le Sharpe baisse quand le levier monte (0,85 / 0,98 à 1×, 0,81 / 0,87 à 2×) ; <b>moyenne longue du Double 7</b> — bascule, 200 jours est un compromis ; <b>fenêtre du Double 7</b> — falaise sous 7 jours ; <b>durée de la panique</b> — acheter après 2 jours seulement fait tomber le Sharpe à 0,74 / 0,75."},
    melange: {sec: "m-melange", id: "carte-robustesse-melange", titre: "Robustesse du mélange 60/40", seuil: 0.3, nom: "Mélange 60/40", recent: "2023–2026 seulement",
      hz: [["t", "2018–2026"], ["a", "2018–2022"], ["b", "2023–2026"]],
      synth: (M) => [["Part de la crypto", "plateau de 30 à 60 % ; 40 % est le meilleur Sharpe récent"], ["Rééquilibrage", "de « chaque jour » à « écart > 10 points » : même résultat ; ne jamais rééquilibrer double le recul"],
        ...depSynth(M), ...mcSynth(M), ...hzSynth(M), ...espSynth(M)],
      conc: "Le mélange est la forme la plus robuste : un seul départ perdant sur un an en 96 (−2,4 %), un pire recul probable sur 3 ans deux fois plus faible que la crypto seule, et un résultat qui bat nettement le hasard. Il dépend peu du levier de l'ETF ; les horizons du momentum crypto restent le réglage qui pèse le plus.",
      sensTxt: ""},
  };

  function corps(k) {
    const S = SECTIONS[k], mx = k === "melange";
    let h = `<h2 class="dt-h2">${S.titre}</h2>
      <p class="dt-sub">Tests d'information calculés le 16/12/2026 : aucun réglage n'a été changé. Backtests du code de production, frais compris${mx ? " (mélange : ETF A ×1,5 + crypto v5.1, remis à 60/40 quand la crypto sort de 35–45 %)" : ""}.</p>
      ${H3("Synthèse")}${TAB("synth")}<p class="rb-conc">${S.conc}</p>`;
    if (!mx) h += `${H3("1. Sensibilité des réglages")}${FIG("sens", 420)}${NOTE(L_SENS)}${TXT(S.sensTxt)}`;
    else h += `${H3("1. Part de la crypto")}${FIG("poids", 300)}${NOTE("Comment lire : à gauche le Sharpe, à droite le pire recul du mélange selon la part de crypto (0 % = ETF seul, 100 % = crypto seule) ; trait pâle 2018–2022, trait plein 2023–2026. De 30 à 60 % de crypto le Sharpe reste sur un plateau ; au-delà, le recul se creuse vite sur la période récente. 40 % n'est donc pas un réglage fragile.")}
      ${H3("2. Rééquilibrage et levier de l'ETF")}${TAB("bandes")}${TAB("levier")}${NOTE("Comment lire : chaque ligne rejoue le mélange avec une autre règle ; Sharpe / pire recul / rendement par an. Rééquilibrer chaque jour ou seulement quand l'écart dépasse 10 points donne le même résultat ; ne jamais rééquilibrer laisse la crypto prendre toute la place et double le recul. Le levier de l'ETF compte peu dans le mélange : 1× réduit un peu le recul, 2× ajoute un peu de rendement.")}
      ${H3("3. Réglages crypto sensibles, à l'intérieur du mélange")}${FIG("sens", 300)}${NOTE("Comment lire : même lecture que la carte de sensibilité de chaque modèle, mais c'est le Sharpe du mélange qui est mesuré quand on change un réglage de la crypto v5.1 (ETF A ×1,5 inchangé), ou le levier de l'ETF. Le mélange amortit la fragilité des réglages : la pire variante garde un Sharpe nettement au-dessus de celui de la crypto seule.")}`;
    const n = mx ? 3 : 1;
    h += `${H3(`${n + 1}. Date de départ`)}${FIG("departs", 300)}${TAB("departs-t")}${NOTE(L_DEP)}
      ${H3(`${n + 2}. Pires reculs probables (Monte-Carlo par blocs)`)}${FIG("mc", 260)}${TAB("mc-t")}${NOTE(L_MC)}
      ${H3(`${n + 3}. Comparaison au hasard`)}${FIG("hz", 250)}${TAB("hz-t")}${NOTE(L_HZ)}
      ${H3(`${n + 4}. Espérance de gain, intervalles de confiance et p-values`)}${FIG("esp", 300)}${TAB("esp-t")}${H3("Rendement annuel composé")}${TAB("cagr-t")}${NOTE("Comment lire : le <b>rendement annuel composé</b> est le taux par an qui transforme le capital de départ en capital final, pertes comprises ; son intervalle à 95 % est calculé par blocs de jours, comme les autres. Le rendement attendu par an du graphique ci-dessus met la moyenne journalière à l’échelle d’une année : il est plus optimiste quand le modèle est volatil. Pour se projeter, le rendement composé est le chiffre le plus prudent.")}${k === "crypto" ? TAB("camp-t") + NOTE("Le second tableau regarde chaque campagne (période où une position garde le même sens sur un actif) : un tiers seulement gagnent, mais elles gagnent en moyenne 5 à 7 fois ce que perdent les autres. L'espérance par campagne est positive, avec un intervalle qui ne touche pas zéro, sur les deux périodes.") : ""}${NOTE(L_ESP)}
      ${H3(`${n + 5}. Mois par mois`)}${FIG("cal", 260)}${TAB("cal-t")}${NOTE(L_CAL)}${H3("Distribution des mois et des trimestres")}${FIG("dist-m", 290)}${FIG("dist-q", 290)}${TAB("dist-t")}${NOTE("Comment lire : chaque barre compte la part des mois (graphique du haut) ou des fenêtres de 3 mois consécutifs (graphique du bas) dont le rendement tombe dans la case, sur toute la période ; le trait donne la même forme hors construction. Les traits pointillés sont les centiles : 5 % des périodes font moins que le 5e, 95 % font moins que le 95e, la moitié font moins que la médiane. Le trait vert plein est la moyenne. Quand la moyenne est bien au-dessus de la médiane, quelques très gros mois ou trimestres tirent la moyenne vers le haut : pour se projeter, la médiane et le 25e centile sont plus prudents. Les fenêtres de 3 mois se chevauchent, elles ne sont donc pas indépendantes.")}${H3("Temps passé sous le sommet")}${FIG("sous", 280)}${TAB("sous-t")}${NOTE("Comment lire : une <b>baisse</b> commence au dernier sommet du capital et se termine quand ce sommet est retrouvé ; la durée est le temps passé sous ce sommet (en jours). On ne garde que les baisses d’au moins 5 %. Chaque barre compte les baisses dont la durée tombe dans la case. La médiane dit combien de temps il faut en général, la plus longue montre le pire creux déjà vécu. La baisse en cours, pas encore rattrapée, est listée à part : sa durée finale n’est pas connue. La dernière colonne donne la part des jours où le capital était sous son plus haut.")}`;
    if (k === "crypto") h += `${H3("7. Quand la v5.1 gagne-t-elle ?")}${FIG("sourire", 340)}${NOTE("Comment lire : chaque point est un mois, placé selon la variation du BTC (horizontal) et le rendement de la v5.1 (vertical). Les traits orange donnent le rendement moyen par tranche de variation du BTC, avec la part de mois gagnants et le nombre de mois. La forme en « sourire » dit que le modèle gagne quand le BTC bouge fort, à la hausse comme à la baisse, et perd un peu quand il stagne : c'est un pari sur les grands mouvements, pas sur la hausse du BTC.")}`;
    if (mx) h += `${H3("9. Crises : les deux modèles perdent-ils ensemble ?")}${FIG("reculs", 300)}${TAB("crises-t")}${NOTE("Comment lire : le graphique montre la distance au dernier sommet du mélange (orange) et de chaque jambe seule. Le tableau donne les pires mois du mélange et ce qu'a fait chaque jambe. Les deux modèles perdent le même mois à peine plus souvent que s'ils étaient indépendants, et leurs rendements quotidiens ne sont presque pas liés : la plupart des pires mois de l'un sont amortis par l'autre. Le seul vrai épisode commun reste février–mars 2023.")}`;
    return h + LIM;
  }

  function diagMelange() {
    const s = document.getElementById("m-melange"); if (!s || document.getElementById("carte-diag-melange")) return;
    const c = document.createElement("div"); c.className = "dt-card dt-sec rb-carte"; c.id = "carte-diag-melange";
    c.innerHTML = `<h2 class="dt-h2">Diagnostic du mélange 60/40, 2018 à aujourd'hui</h2>
      <p class="dt-sub">Mélange rejoué depuis le 1er janvier 2018 : 60 % ETF A ×1,5, 40 % crypto v5.1, remis à 60/40 quand la crypto sort de 35–45 % (transfert de 0,2 %, un jour de délai).</p>
      ${H3("Année par année")}${TAB("annees")}${NOTE("Comment lire : rendement de l'année du mélange et de chaque modèle seul, puis la part du résultat du mélange apportée par chaque jambe (en points de pourcentage). La crypto apporte l'essentiel du rendement les bonnes années ; l'ETF stabilise les années où la crypto cale.")}
      ${H3("Part de la crypto au fil du temps")}${FIG("poids-hist", 220)}${NOTE("Comment lire : part de la crypto dans le portefeuille. Les pointillés marquent la bande 35–45 % ; chaque fois que la courbe en sort, on remet 60/40 le lendemain (environ 4 fois par an).")}
      ${H3("Lien entre les deux modèles")}${FIG("corr", 220)}${NOTE("Comment lire : corrélation des rendements quotidiens de la crypto v5.1 et de l'ETF A ×1,5 sur 90 séances glissantes. Proche de 0 : les deux modèles bougent indépendamment, c'est ce qui fait la force du mélange. Une corrélation qui monterait durablement au-dessus de 0,5 réduirait cet avantage.")}
      ${H3("Pires reculs du mélange")}${TAB("pires")}${NOTE("Comment lire : les plus fortes baisses depuis un sommet, leur durée jusqu'au retour au sommet, et ce qu'ont fait la crypto et l'ETF seuls entre le sommet et le creux.")}`;
    s.appendChild(c); observer(c, "melange");
  }
  function carte(k) {
    const S = SECTIONS[k], s = document.getElementById(S.sec); if (!s || document.getElementById(S.id)) return;
    const c = document.createElement("div"); c.className = "dt-card dt-sec rb-carte"; c.id = S.id; c.innerHTML = corps(k);
    s.appendChild(c); observer(c, k);
  }
  const ro = new ResizeObserver((es) => es.forEach((e) => { if (e.contentRect.width > 0 && DATA) dessiner(e.target); }));
  function observer(c, k) { c.querySelectorAll(".rb-fig").forEach((el) => { el.dataset.m = k; ro.observe(el); }); }
  const largeur = new WeakMap();
  function dessiner(el) {
    const w = Math.round(el.clientWidth); if (largeur.get(el) === w) return; largeur.set(el, w);
    const k = el.dataset.m, M = DATA[k], S = SECTIONS[k];
    const st = (r) => `${f2(r.s_a)} / ${f1(r.dd_a)} % / ${f1(r.r_a)} %`, st2 = (r) => `${f2(r.s_b)} / ${f1(r.dd_b)} % / ${f1(r.r_b)} %`;
    const F = {
      synth: () => tableau(el, ["Point", "Résultat"], S.synth(M)),
      sens: () => sens(el, M.sens, M.base, S.seuil), departs: () => departs(el, M.departs), "departs-t": () => departsTable(el, M.departs),
      mc: () => mcHist(el, M.mc), "mc-t": () => mcTable(el, M.mc, S.recent), hz: () => hasardHist(el, M.hasard), "hz-t": () => hasardTable(el, M.hasard, S.hz),
      esp: () => espChart(el, M.esperance), "esp-t": () => espTable(el, M.esperance), "cagr-t": () => cagrTable(el, M.esperance), "dist-m": () => distHist(el, M.distrib, "mois", "mois"), "dist-q": () => distHist(el, M.distrib, "trim", "trimestres"), "dist-t": () => distTable(el, M.distrib), "sous": () => sousHist(el, M.sous), "sous-t": () => sousTable(el, M.sous), "camp-t": () => campTable(el, M.campagnes),
      cal: () => calendrier(el, M.mois), "cal-t": () => calTable(el, M.mois, S.nom), sourire: () => sourire(el, M.mois),
      poids: () => poidsChart(el, M.poids),
      bandes: () => tableau(el, ["Rééquilibrage", "Par an", "2018–2022 : Sharpe / recul / par an", "2023–2026"], M.bandes.map((r) => [r.b, f1(r.par_an), st(r), st2(r)])),
      levier: () => tableau(el, ["Levier de l'ETF", "2018–2022 : Sharpe / recul / par an", "2023–2026"], M.levier_etf.map((r) => [r.lev, st(r), st2(r)])),
      reculs: () => reculsChart(el, M.reculs),
      "crises-t": () => tableau(el, ["Pire mois du mélange", "Mélange", "Crypto v5.1", "ETF A ×1,5"], M.crises.pires_mois.map((r) => [r.t, sg(r.m) + " %", sg(r.c) + " %", sg(r.e) + " %"])
        .concat([[`<i>Mois où les deux perdent : ${f1(M.crises.pertes_ensemble_pct)} % (${f1(M.crises.si_independants_pct)} % s'ils étaient indépendants) · corrélation ${f2(M.crises.corr_jour)} par jour, ${f2(M.crises.corr_mois)} par mois</i>`, "", "", ""]])),
      annees: () => tableau(el, ["Année", "Mélange", "Crypto v5.1 seule", "ETF A ×1,5 seul", "Apport crypto", "Apport ETF"], M.annees.map((r) => [String(r.annee), `<b>${sg(r.melange)} %</b>`, sg(r.crypto) + " %", sg(r.etf) + " %", sg(r.part_crypto_pts) + " pts", sg(r.part_etf_pts) + " pts"])),
      "poids-hist": () => serieChart(el, M.poids_hist, "w", "part de la crypto", (v) => f0(v) + " %", [35, 45]),
      corr: () => serieChart(el, M.corr90, "c", "corrélation 90 j", f2, [0]),
      pires: () => tableau(el, ["Sommet", "Creux", "Retour", "Profondeur", "Durée", "Crypto pendant", "ETF pendant"], M.pires_reculs.map((r) => [r.sommet, r.creux, r.retour, f1(r.profondeur) + " %", r.duree + " j", sg(r.crypto) + " %", sg(r.etf) + " %"])),
    }[el.dataset.rb];
    try { F && F(); } catch (e) { console.error("robustesse", el.dataset.rb, e); el.textContent = "Graphique indisponible."; }
  }

  const css = document.createElement("style");
  css.textContent = `.rb-h3{font-size:15px;margin:22px 0 8px;color:var(--color-fg)}.rb-conc{margin:10px 0 4px;font-size:14px;line-height:1.5;color:var(--color-fg)}
    .rb-txt{font-size:13px;line-height:1.5;color:var(--color-fg-muted);margin:6px 0}.rb-carte .dt-fig{position:relative}.rb-carte .pv-tab{overflow-x:auto;margin-top:8px}
    .rb-carte svg text{font-size:11px}.rb-ic{color:var(--color-fg-muted);font-size:11px;white-space:nowrap}#m-melange .rb-carte{margin-top:16px}`;
  document.head.appendChild(css);
  carte("crypto"); carte("etf"); diagMelange(); carte("melange");
  fetch("data/robustesse.json", {cache: "no-store"}).then((r) => r.json()).then((d) => { DATA = d;
    document.querySelectorAll(".rb-fig").forEach((el) => { if (el.clientWidth > 0) dessiner(el); }); })
    .catch((e) => console.error("robustesse.json", e));
})();
