/* site/dash-shim.js — fait tourner hors de Claude la page du tableau de bord (paper/interface/index.html) :
   fournit l'objet `dash` (données, calculs, chargeurs, dessins) à partir des fichiers de data/ listés dans datasets.json. */
(function () {
  const S = {}, CALC = {}, LOAD = {}, DRAW = {}, RAW = {};
  const ok = (v) => ({status: "ok", data: v, columns: Array.isArray(v) && v.length ? Object.keys(v[0]) : [], refreshing: false, truncated: false});
  const parseCsv = (t) => d3.csvParse(t, (r) => { for (const k in r) if (r[k] === "") r[k] = null; return r; });
  function get(id) {
    if (CALC[id]) {
      const c = CALC[id], ins = c.inputs.map(get);
      if (ins.some((x) => x.status !== "ok")) return {status: ins.some((x) => x.status === "error") ? "error" : "loading", data: null};
      if (!("v" in c)) { try { c.v = c.fn(...ins.map((x) => x.data)); } catch (e) { console.error(e); return {status: "error", data: null}; } }
      return ok(c.v);
    }
    if (S[id]) return S[id];
    return {status: "loading", data: []};
  }
  function finish(id) {
    const raw = RAW[id]; if (raw === undefined) return;
    let v = raw;
    if (LOAD[id]) { try { v = LOAD[id].fn({answer: raw}); } catch (e) { console.error(e); S[id] = {status: "error", data: []}; return; } }
    S[id] = ok(v);
  }
  const visible = (el) => el.isConnected && el.getClientRects().length > 0;
  function runOne(name, el) {
    const fn = DRAW[name]; if (!fn || !visible(el)) return;
    el.__done = true;
    try { fn(el); } catch (e) { console.error("dessin " + name, e); }
  }
  function run(name) { document.querySelectorAll(`[data-draw="${CSS.escape(name)}"]`).forEach((el) => runOne(name, el)); }
  function runAll() { for (const k in CALC) delete CALC[k].v; document.querySelectorAll("[data-draw]").forEach((el) => { el.__done = false; }); Object.keys(DRAW).forEach(run); }
  function runPending() { document.querySelectorAll("[data-draw]").forEach((el) => { if (!el.__done) runOne(el.dataset.draw, el); }); }
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const el = e.target, w = Math.round(e.contentRect.width);
      if (el.__w === w) continue; el.__w = w;
      if (w > 0) runOne(el.dataset.draw, el);
    }
  });
  window.dash = {
    colors: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"],
    data: get,
    calc(id, o) { CALC[id] = o; },
    loader(id, o) { LOAD[id] = o; finish(id); },
    draw(name, fn) {
      if (fn) { DRAW[name] = typeof fn === "function" ? fn : (el) => (fn.update || fn.mount)(el); }
      run(name);
    },
    onData(fn) { fn(); document.addEventListener("dash:data", () => fn()); },
    setLink(name) { try { history.replaceState(null, "", "#" + name); } catch (e) {} },
    params: () => ({}), setParams() {}, resetParams() {}, refresh() {},
  };
  window.claude = {use: async () => ({})};
  async function boot() {
    const list = await (await fetch("data/datasets.json", {cache: "no-store"})).json();
    const byFile = {};
    for (const [id, d] of Object.entries(list)) if (!id.startsWith("__")) (byFile[d.file] = byFile[d.file] || []).push(id);
    await Promise.all(Object.entries(byFile).map(async ([file, ids]) => {
      try {
        const t = await (await fetch("data/" + file, {cache: "no-store"})).text();
        const v = file.endsWith(".json") ? JSON.parse(t) : parseCsv(t);
        for (const id of ids) { RAW[id] = v; finish(id); }
      } catch (e) { console.error(file, e); for (const id of ids) S[id] = {status: "error", data: []}; }
      runAll();
    }));
    document.querySelectorAll("[data-draw]").forEach((el) => ro.observe(el));
    document.dispatchEvent(new Event("dash:data")); runAll();
    const m = document.getElementById("maj"); if (m && list.__genere) m.textContent = list.__genere;
  }
  document.addEventListener("click", () => setTimeout(runPending, 0));
  document.addEventListener("change", () => setTimeout(runPending, 0));
  window.addEventListener("hashchange", () => setTimeout(runPending, 0));
  window.addEventListener("DOMContentLoaded", () => { document.querySelectorAll("[data-draw]").forEach((el) => ro.observe(el)); boot(); });
})();
