// Running: the pages a runner reads, beside the cyclist's. Cycling is untouched: when the archive holds both sports
// a switch in the head of Form, Goal and Nutrition picks one, remembered per viewer; with one sport there is no
// switch. A runner's Form reads as a cyclist's does: the running profile, the pace curve and every distance, the
// Critical Speed model against your bests with how sure it is, Critical Speed over time, aerobic efficiency (metres
// a heartbeat on grade-adjusted pace), fitness and fatigue, the running weeks and twelve months. Goal draws the road
// in load (live.js: a run's estimated rTSS beside a ride's TSS), or in hours before any run carries pace; a run
// opened gets its kilometres, pace against heart rate, and the run beside your recent runs.
const Run = (() => {
  const { h, s } = View, L = Logic, V = View, { mount, tooltip } = Own;
  const KEY = "lucy.sport";

  // ---------- which sport ----------
  const hasRun = () => L.rows("run_list").length >= 3;
  const hasRide = () => L.rows("bests").some((b) => b.best_w != null) || L.rows("pmc").some((r) => +r.tss > 0);
  const hours90 = (f) => { const from = L.add(L.monday(L.TODAY), -91); return L.sum(L.rows("weeks").filter((w) => w.week >= from && w.fam === f), (w) => +w.hours || 0); };
  const both = () => hasRun() && hasRide();
  function mode() {
    if (!hasRun()) return "ride";
    if (!hasRide()) return "run";
    let m = V.state.sport;
    if (!m) { try { m = localStorage.getItem(KEY); } catch (e) { m = null; } }
    if (m !== "ride" && m !== "run") m = hours90("run") > hours90("ride") ? "run" : "ride";
    V.state.sport = m;
    return m;
  }
  function set(m) { V.state.sport = m; try { localStorage.setItem(KEY, m); } catch (e) { /* the choice lasts this visit */ } V.redraw(); }
  // the switch, in the page head beside its buttons
  function inHead(el) {
    if (!both()) return;
    const cur = mode(), sw = h("div", { class: "lucy-pills sport-switch", role: "group", "aria-label": "Sport" },
      [["ride", "Cycling"], ["run", "Running"]].map(([k, t]) => h("button", { type: "button", class: "lucy-pill", "aria-pressed": String(cur === k), onclick: () => { if (cur !== k) set(k); } }, t)));
    const side = el.querySelector(".lucy-pagehead-side");
    if (side) side.prepend(sw); else el.prepend(sw);
  }

  // ---------- words for time, pace and distance ----------
  const clock = (sec) => { if (sec == null || !isFinite(sec)) return "–"; sec = Math.round(sec); const hh = Math.floor(sec / 3600), mm = Math.floor((sec % 3600) / 60), ss = sec % 60; return hh ? `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : `${mm}:${String(ss).padStart(2, "0")}`; };
  const pace = (sPerKm) => (sPerKm == null || !isFinite(sPerKm) ? "–" : clock(sPerKm));
  const paceOf = (sec, m) => (sec == null || !m ? null : sec / (m / 1000));
  const DIST = { 400: "400 m", 800: "800 m", 1000: "1 km", 1500: "1500 m", 1609: "Mile", 3000: "3 km", 5000: "5 km", 10000: "10 km" };
  const dname = (m) => DIST[m] || (m >= 42000 ? "Marathon" : m >= 21000 ? "Half Marathon" : m >= 1000 ? `${L.num(m / 1000)} km` : `${m} m`);
  const share = (best, v) => (v == null || !best ? null : Math.min(100, Math.round((100 * best) / v))); // a time: faster is more
  const weekHours = () => {
    const by = new Map(); for (const r of L.rows("run_list")) { const w = L.monday(r.date); const q = by.get(w) || { hours: 0, km: 0, kmN: 0, runs: 0, longest: 0, hrS: 0, hrT: 0 }; q.hours += +r.hours || 0; if (r.km != null) { q.km += +r.km; q.kmN++; } q.runs++; q.longest = Math.max(q.longest, +r.hours || 0); if (r.hr != null) { q.hrS += r.hr * (+r.hours || 0); q.hrT += +r.hours || 0; } by.set(w, q); }
    return by;
  };

  // ---------- the pace curve: best pace at every distance on a log scale, faster up ----------
  function paceCurve(box, rows, onPick) {
    mount(box, (W) => {
      const H = 300, AX = 22, TOP = 14, LEFT = 48, RIGHT = 10, svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "Best pace at every distance" }, box), tip = tooltip(box);
      const rs = rows.slice().sort((a, b) => a.distance_m - b.distance_m); if (rs.length < 2) return;
      const d0 = +rs[0].distance_m, d1 = +rs[rs.length - 1].distance_m, lx = (d) => LEFT + (Math.log(d / d0) / Math.log(d1 / d0)) * (W - LEFT - RIGHT);
      const SER = [["best_s", "var(--fg-tertiary)", "Best Ever", "best_date", "stroke-dasharray: var(--chart-ghost-dash)"], ["year_s", "var(--c-warm)", "Best of 12 Months", "year_date", ""], ["recent_s", "var(--pulse)", "Last 90 Days", "recent_date", ""], ["last_s", "var(--c-cypress)", "Last Run", null, "stroke-dasharray: 1 3"]];
      const pv = (r, k) => paceOf(r[k], +r.distance_m), all = rs.flatMap((r) => ["recent_s", "year_s", "last_s"].map((k) => pv(r, k))).filter((v) => v != null);
      const fast = Math.min(...all) * 0.95, slow = Math.max(...all) * 1.05, y = (p) => TOP + ((p - fast) / (slow - fast)) * (H - TOP);
      const step = slow - fast > 240 ? 60 : slow - fast > 90 ? 30 : 15;
      for (let p = Math.ceil(fast / step) * step; p < slow; p += step) { s("line", { x1: LEFT, x2: W - RIGHT, y1: Math.round(y(p)) + 0.5, y2: Math.round(y(p)) + 0.5, stroke: "var(--border-light)" }, svg); const t = s("text", { class: "lucy-chart-label", x: LEFT - 6, y: y(p) + 4, "text-anchor": "end" }, svg); t.textContent = pace(p); }
      { const t = s("text", { class: "lucy-chart-label", x: LEFT - 6, y: H - 2, "text-anchor": "end" }, svg); t.textContent = "/km"; }
      for (const r of rs) { const x = lx(+r.distance_m); s("line", { x1: Math.round(x) + 0.5, x2: Math.round(x) + 0.5, y1: TOP, y2: H, stroke: "var(--border-light)", "stroke-dasharray": "2 3" }, svg); }
      rs.filter((r, i) => i === 0 || i === rs.length - 1 || [1000, 5000, 10000].includes(+r.distance_m) || +r.distance_m >= 21000).forEach((r, i, a) => { const t = s("text", { class: "lucy-chart-label", x: lx(+r.distance_m), y: H + 16, "text-anchor": i === 0 ? "start" : i === a.length - 1 ? "end" : "middle" }, svg); t.textContent = dname(+r.distance_m).replace(" Marathon", ""); });
      const pts = (k) => rs.filter((r) => r[k] != null).map((r) => [lx(+r.distance_m), y(pv(r, k))]);
      const rp = pts("recent_s"), defs = s("defs", {}, svg), gid = "pc" + Math.random().toString(36).slice(2, 8), gr = s("linearGradient", { id: gid, class: "lucy-chart-fade", x1: 0, x2: 0, y1: 0, y2: 1, style: "--series: var(--pulse)" }, defs); s("stop", { offset: "0" }, gr); s("stop", { offset: "1" }, gr);
      if (rp.length > 1) s("path", { d: `M${rp[0][0]},${H}L${rp.map((p) => p.join(",")).join("L")}L${rp[rp.length - 1][0]},${H}Z`, fill: `url(#${gid})` }, svg);
      for (const [k, c, , , st] of SER) { const p = pts(k); if (p.length > 1) s("path", { class: "lucy-chart-line", d: roundedLinePath(p), style: `--series: ${c}; ${st}`, fill: "none" }, svg); }
      s("line", { class: "lucy-chart-axis", x1: LEFT, x2: W - RIGHT, y1: H + 0.5, y2: H + 0.5 }, svg);
      const cursor = s("line", { class: "lucy-chart-cursor", y1: TOP, y2: H, visibility: "hidden" }, svg), dots = SER.map(([, c]) => s("circle", { r: 4, fill: c, stroke: "var(--bg-primary, #fff)", "stroke-width": 1.5, visibility: "hidden" }, svg));
      let cur = null;
      const show = (e) => { const mx = e.clientX - svg.getBoundingClientRect().left; cur = rs.reduce((b, r) => (Math.abs(lx(+r.distance_m) - mx) < Math.abs(lx(+b.distance_m) - mx) ? r : b)); const cx = lx(+cur.distance_m);
        cursor.setAttribute("x1", cx); cursor.setAttribute("x2", cx); cursor.setAttribute("visibility", "visible");
        SER.forEach(([k], i) => { const v = pv(cur, k); if (v == null) { dots[i].setAttribute("visibility", "hidden"); return; } dots[i].setAttribute("cx", cx); dots[i].setAttribute("cy", y(v)); dots[i].setAttribute("visibility", "visible"); });
        tip.show(cx, y(pv(cur, "recent_s") ?? pv(cur, "year_s") ?? pv(cur, "best_s")), [[dname(+cur.distance_m), onPick && cur.recent_id ? "press to open" : ""], ...SER.map(([k, , n, dk]) => [n, cur[k] != null ? `${clock(cur[k])} · ${pace(pv(cur, k))} /km${dk && cur[dk] ? " · " + L.md(cur[dk]) : ""}` : "–"])]); };
      svg.addEventListener("pointermove", show);
      svg.addEventListener("pointerleave", () => { cursor.setAttribute("visibility", "hidden"); dots.forEach((d) => d.setAttribute("visibility", "hidden")); tip.hide(); cur = null; });
      if (onPick) { svg.style.cursor = "pointer"; svg.addEventListener("click", (e) => { show(e); if (cur && cur.recent_id) onPick(cur.recent_id); }); }
    });
  }

  // ---------- the Critical Speed model: your bests against pace = 1000 ÷ (CS + D′ ÷ time), faster up ----------
  // The efforts the fit read are filled, your other bests of 90 days hollow; under them each one against the model,
  // in seconds a kilometre (faster than the model Cypress, slower Rush), as the Critical Power model is drawn.
  const label = (svg, x, y, text, anchor = "middle", cls = "lucy-chart-label") => { const t = s("text", { class: cls, x, y, "text-anchor": anchor }, svg); t.textContent = text; return t; };
  const crisp = (v) => Math.round(v) + 0.5;
  function csChart(box, cs, bests) {
    const CS = +cs.cs_mps, DP = +cs.dprime_m || 0, modelPace = (t) => 1000 / (CS + DP / t);
    const fit = (ZV.obj(cs.efforts) || []).filter((e) => +e.seconds > 0 && +e.distance_m > 0).map((e) => ({ t: +e.seconds, m: +e.distance_m, date: e.date, inFit: true }));
    const inFitM = new Set(fit.map((e) => e.m));
    const other = bests.filter((b) => b.recent_s != null && !inFitM.has(+b.distance_m)).map((b) => ({ t: +b.recent_s, m: +b.distance_m, date: b.recent_date, id: b.recent_id, inFit: false }));
    const pts = [...fit, ...other].filter((q) => q.t >= 45).sort((a, b) => a.t - b.t).map((q) => ({ ...q, pace: q.t / (q.m / 1000), model: modelPace(q.t), res: q.t / (q.m / 1000) - modelPace(q.t) }));
    mount(box, (W, boxH) => {
      if (pts.length < 2) return;
      const H = Math.max(300, boxH || 0), AX = 20, RH = 64, GAP = 28, TOP = 24, PH = H - AX - RH - GAP - TOP;
      const t0 = Math.min(60, pts[0].t), t1 = Math.max(1800, pts[pts.length - 1].t) * 1.05, lx = (t) => 4 + (Math.log(t / t0) / Math.log(t1 / t0)) * (W - 8);
      const paces = [...pts.map((q) => q.pace), modelPace(t0), 1000 / CS], fast = Math.min(...paces) * 0.97, slow = Math.max(...paces) * 1.03, y = (p) => TOP + ((p - fast) / (slow - fast)) * PH;
      const svg = s("svg", { width: W, height: H, class: "lucy-chart", role: "img", "aria-label": pts.map((q) => `${dname(q.m)} ${clock(q.t)}, model ${clock(q.model * q.m / 1000)}`).join(", ") }, box), tip = tooltip(box);
      // the window the fit read
      if (fit.length > 1) { const a = Math.min(...fit.map((e) => e.t)), b = Math.max(...fit.map((e) => e.t)), id = "cs-region-" + Math.random().toString(36).slice(2, 7), gr = s("linearGradient", { id, class: "lucy-chart-region", x1: 0, y1: 0, x2: 1, y2: 0 }, s("defs", {}, svg));
        gr.style.setProperty("--series", "var(--pulse)"); s("stop", { offset: 0 }, gr); s("stop", { offset: 1 }, gr);
        s("rect", { x: lx(a), y: 0, width: Math.max(2, lx(b) - lx(a)), height: TOP + PH, fill: `url(#${id})` }, svg);
        s("rect", { x: lx(a), y: TOP + PH + GAP, width: Math.max(2, lx(b) - lx(a)), height: RH, fill: `url(#${id})` }, svg);
        label(svg, lx(a) + 8, 14, `Fitted: ${clock(a)}–${clock(b)}`, "start", "lucy-chart-label is-region"); }
      // pace lines
      const step = slow - fast > 240 ? 60 : slow - fast > 90 ? 30 : 15;
      for (let p0 = Math.ceil(fast / step) * step; p0 < slow; p0 += step) { s("line", { x1: 0, x2: W, y1: crisp(y(p0)), y2: crisp(y(p0)), stroke: "var(--border-light)" }, svg); label(svg, W, y(p0) - 4, `${pace(p0)} /km`, "end"); }
      // Critical Speed: the pace the model flattens onto
      s("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crisp(y(1000 / CS)), y2: crisp(y(1000 / CS)) }, svg);
      label(svg, 4, y(1000 / CS) - 4, `CS ${pace(1000 / CS)} /km`, "start");
      const model = []; for (let i = 0; i <= 80; i++) { const t = t0 * Math.pow(t1 / t0, i / 80), p0 = modelPace(t); if (y(p0) >= TOP - 4) model.push([lx(t), y(p0)]); }
      s("path", { class: "lucy-chart-line", d: roundedLinePath(model), style: "--series: var(--c-warm)" }, svg);
      for (const q of pts) {
        const x = lx(q.t), yy = y(q.pace);
        if (q.inFit) s("rect", { x: x - 3.5, y: yy - 3.5, width: 7, height: 7, rx: 1.5, fill: "var(--pulse)" }, svg);
        else s("rect", { x: x - 3, y: yy - 3, width: 6, height: 6, rx: 1.5, fill: "var(--bg-elevated-1)", stroke: "var(--fg-tertiary)", "stroke-width": 1.5 }, svg);
      }
      s("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crisp(TOP + PH), y2: crisp(TOP + PH) }, svg);
      // each best against the model, in seconds a kilometre: faster up
      const y0 = TOP + PH + GAP, ext = Math.max(5, Math.ceil(Math.max(...pts.map((q) => Math.abs(q.res))) / 5) * 5), yr = (v) => y0 + RH / 2 + (Math.max(-ext, Math.min(ext, v)) / ext) * (RH / 2);
      label(svg, 0, y0 - 8, "Best against the model (s/km)", "start");
      s("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crisp(yr(0)), y2: crisp(yr(0)) }, svg);
      label(svg, W, y0 - 8, `±${ext} s`, "end");
      for (const q of pts) { const x = lx(q.t), a = yr(0), b = yr(q.res); s("rect", { x: x - 3, y: Math.min(a, b), width: 6, height: Math.max(1, Math.abs(b - a)), rx: 1, fill: q.res <= 0 ? "var(--c-cypress)" : "var(--c-rush)" }, svg); }
      for (const [t, w] of [[60, "1′"], [180, "3′"], [300, "5′"], [600, "10′"], [1200, "20′"], [1800, "30′"], [3600, "1 h"], [7200, "2 h"], [14400, "4 h"]]) if (t >= t0 && t <= t1) label(svg, Math.max(8, Math.min(W - 12, lx(t))), H - 4, w);
      const cursor = s("line", { class: "lucy-chart-cursor", y1: 0, y2: y0 + RH, visibility: "hidden" }, svg);
      let cur = null;
      const show = (e) => { const mx = e.clientX - svg.getBoundingClientRect().left; cur = pts.reduce((b, q) => (Math.abs(lx(q.t) - mx) < Math.abs(lx(b.t) - mx) ? q : b));
        cursor.setAttribute("x1", lx(cur.t)); cursor.setAttribute("x2", lx(cur.t)); cursor.setAttribute("visibility", "visible");
        tip.show(lx(cur.t), y(cur.pace), [[dname(cur.m), cur.inFit ? "In the fit" : "Outside it"], ["Your best", `${clock(cur.t)} · ${pace(cur.pace)} /km`], ["The model", `${clock((cur.model * cur.m) / 1000)} · ${pace(cur.model)} /km`], ["Against it", `${cur.res <= 0 ? "faster" : "slower"} by ${Math.abs(Math.round(cur.res))} s/km`], ...(cur.date ? [["Set", L.md(cur.date)]] : [])]); };
      svg.addEventListener("pointermove", show);
      svg.addEventListener("pointerleave", () => { cursor.setAttribute("visibility", "hidden"); tip.hide(); cur = null; });
      svg.addEventListener("click", (e) => { show(e); if (cur && cur.id) V.go("ride", { from: "form", state: { ride: cur.id } }); });
    });
  }

  // ---------- aerobic efficiency: metres each heartbeat carried you, on grade-adjusted pace, run by run ----------
  const effOf = (r) => (r.gap_s && r.hr && +r.hr >= 90 && +r.hours >= 0.33 ? (1000 / +r.gap_s) * 60 / +r.hr : null);
  function efficiency(box, runs, onPick) {
    const pts = runs.map((r) => ({ ...r, ef: effOf(r) })).filter((r) => r.ef != null).sort((a, b) => a.date.localeCompare(b.date));
    mount(box, (W) => {
      if (pts.length < 3) return;
      const H = 220, AX = 20, TOP = 12, LEFT = 40, RIGHT = 8, svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "Metres a heartbeat, run by run" }, box), tip = tooltip(box);
      const d0 = L.add(L.TODAY, -365), t0 = L.day(d0).getTime(), t1 = L.day(L.TODAY).getTime(), x = (d) => LEFT + ((L.day(d).getTime() - t0) / (t1 - t0)) * (W - LEFT - RIGHT);
      const vs = pts.map((q) => q.ef), lo = Math.min(...vs) * 0.95, hi = Math.max(...vs) * 1.05, y = (v) => TOP + (1 - (v - lo) / (hi - lo)) * (H - TOP);
      const step = hi - lo > 0.6 ? 0.2 : 0.1;
      for (let v = Math.ceil(lo / step) * step; v < hi; v += step) { s("line", { x1: LEFT, x2: W - RIGHT, y1: crisp(y(v)), y2: crisp(y(v)), stroke: "var(--border-light)" }, svg); label(svg, LEFT - 6, y(v) + 4, v.toFixed(1), "end"); }
      label(svg, LEFT - 6, H - 2, "m", "end");
      // the six-week middle of your runs
      const line = []; for (let d = d0; d <= L.TODAY; d = L.add(d, 7)) { const w = pts.filter((q) => q.date > L.add(d, -42) && q.date <= d).map((q) => q.ef).sort((a, b) => a - b); if (w.length >= 2) line.push([x(d), y(w[Math.floor(w.length / 2)])]); }
      for (const q of pts) s("rect", { x: x(q.date) - 2.5, y: y(q.ef) - 2.5, width: 5, height: 5, rx: 1.25, fill: "var(--c-lime)", "fill-opacity": 0.8 }, svg);
      if (line.length > 1) s("path", { class: "lucy-chart-line", d: roundedLinePath(line), style: "--series: var(--pulse)", fill: "none" }, svg);
      s("line", { class: "lucy-chart-axis", x1: LEFT, x2: W - RIGHT, y1: crisp(H), y2: crisp(H) }, svg);
      for (let m = 0; m <= 12; m += 2) { const d = L.add(d0, Math.round((365 * m) / 12)); label(svg, Math.max(LEFT + 12, Math.min(W - 16, x(d))), H + 16, L.mon(d.slice(0, 7) + "-01")); }
      const cursor = s("line", { class: "lucy-chart-cursor", y1: TOP, y2: H, visibility: "hidden" }, svg);
      let cur = null;
      const show = (e) => { const mx = e.clientX - svg.getBoundingClientRect().left; cur = pts.reduce((b, q) => (Math.abs(x(q.date) - mx) < Math.abs(x(b.date) - mx) ? q : b));
        cursor.setAttribute("x1", x(cur.date)); cursor.setAttribute("x2", x(cur.date)); cursor.setAttribute("visibility", "visible");
        tip.show(x(cur.date), y(cur.ef), [[L.wdm(cur.date), onPick ? "press to open" : ""], [cur.title || "Run", ""], ["Grade-adjusted pace", `${pace(+cur.gap_s)} /km`], ["Heart rate", `${cur.hr} bpm`], ["Each heartbeat", `${cur.ef.toFixed(2)} m`]]); };
      svg.addEventListener("pointermove", show);
      svg.addEventListener("pointerleave", () => { cursor.setAttribute("visibility", "hidden"); tip.hide(); cur = null; });
      if (onPick) { svg.style.cursor = "pointer"; svg.addEventListener("click", (e) => { show(e); if (cur) onPick(cur.id); }); }
    });
  }

  // ---------- the running weeks: hours (or kilometres) a week, the longest run as a dot ----------
  function volume(box, weeks, useKm) {
    mount(box, (W) => {
      const H = 180, AX = 20, TOP = 14, LEFT = 36, svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "Running week by week" }, box), tip = tooltip(box);
      const val = (w) => (useKm ? w.km : w.hours), top = Math.max(useKm ? 20 : 2, ...weeks.map((w) => val(w) || 0)) * 1.12, y = (v) => TOP + (1 - v / top) * (H - TOP), step = (W - LEFT) / weeks.length, bw = Math.max(3, step - 4);
      const gs = useKm ? [10, 20, 40, 60, 80, 100, 120] : [1, 2, 4, 6, 8, 10, 12]; for (const v of gs.filter((v) => v < top)) { s("line", { x1: LEFT, x2: W, y1: Math.round(y(v)) + 0.5, y2: Math.round(y(v)) + 0.5, stroke: "var(--border-light)" }, svg); const t = s("text", { class: "lucy-chart-label", x: LEFT - 6, y: y(v) + 4, "text-anchor": "end" }, svg); t.textContent = `${v}`; }
      { const t = s("text", { class: "lucy-chart-label", x: LEFT - 6, y: H - 2, "text-anchor": "end" }, svg); t.textContent = useKm ? "km" : "h"; }
      weeks.forEach((w, i) => { const x = LEFT + i * step + (step - bw) / 2, v = val(w) || 0;
        const g = v > 0 ? Extra.sysBar(svg, x, y(v), bw, H - y(v), w.cur ? "var(--pulse)" : "var(--c-sky)") : null;
        if (w.longest > 0 && !useKm) s("circle", { cx: x + bw / 2, cy: y(w.longest), r: 3, fill: "var(--c-cypress)", stroke: "var(--bg-primary, #fff)", "stroke-width": 1 }, svg);
        const hit = s("rect", { x: LEFT + i * step, y: TOP, width: step, height: H - TOP, fill: "transparent" }, svg);
        hit.addEventListener("pointerenter", () => tip.show(x + bw / 2, y(v || 0), [[`Week of ${L.md(w.wk)}`, w.cur ? "so far" : ""], ["Runs", `${w.runs || 0}`], ["Time", `${L.hm(w.hours || 0)} h`], ["Distance", w.kmN ? `${L.num(Math.round(w.km))} km` : "–"], ["Longest", w.longest ? `${L.hm(w.longest)} h` : "–"], ["Heart rate", w.hrT ? `${Math.round(w.hrS / w.hrT)} bpm` : "–"]]));
        hit.addEventListener("pointerleave", () => tip.hide());
        void g; });
      s("line", { class: "lucy-chart-axis", x1: LEFT, x2: W, y1: H + 0.5, y2: H + 0.5 }, svg);
      weeks.forEach((w, i) => { if ((weeks.length - 1 - i) % 4 === 0) { const t = s("text", { class: "lucy-chart-label", x: Math.max(LEFT + 12, Math.min(W - 14, LEFT + i * step + step / 2)), y: H + 16, "text-anchor": "middle" }, svg); t.textContent = L.md(w.wk); } });
    });
  }

  // ---------- Form, for a runner ----------
  function form(el, c) {
    const { section, stats, chartCard, tableIn, row, empty, later, pair } = c;
    const bests = L.rows("run_bests").filter((b) => b.best_s != null), csRows = L.rows("run_cs"), cs = csRows[0], list = L.rows("run_list");
    const b5 = bests.find((b) => +b.distance_m === 5000), wk = weekHours(), last4 = [...wk].filter(([w]) => w >= L.add(L.monday(L.TODAY), -21)), km4 = L.sum(last4, ([, q]) => q.km), h4 = L.sum(last4, ([, q]) => q.hours);
    const long90 = list.filter((r) => r.date >= L.add(L.TODAY, -90)).reduce((m, r) => Math.max(m, +r.hours || 0), 0);
    // as a cyclist's Form opens: fitness and form (one load over your runs and rides), then the speed itself
    const f = L.loadMeta().has_run ? L.formNow() : null;
    el.append(stats([...(f ? [[f.ctl, "CTL", "Fitness, 4 Weeks", { moved: f.ctl_28d }], [L.signed(f.tsb), "TSB", "Form, 7 Days", { moved: f.tsb_7d }]] : [[km4 ? L.num(Math.round(km4)) : L.hm(h4), km4 ? "km" : "h", "Last 4 Weeks"], [long90 ? L.hm(long90) : "–", long90 ? "h" : null, "Longest Run, 90 Days"]]),
      [cs ? pace(1000 / cs.cs_mps) : "–", cs ? "/km" : null, "Critical Speed"], [b5 && b5.recent_s ? clock(b5.recent_s) : "–", null, "Best 5 km, 90 Days"]]));
    if (!list.length) { el.append(section("Your Running", null, empty("No Runs Yet", "Your running shows once runs arrive."))); return; }
    const openR = (id) => (id ? () => V.go("ride", { from: "form", state: { ride: id } }) : null);

    // the running profile: distances grouped the way a runner trains them, the last 90 days against 12 months
    const bmap = new Map(bests.map((b) => [+b.distance_m, b]));
    const DOM = [["Speed", "var(--c-lime)", [400, 800]], ["Mile", "var(--c-warm)", [1000, 1500, 1609]], ["5 km", "var(--c-rush)", [3000, 5000]], ["10 km", "var(--c-sky)", [10000]], ["Half", "var(--c-sage)", [21097, 21098, 21100, 21000]], ["Marathon", "var(--c-lavander)", [42195, 42200, 42000]]];
    const dom = DOM.map(([name, color, ds]) => { const rs = ds.map((d) => bmap.get(d)).filter((b) => b && (b.year_s ?? b.best_s)).map((b) => ({ ...b, year_s: b.year_s ?? b.best_s }));
      const avg = (f) => { const v = rs.map(f).filter((x) => x != null); return v.length ? Math.round(L.mean(v)) : null; };
      return { name, color, rs, now: avg((b) => share(b.year_s, b.recent_s)), prev: avg((b) => share(b.year_s, b.prev_s)) }; }).filter((d) => d.rs.length);
    if (dom.length >= 3) {
      const radarBox = h("div");
      later(() => lucyDraw.radar(radarBox, { axes: dom.map((d) => ({ label: d.name, color: d.color, value: d.now ?? 0, goal: d.prev ?? undefined, tip: d.rs.map((b) => `${dname(+b.distance_m)} ${clock(b.recent_s)}`).join(" · "), note: `90 days before · ${d.prev == null ? "–" : d.prev + " %"}`, subs: d.rs.map((b) => ({ label: `${dname(+b.distance_m)}, ${clock(b.recent_s)} against ${clock(b.year_s)}`, pct: share(b.year_s, b.recent_s) ?? 0 })) })) }));
      const scores = h("div", { class: "lucy-score-cards" }, dom.map((d) => lucyPart.score({ label: d.name, value: d.now ?? "–", unit: "%", color: d.color, moved: d.now != null && d.prev != null ? d.now - d.prev : null, better: "up" })));
      el.append(section("Your Running Profile", "Last 90 Days against Your Best of 12 Months", h("div", { class: "signature" }, h("div", { class: "radar-free" }, radarBox), scores)));
    }
    // the pace curve and every distance
    el.append(section("Pace Curve", b5 && b5.recent_s ? `5 km: ${pace(paceOf(b5.recent_s, 5000))} /km` : null, bests.length < 2 ? empty("No Best Times Yet", "Your best times show once runs with distance arrive.") : chartCard((box) => paceCurve(box, bests, (id) => V.go("ride", { from: "form", state: { ride: id } })),
      [["var(--pulse)", "Last 90 Days"], ["var(--c-warm)", "Best of 12 Months"], ["var(--fg-tertiary)", "Best Ever, Dashed"], ["var(--c-cypress)", "Last Run, Dotted"]])));
    if (bests.length) {
      const lastR = bests.find((b) => b.last_date);
      el.append(section("Every Distance", lastR ? `Last Run ${L.md(lastR.last_date)}` : "Times", tableIn({ rows: bests, columns: [
        { key: "d", head: "Distance", kind: "name", value: (r) => dname(+r.distance_m) },
        { key: "n", head: "90 Days", kind: "number", value: (r) => r.recent_s, text: (r) => clock(r.recent_s) },
        { key: "p", head: "Pace", unit: "/km", kind: "number", value: (r) => paceOf(r.recent_s, +r.distance_m), text: (r) => pace(paceOf(r.recent_s, +r.distance_m)) },
        { key: "t", head: "Set", kind: "day", value: (r) => r.recent_date, open: (r) => openR(r.recent_id) },
        { key: "l", head: "Last Run", kind: "number", value: (r) => r.last_s, text: (r) => clock(r.last_s) },
        { key: "y", head: "12-Mo Best", kind: "number", value: (r) => r.year_s, text: (r) => clock(r.year_s) },
        { key: "e", head: "Ever", kind: "number", value: (r) => r.best_s, text: (r) => clock(r.best_s) },
      ] })));
    }
    // critical speed, the runner's critical power
    if (cs) {
      const monthly = []; for (const r of csRows.slice().reverse()) { const m = r.date.slice(0, 7); if (monthly.length && monthly[monthly.length - 1].m === m) monthly[monthly.length - 1] = { m, ...r }; else monthly.push({ m, ...r }); }
      const yr = monthly.find((q) => q.m === L.add(L.TODAY, -365).slice(0, 7));
      const listEl = h("div", { class: "lucy-list" },
        row({ title: "Critical Speed", sub: `${L.num(Math.round(cs.cs_mps * 36) / 10)} km/h`, value: `${pace(1000 / cs.cs_mps)} /km` }),
        row({ title: "D′", sub: "the distance you can run above it, then it is spent", value: cs.dprime_m != null ? `${L.num(cs.dprime_m)} m` : "–" }),
        row({ title: "The Fit", sub: cs.r2 != null ? `R² ${(+cs.r2).toFixed(2)}${(ZV.obj(cs.efforts) || []).length ? ` · ${(ZV.obj(cs.efforts) || []).length} efforts` : ""}` : "how well your bests sit on the model", value: cs.r2 == null ? "–" : +cs.r2 >= 0.95 ? "Good" : "Weak" }),
        row({ title: "Newest", sub: cs.stale != null ? `${cs.stale} days since its newest effort` : null, value: L.md(cs.date) }),
        yr ? row({ title: "A Year Before", sub: `${pace(1000 / yr.cs_mps)} /km`, value: `${L.signed(Math.round(1000 / yr.cs_mps - 1000 / cs.cs_mps))} s/km` }) : null);
      // the model against your bests beside how sure it is, as the Critical Power model stands on a cyclist's Form
      const model = (ZV.obj(cs.efforts) || []).length >= 2 || bests.length >= 3 ? section("Critical Speed Model", "Last 90 Days", chartCard((box) => csChart(box, cs, bests), [["var(--pulse)", "Effort in the Fit"], ["var(--fg-tertiary)", "Best, Outside It"], ["var(--c-warm)", "Model"], ["var(--c-cypress)", "Faster than the Model"], ["var(--c-rush)", "Slower"]])) : null;
      el.append(model ? pair(model, section("Critical Speed", "Now", listEl), true) : section("Critical Speed", "Now", listEl));
      if (monthly.length > 1) el.append(section("Critical Speed over Time", `${monthly.length} Months`, chartCard((box) => lucyDraw.lanes(box, {
        slots: monthly.map((_, i) => ({ t: i / (monthly.length - 1) })),
        lanes: [{ name: "Critical Speed", unit: "/km", values: monthly.map((q) => q.cs_mps * 3.6), fmt: (v) => pace(3600 / v) }, { name: "D′", unit: "m", values: monthly.map((q) => q.dprime_m), fmt: L.num }],
        ticks: monthly.map((q, i) => ({ t: i / (monthly.length - 1), label: L.mon(q.m + "-01") })),
        tip: (i) => { const q = monthly[i]; return [[L.wdm(q.date), ""], ["Critical speed", `${pace(1000 / q.cs_mps)} /km`], ["D′", q.dprime_m != null ? `${L.num(q.dprime_m)} m` : "–"], ["The fit", q.r2 != null ? `R² ${(+q.r2).toFixed(2)}${+q.r2 >= 0.95 ? "" : ", weak"}` : "–"]]; },
      }), [["var(--pulse)", "Critical Speed, Faster Up"], ["var(--c-warm)", "D′"]])));
    }
    // aerobic efficiency: how far each heartbeat carries you, the runner's watts per beat
    const effRuns = list.filter((r) => effOf(r) != null), effNow = effRuns.filter((r) => r.date > L.add(L.TODAY, -28)).map(effOf).sort((a, b) => a - b), effThen = effRuns.filter((r) => r.date > L.add(L.TODAY, -118) && r.date <= L.add(L.TODAY, -90)).map(effOf).sort((a, b) => a - b);
    const midOf = (a) => (a.length ? a[Math.floor(a.length / 2)] : null), en = midOf(effNow), et = midOf(effThen);
    if (effRuns.length >= 3) el.append(section("Aerobic Efficiency", [en != null ? `${en.toFixed(2)} m a Beat, 4 Weeks` : null, en != null && et != null ? `${L.signed(Math.round(((en - et) / et) * 100))} % on 3 Months Before` : null].filter(Boolean),
      chartCard((box) => efficiency(box, list, (rid) => V.go("ride", { from: "form", state: { ride: rid } })), [["var(--c-lime)", "A Run"], ["var(--pulse)", "The Six-Week Middle"]])));
    // fitness and fatigue: one load over your runs and rides, as on a cyclist's Form
    if (c.fitness && L.loadMeta().has_run) el.append(c.fitness());
    // the running weeks
    const weeks = []; for (let w = L.add(L.monday(L.TODAY), -25 * 7); w <= L.monday(L.TODAY); w = L.add(w, 7)) weeks.push({ wk: w, cur: w === L.monday(L.TODAY), ...(wk.get(w) || {}) });
    const useKm = weeks.filter((w) => w.kmN).length >= weeks.filter((w) => w.runs).length * 0.6 && weeks.some((w) => w.kmN);
    const typ = weeks.filter((w) => !w.cur && w.runs).map((w) => w.hours).sort((a, b) => a - b), med = typ.length ? typ[Math.floor(typ.length / 2)] : null;
    const typK = weeks.filter((w) => !w.cur && w.kmN).map((w) => w.km).sort((a, b) => a - b), medK = typK.length ? typK[Math.floor(typK.length / 2)] : null;
    el.append(section("Running Weeks", [useKm && medK != null ? `Typical ${L.num(Math.round(medK))} km` : med != null ? `Typical ${L.hm(med)} h` : null, "26 Weeks"].filter(Boolean), chartCard((box) => volume(box, weeks, useKm), [["var(--c-sky)", useKm ? "Kilometres" : "Hours"], ["var(--pulse)", "This Week"], ...(useKm ? [] : [["var(--c-cypress)", "Longest Run"]])])));
    // twelve months
    const months = L.rows("run_months"), curM = L.TODAY.slice(0, 7) + "-01";
    if (months.some((m) => +m.runs > 0)) {
      const mn = (s0) => new Intl.DateTimeFormat(L.LANG, { month: "long", year: "numeric", timeZone: "UTC" }).format(L.day(s0)), sp = (sec, m) => (sec == null ? null : m / sec * 3.6);
      const lanes = [{ name: "Hours", unit: "h", values: months.map((m) => +m.hours || null), fmt: L.num }, ...(months.some((m) => m.km != null) ? [{ name: "Kilometres", unit: "km", values: months.map((m) => m.km), fmt: L.num }] : []), { name: "Longest Run", unit: "h", values: months.map((m) => m.longest_h), fmt: (v) => L.hm(v) }, ...(months.some((m) => m.s5k != null) ? [{ name: "Best 5 km", unit: "", values: months.map((m) => sp(m.s5k, 5000)), fmt: (v) => clock(5000 / (v / 3.6)) }] : [])];
      el.append(section("Twelve Months", null, chartCard((box) => lucyDraw.lanes(box, {
        slots: months.map((_, i) => ({ t: i / (months.length - 1) })), lanes,
        ticks: months.map((m, i) => ({ t: i / (months.length - 1), label: m.month === curM ? L.md(L.TODAY) : L.mon(m.month) })),
        tip: (i) => { const m = months[i]; return [[mn(m.month), m.month === curM ? "So far" : ""], ["Runs", `${m.runs}`], ["Hours", `${L.num(m.hours)} h`], ["Kilometres", m.km != null ? `${L.num(m.km)} km` : "–"], ["Longest", m.longest_h != null ? `${L.hm(m.longest_h)} h` : "–"], ["Best 5 km", clock(m.s5k)], ["Best 10 km", clock(m.s10k)]]; },
      }), [["var(--pulse)", "Hours"], ["var(--c-warm)", "Kilometres"], ["var(--c-cypress)", "Longest Run"], ["var(--c-lime)", "Best 5 km, Faster Up"]])));
    }
  }

  // ---------- Goal, for a runner: the weeks in hours, and the shape from running spokes ----------
  const PH_WHAT = { base: "easy running, the long run growing week by week", build: "tempo runs and intervals, long runs with race pace in them", peak: "race rehearsals at race pace, on ground like the course", taper: "less running, short sharp efforts, fresh legs" };
  function roadWeeks(wkList, phaseOf) {
    const wk = weekHours(), planR = L.rows("plan");
    return wkList.map((w) => { const e = L.add(w, 6), ph = phaseOf(w), q = wk.get(w);
      const pl = L.sum(planR.filter((r) => r.date >= w && r.date <= e && r.date > L.TODAY && L.fam(r.sport) === "run"), (r) => L.pdur(r.name) || 0), it = planR.find((r) => r.date >= w && r.date <= e && r.week_intent);
      return { wk: w, done: w <= L.TODAY ? (q ? q.hours : 0) : null, planned: pl || null, ctl: null, color: ph ? ph.color : null, phase: ph ? ph.name + (ph.planned || ph.past ? "" : ", outline") : "", intent: it ? it.week_intent : null, unit: "h" }; });
  }
  function shape(c) {
    const { section, tableIn, row, later } = c;
    const wk = weekHours(), weeks = []; for (let w = L.add(L.monday(L.TODAY), -52 * 7); w < L.monday(L.TODAY); w = L.add(w, 7)) weeks.push(wk.get(w) || { hours: 0, longest: 0, runs: 0 });
    const mean = (a, f) => (a.length ? L.mean(a.map(f)) : null), last6 = weeks.slice(-6), prev6 = weeks.slice(-12, -6);
    let bestVol = 0, bestLong = 0; for (let i = 6; i <= weeks.length; i++) bestVol = Math.max(bestVol, mean(weeks.slice(i - 6, i), (q) => q.hours)); for (const q of weeks) bestLong = Math.max(bestLong, q.longest || 0);
    const bm = new Map(L.rows("run_bests").map((b) => [+b.distance_m, b])), sp = (b, k, m) => (b && b[k] ? m / b[k] : null); // metres a second: faster is more
    const AX = [["volume", "Hours a Week", "Hours of running a week, 6-week average", "var(--c-lavander)", { now_v: mean(last6, (q) => q.hours), prev_v: mean(prev6, (q) => q.hours), best: bestVol }, (v) => `${L.hm(v)} h`],
      ["long", "Long Run", "Your longest run", "var(--c-sage)", { now_v: Math.max(0, ...last6.map((q) => q.longest || 0)) || null, prev_v: Math.max(0, ...prev6.map((q) => q.longest || 0)) || null, best: bestLong }, (v) => `${L.hm(v)} h`]];
    for (const [m, k, short, col] of [[1000, "k1", "1 km", "var(--c-lime)"], [5000, "k5", "5 km", "var(--c-rush)"], [10000, "k10", "10 km", "var(--c-sky)"], [21097, "half", "Half", "var(--c-warm)"]]) { const b = bm.get(m) || (m === 21097 ? [...bm.values()].find((x) => +x.distance_m >= 21000 && +x.distance_m < 22000) : null); if (b && (b.year_s || b.best_s)) AX.push([k, short, `Best ${short}, 90 days`, col, { now_v: sp(b, "recent_s", m), prev_v: sp(b, "prev_s", m), best: sp(b, "year_s", m) || sp(b, "best_s", m) }, (v) => clock(m / v)]); }
    const ax = AX.filter((a) => a[4].best > 0);
    if (ax.length < 3) return [];
    const sh = (v, b) => (v == null ? 0 : Math.round(Math.min(100, (100 * v) / b)));
    const radarBox = h("div");
    later(() => lucyDraw.radar(radarBox, { axes: ax.map(([, short, , color, r, f]) => ({ label: short, color, value: sh(r.now_v, r.best), goal: r.prev_v == null ? undefined : sh(r.prev_v, r.best), tip: `${r.now_v == null ? "–" : f(r.now_v)} of ${f(r.best)}`, note: `Before · ${r.prev_v == null ? "–" : f(r.prev_v)}` })) }));
    const scores = h("div", { class: "lucy-score-cards" }, ax.map(([, short, , color, r]) => lucyPart.score({ label: short, value: sh(r.now_v, r.best), unit: "%", color, moved: r.prev_v == null || r.now_v == null ? null : sh(r.now_v, r.best) - sh(r.prev_v, r.best), better: "up" })));
    const table = tableIn({ rows: ax.map(([k, short, long, , r, f]) => ({ k, short, long, f, ...r })), columns: [
      { key: "m", head: "Measure", kind: "name", value: (r) => r.long },
      { key: "now", head: "Now", kind: "number", value: (r) => r.now_v, text: (r) => (r.now_v == null ? "–" : r.f(r.now_v)) },
      { key: "prev", head: "Before", kind: "number", value: (r) => r.prev_v, text: (r) => (r.prev_v == null ? "–" : r.f(r.prev_v)) },
      { key: "best", head: "12-Mo Best", kind: "number", value: (r) => r.best, text: (r) => r.f(r.best) },
    ] });
    const WORK = { volume: "easy running: a little more each week, the same days", long: "the long run: ten minutes more every second week", k1: "strides and short hill sprints, fully recovered", k5: "3 to 5 minute intervals, once a week", k10: "tempo runs and cruise intervals near threshold", half: "long runs with stretches at race pace" };
    const focus = ax.map(([k, short, , , r, f]) => { const now = sh(r.now_v, r.best), prev = r.prev_v == null ? null : sh(r.prev_v, r.best); return { k, short, f, r, now, moved: prev == null ? null : now - prev }; }).sort((a, b) => a.now + Math.min(0, a.moved || 0) - (b.now + Math.min(0, b.moved || 0)));
    const work = h("div", { class: "lucy-list" }, focus.slice(0, 3).map((q, i) => row({ title: `${i + 1}. ${q.short}`, sub: `${q.now} % of your best${q.moved ? ` · ${q.moved > 0 ? "up" : "down"} ${Math.abs(q.moved)} %` : ""} · ${WORK[q.k] || ""}`, value: q.r.now_v == null ? "–" : q.f(q.r.now_v) })));
    return [section("Your Shape", "Against Your Best, 12 Months", h("div", { class: "signature" }, h("div", { class: "radar-free" }, radarBox), scores)), section("Against Your Best", "Hours: 6 Weeks · Times: 90 Days", table), section("What to Work On", "Furthest From Your Best", work)];
  }

  // ---------- a run on Activities: its kilometres, pace against heart rate, and the run beside your recent runs ----------
  function rideSections(c, id, r) {
    const { section, chartCard, tableIn, row, pair } = c, prof = L.rideRows("ride_profile", id).filter((q) => q.t_min != null), out = [];
    const withKm = prof.filter((q) => q.km != null && +q.km > 0);
    if (withKm.length > 4) {
      // the time at each whole kilometre, from the profile's points
      const at = (k) => { for (let i = 1; i < withKm.length; i++) { const a = withKm[i - 1], b = withKm[i]; if (+b.km >= k) { const f = (k - a.km) / ((b.km - a.km) || 1); return +a.t_min + f * (b.t_min - a.t_min); } } return null; };
      const total = +withKm[withKm.length - 1].km, splits = [];
      for (let k = 1; k <= Math.floor(total); k++) { const t0 = k === 1 ? +withKm[0].t_min : at(k - 1), t1 = at(k); if (t0 == null || t1 == null) break; const seg = prof.filter((q) => +q.t_min >= t0 && +q.t_min <= t1), hr = seg.filter((q) => q.hr_bpm != null), al = seg.filter((q) => q.alt_m != null);
        splits.push({ k, sec: (t1 - t0) * 60, hr: hr.length ? Math.round(L.mean(hr.map((q) => +q.hr_bpm))) : null, up: al.length > 1 ? Math.round(+al[al.length - 1].alt_m - +al[0].alt_m) : null }); }
      if (splits.length) {
        const fastest = Math.min(...splits.map((q) => q.sec));
        out.push(section("Kilometre by Kilometre", `${splits.length} Km`, tableIn({ rows: splits, columns: [
          { key: "k", head: "Km", kind: "number", value: (q) => q.k },
          { key: "p", head: "Pace", unit: "/km", kind: "number", value: (q) => q.sec, text: (q) => pace(q.sec) },
          { key: "h", head: "Heart Rate", unit: "bpm", kind: "number", value: (q) => q.hr },
          { key: "u", head: "Climb", unit: "m", kind: "number", value: (q) => q.up, text: (q) => (q.up == null ? "–" : L.signed(q.up)) },
        ] })));
      }
      // pace against heart rate, first half against second: the runner's decoupling
      const half = +withKm[withKm.length - 1].t_min / 2, h1 = withKm.filter((q) => +q.t_min <= half), h2 = withKm.filter((q) => +q.t_min > half);
      const eff = (seg) => { const a = seg[0], b = seg[seg.length - 1], km = +b.km - +a.km, min = +b.t_min - +a.t_min, hr = seg.filter((q) => q.hr_bpm != null); return km > 0.2 && hr.length ? { pace: (min * 60) / km, hr: L.mean(hr.map((q) => +q.hr_bpm)), mpb: (km * 1000) / (min * L.mean(hr.map((q) => +q.hr_bpm))) } : null; };
      const e1 = eff(h1), e2 = eff(h2);
      if (e1 && e2) { const drift = Math.round(((e1.mpb - e2.mpb) / e1.mpb) * 1000) / 10;
        out.push(section("Pace and Heart Rate", `${drift > 0 ? "+" : ""}${drift} % Drift`, h("div", { class: "lucy-list" },
          row({ title: "First Half", sub: `${Math.round(e1.hr)} bpm`, value: `${pace(e1.pace)} /km` }),
          row({ title: "Second Half", sub: `${Math.round(e2.hr)} bpm`, value: `${pace(e2.pace)} /km` }),
          row({ title: "Metres per Heartbeat", sub: "how far each beat carried you, first half to second", value: `${e1.mpb.toFixed(2)} → ${e2.mpb.toFixed(2)}` }),
          row({ title: "What It Means", sub: Math.abs(drift) < 5 ? "under 5 %: heart and pace stayed together, an aerobic run" : "5 % or more: the heart worked harder for the same pace as the run went on", value: Math.abs(drift) < 5 ? "Steady" : "Drifted" }))));
      }
    }
    // the run beside your recent runs: pace across, heart rate up
    const peers = L.rows("run_list").filter((q) => q.pace_s != null && q.hr != null && q.date >= L.add(L.TODAY, -182));
    if (peers.length >= 3) {
      const me = peers.find((q) => q.id === id), sp = (q) => 3600 / q.pace_s;
      const pts = peers.map((q) => ({ x: Math.round(sp(q) * 10) / 10, y: q.hr, label: `${L.md(q.date)} · ${pace(q.pace_s)} /km`, color: q.id === id ? "var(--pulse)" : "var(--fg-tertiary)" })), xs = pts.map((p) => p.x);
      out.push(section("Against Your Recent Runs", me ? `${pace(me.pace_s)} /km at ${me.hr} bpm` : "6 Months", chartCard((box) => lucyDraw.scatter(box, { points: pts, xName: "Speed", xUnit: " km/h", unit: " bpm", xLabels: [Math.min(...xs), (Math.min(...xs) + Math.max(...xs)) / 2, Math.max(...xs)].map((v) => `${pace(3600 / v)} /km`) }), [["var(--pulse)", "This Run"], ["var(--fg-tertiary)", "Your Runs, 6 Months"]])));
    }
    return out;
  }

  return { mode, both, inHead, form, roadWeeks, shape, rideSections, PH_WHAT, clock, pace };
})();
