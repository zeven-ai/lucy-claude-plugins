// The charts of the earlier page that the redesign had let go, drawn again in Lucy's look: the effort shape as
// bars coloured by zone with heart rate over them, heart rate against power as a dot per stretch from start
// to end (drift shows as the dots climbing), energy per day with its estimate range, a session as its blocks
// of effort, and the week on a 24-hour clock. Built from the library's tokens and chart classes, with the
// tooltip and the mount of own-parts.js.
const Extra = (() => {
  const { h, s } = View, L = Logic, { mount, tooltip } = Own;
  const label = (svg, x, y, text, anchor = "middle", cls = "lucy-chart-label") => { const t = s("text", { class: cls, x, y, "text-anchor": anchor }, svg); t.textContent = text; return t; };
  const crisp = (v) => Math.round(v) + 0.5;
  // one bar in the library's look: a fade from the top, a line over the top and sides, open at the foot; an open
  // bar (planned, nothing logged) is a light ground with a lighter line. Returns the group, for its tooltip
  const sysBar = (svg, x, y, w, h, color, open = false) => {
    if (!(h > 0) || !(w > 0)) return null;
    const fades = svg.__fades || (svg.__fades = {}), defs = svg.querySelector(":scope > defs") || svg.insertBefore(s("defs", {}), svg.firstChild), r = Math.min(3, w / 2, h);
    let id = fades[color]; if (!open && !id) { id = fades[color] = "fd" + Math.random().toString(36).slice(2, 9); const g0 = s("linearGradient", { id, class: "lucy-chart-fade is-bar", x1: 0, x2: 0, y1: 0, y2: 1, style: `--series: ${color}` }, defs); s("stop", { offset: "0" }, g0); s("stop", { offset: "1" }, g0); }
    const g = s("g", { style: `--series: ${color}` }, svg), top = `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}`;
    s("path", { d: top + "Z", fill: open ? color : `url(#${id})`, "fill-opacity": open ? "var(--chart-bar-open-ground)" : null, style: open ? "fill-opacity: var(--chart-bar-open-ground)" : null }, g);
    s("path", { class: "lucy-chart-bar-line", d: top, style: open ? "stroke-opacity: var(--chart-bar-open-line)" : null }, g);
    return g;
  };
  const band = (w, ftp) => { const p = w / ftp; return p < 0.75 ? "easy" : p < 1.05 ? "mod" : "hard"; };

  // ---------- the effort along the ride: power by zone as bars, heart rate as a line over them ----------
  function effortShape(box, prof, ftp) {
    mount(box, (W) => {
      const rows = prof.filter((q) => q.t_min != null), H = 170, AX = 20, TOP = 16;
      const svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "Power by zone along the ride, heart rate over it" }, box), tip = tooltip(box);
      if (!rows.length) { label(svg, 0, H / 2, "No recording on this ride", "start"); return; }
      const T = Math.max(...rows.map((q) => +q.t_min)) || 1, x = (t) => (t / T) * W, pm = Math.max(1, ...rows.map((q) => +q.power_w || 0)) * 1.04, y = (v) => TOP + (1 - v / pm) * (H - TOP);
      const bw = Math.max(1, W / rows.length - 0.6);
      for (const q of rows) if (q.power_w != null && +q.power_w > 0) s("rect", { x: x(+q.t_min), y: y(+q.power_w), width: bw, height: Math.max(1, H - y(+q.power_w)), rx: Math.min(1.5, bw / 2), fill: ftp ? View.BAND[band(+q.power_w, ftp)] : "var(--pulse)", "fill-opacity": 0.85 }, svg);
      const hr = rows.map((q, i) => { const w = rows.slice(Math.max(0, i - 3), i + 4).filter((z) => z.hr_bpm != null); return w.length ? L.mean(w.map((z) => +z.hr_bpm)) : null; });
      const hv = hr.filter((v) => v != null);
      if (hv.length > 1) {
        const lo = Math.min(...hv) - 4, hi = Math.max(...hv) + 4, yh = (v) => TOP + 6 + (1 - (v - lo) / (hi - lo)) * (H - TOP - 20);
        const runs = [[]]; rows.forEach((q, i) => { if (hr[i] == null) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push([x(+q.t_min) + bw / 2, yh(hr[i])]); });
        for (const r of runs) if (r.length > 1) s("path", { class: "lucy-chart-line", d: roundedLinePath(r), style: "--series: var(--c-lavander)" }, svg);
        label(svg, W, 11, `${Math.round(Math.max(...hv))} bpm`, "end");
      }
      if (ftp) { s("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crisp(y(ftp)), y2: crisp(y(ftp)) }, svg); label(svg, W - 4, y(ftp) + 13, `FTP ${ftp} W`, "end"); }
      label(svg, 0, 11, `${Math.round(pm / 1.04)} W`, "start");
      s("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crisp(H), y2: crisp(H) }, svg);
      const every = T > 150 ? 60 : 30;
      for (let m = 0; m < T - every / 3; m += every) label(svg, Math.max(14, x(m)), H + 15, L.hm(m / 60));
      label(svg, W, H + 15, L.hm(T / 60), "end");
      const cursor = s("line", { class: "lucy-chart-cursor", y1: TOP, y2: H, visibility: "hidden" }, svg);
      const show = (e) => {
        const rc = svg.getBoundingClientRect(), mx = e.clientX - rc.left, q = rows.reduce((b, z) => (Math.abs(x(+z.t_min) - mx) < Math.abs(x(+b.t_min) - mx) ? z : b));
        cursor.setAttribute("x1", x(+q.t_min)); cursor.setAttribute("x2", x(+q.t_min)); cursor.setAttribute("visibility", "visible");
        tip.show(x(+q.t_min), y(+q.power_w || 0), [[`${L.hm(q.t_min / 60)} h in`, ""], ["Power", q.power_w != null ? `${q.power_w} W${ftp ? ` · ${Math.round((100 * q.power_w) / ftp)} % FTP` : ""}` : "–"], ["Heart rate", q.hr_bpm != null ? `${q.hr_bpm} bpm` : "–"], ["Speed", q.speed_kmh != null ? `${L.num(q.speed_kmh)} km/h` : "–"], ["Altitude", q.alt_m != null ? `${Math.round(q.alt_m)} m` : "–"]]);
      };
      svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
      svg.addEventListener("pointerleave", () => { cursor.setAttribute("visibility", "hidden"); tip.hide(); });
    });
  }

  // ---------- heart rate against power: a dot per stretch, its colour from the start of the ride to its end ----------
  const along = (f) => (f < 0.5 ? `color-mix(in srgb, var(--c-lavander) ${Math.round(f * 200)}%, var(--c-sky))` : `color-mix(in srgb, var(--c-rush) ${Math.round((f - 0.5) * 200)}%, var(--c-lavander))`);
  function hrPower(box, pts) {
    mount(box, (W) => {
      const H = 200, AX = 20, LEFT = 32, svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "Heart rate against power, a dot per stretch from start to end" }, box), tip = tooltip(box);
      if (pts.length < 10) { label(svg, 0, H / 2, "This ride needs power and heart rate together", "start"); return; }
      const px = pts.map((q) => +q.power_w), py = pts.map((q) => +q.hr_bpm), x0 = Math.min(...px), x1 = Math.max(...px), y0 = Math.min(...py) - 3, y1 = Math.max(...py) + 3;
      const x = (v) => LEFT + ((v - x0) / (x1 - x0 || 1)) * (W - LEFT - 6), y = (v) => 8 + (1 - (v - y0) / (y1 - y0 || 1)) * (H - 16), n = pts.length - 1;
      for (const v of [y0 + 3, (y0 + y1) / 2, y1 - 3]) { s("line", { x1: LEFT, x2: W, y1: crisp(y(v)), y2: crisp(y(v)), stroke: "var(--border-light)" }, svg); label(svg, LEFT - 6, y(v) + 4, String(Math.round(v)), "end"); }
      pts.forEach((q, i) => s("rect", { x: x(+q.power_w) - 2.5, y: y(+q.hr_bpm) - 2.5, width: 5, height: 5, rx: 1.25, fill: along(i / n), "fill-opacity": 0.8 }, svg));
      s("line", { class: "lucy-chart-axis", x1: LEFT, x2: W, y1: crisp(H), y2: crisp(H) }, svg);
      for (let k = 0; k < 4; k++) { const v = x0 + ((x1 - x0) * k) / 3; label(svg, x(v), H + 15, `${Math.round(v)} W`, k === 0 ? "start" : k === 3 ? "end" : "middle"); }
      const show = (e) => {
        const rc = svg.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top, q = pts.reduce((b, z) => ((x(+z.power_w) - mx) ** 2 + (y(+z.hr_bpm) - my) ** 2 < (x(+b.power_w) - mx) ** 2 + (y(+b.hr_bpm) - my) ** 2 ? z : b));
        tip.show(x(+q.power_w), y(+q.hr_bpm), [[`${L.hm(q.t_min / 60)} h in`, ""], ["Power", `${q.power_w} W`], ["Heart rate", `${q.hr_bpm} bpm`]]);
      };
      svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
      svg.addEventListener("pointerleave", () => tip.hide());
    });
  }
  const ALONG = [[along(0), "Start"], [along(0.5), "Middle"], [along(1), "End"]];

  // ---------- energy per day: the macros stacked, the estimate's range as a whisker, partly logged days faded ----------
  function energy(box, days, isComplete, onPick) {
    mount(box, (W) => {
      const H = 180, AX = 20, TOP = 16, svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "Energy per day with its estimate range" }, box), tip = tooltip(box);
      const top = Math.max(1, ...days.map((d) => (d.r ? +d.r.kcal_high || +d.r.kcal_mid || 0 : 0))) * 1.04, y = (v) => TOP + (1 - v / top) * (H - TOP), step = W / days.length, bw = Math.max(2, Math.min(18, step - 3));
      const M = View.MACRO;
      days.forEach((d, i) => {
        const r = d.r, cx = i * step + step / 2; if (!r) return;
        const ok = isComplete(r);
        if (ok) { let base = 0; for (const [v, c] of [[r.carb_g * 4, M.carb], [r.protein_g * 4, M.prot], [r.fat_g * 9, M.fat]]) { const v0 = +v || 0; if (v0 > 0) sysBar(svg, cx - bw / 2, y(base + v0), bw, Math.max(1, y(base) - y(base + v0)), c); base += v0; } }
        else sysBar(svg, cx - bw / 2, y(+r.kcal_mid || 0), bw, Math.max(1, H - y(+r.kcal_mid || 0)), "var(--fg-tertiary)", true);
        if (r.kcal_low != null && r.kcal_high != null) { const a = y(+r.kcal_low), b = y(+r.kcal_high), cap = Math.min(4, bw / 2); s("path", { d: `M${cx},${a}V${b}M${cx - cap},${a}H${cx + cap}M${cx - cap},${b}H${cx + cap}`, stroke: "var(--fg-secondary)", "stroke-width": 1, fill: "none" }, svg); }
      });
      label(svg, 0, 11, `${L.num(Math.round(top / 1.04))} kcal`, "start");
      s("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crisp(H), y2: crisp(H) }, svg);
      days.forEach((d, i) => { if ((days.length - 1 - i) % 7 === 0) label(svg, Math.max(14, Math.min(W - 14, i * step + step / 2)), H + 15, L.md(d.date)); });
      const show = (e) => {
        const rc = svg.getBoundingClientRect(), i = Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - rc.left) / step))), d = days[i], r = d.r;
        tip.show(i * step + step / 2, r ? y(+r.kcal_high || +r.kcal_mid || 0) : H, r ? [[L.wdm(d.date), isComplete(r) ? "" : "Partly logged"], ["Energy", `about ${L.num(r.kcal_mid)} kcal`], ["Range", `${L.num(r.kcal_low)}–${L.num(r.kcal_high)} kcal`], ["Carbs", `${r.carb_g} g`], ["Protein", `${r.protein_g} g`], ["Fat", `${r.fat_g} g`], ["Meals", String(r.n_meals)]] : [[L.wdm(d.date), ""], ["Logged", "nothing"]]);
      };
      svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
      svg.addEventListener("pointerleave", () => tip.hide());
      if (onPick) { svg.style.cursor = "pointer"; svg.addEventListener("click", (e) => { const rc = svg.getBoundingClientRect(), i = Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - rc.left) / step))); if (days[i].r) onPick(days[i].date); }); }
    });
  }

  // ---------- a session as its blocks of effort: across is time, up is how hard against FTP ----------
  function blocks(box, steps, { scale, sport, height = 30 } = {}) {
    mount(box, (W) => {
      const bl = L.flatSteps(steps), tot = L.sum(bl, (b) => b.min) || 1, sc = scale || tot, svg = s("svg", { width: W, height, class: "lucy-chart", role: "img", "aria-label": `${Math.round(tot)} min of blocks` }, box), tip = tooltip(box);
      for (const b of bl) {
        const lvl = b.mid != null ? Math.max(0.2, Math.min(1, ((b.hi ?? b.mid) - 35) / 90)) : 0.3, x = (b.t0 / sc) * W, w = Math.max(1, (b.min / sc) * W - 1), hh = lvl * height;
        const r = s("rect", { x, y: height - hh, width: w, height: hh, rx: Math.min(2, w / 2), fill: b.mid != null ? View.zoneColour(L.planZone(b.mid)) : View.SPORT[L.fam(sport)] || "var(--pulse)" }, svg);
        r.addEventListener("pointerenter", () => tip.show(x + w / 2, height - hh, [[`${b.min} min${b.rep ? ` · ${b.rep}` : ""}`, ""], ["Target", b.lo != null ? `${b.lo}–${b.hi} % FTP` : "–"], ...(b.notes ? [["Note", String(b.notes)]] : [])]));
        r.addEventListener("pointerleave", () => tip.hide());
      }
    });
  }

  // ---------- the week on a 24-hour clock: a ring a day, sleep and sessions where they fell ----------
  function weekClock(box, { wk, acts, nights }) {
    mount(box, (BW) => {
      const W = Math.min(BW, 380), R = W / 2 - 22, r0 = R * 0.3, bandW = (R - r0) / 7, A = (m) => (m / 1440) * 2 * Math.PI, cx = BW / 2, cy = W / 2;
      const svg = s("svg", { width: BW, height: W, class: "lucy-chart", role: "img", "aria-label": "The week on a 24-hour clock" }, box), tip = tooltip(box), g = s("g", { transform: `translate(${cx},${cy})` }, svg);
      const pt = (rad, m) => { const a = A(m) - Math.PI / 2; return [Math.cos(a) * rad, Math.sin(a) * rad]; };
      const arc = (i, a, b, pad = 1.5) => {
        const ri = r0 + i * bandW + pad, ro = r0 + (i + 1) * bandW - pad; if (b - a >= 1440) b = a + 1439.9;
        const large = b - a > 720 ? 1 : 0, [x1, y1] = pt(ro, a), [x2, y2] = pt(ro, b), [x3, y3] = pt(ri, b), [x4, y4] = pt(ri, a);
        return `M${x1},${y1}A${ro},${ro} 0 ${large} 1 ${x2},${y2}L${x3},${y3}A${ri},${ri} 0 ${large} 0 ${x4},${y4}Z`;
      };
      for (let hr = 0; hr < 24; hr++) {
        const big = hr % 6 === 0, [a1, b1] = pt(r0 - 2, hr * 60), [a2, b2] = pt(R + (big ? 5 : 2), hr * 60);
        s("line", { x1: a1, y1: b1, x2: a2, y2: b2, stroke: big ? "var(--border-medium-base, var(--border-light))" : "var(--border-light)" }, g);
        if (big || (W > 340 && hr % 3 === 0)) { const [lx, ly] = pt(R + 13, hr * 60); label(g, lx, ly + 4, String(hr).padStart(2, "0")); }
      }
      const on = (el, rows) => { el.addEventListener("pointerenter", (e) => { const rc = box.getBoundingClientRect(); tip.show(e.clientX - rc.left, e.clientY - rc.top - 6, rows); }); el.addEventListener("pointerleave", () => tip.hide()); };
      let total = 0;
      for (let i = 0; i < 7; i++) {
        const d = L.add(wk, i);
        s("path", { d: arc(i, 0, 1440, 1), fill: d === L.TODAY ? "color-mix(in srgb, var(--pulse) 10%, var(--bg-card-2))" : "var(--bg-card-2)" }, g);
        const n = nights.find((r) => r.date === d), b = n ? L.stampMin(n.bed) : null, w = n ? L.stampMin(n.wake) : null;
        if (b != null && w != null) { const st = b >= 720 ? b - 1440 : b, p = s("path", { d: arc(i, st, w), fill: "color-mix(in srgb, var(--lucy-stage-deep, var(--c-lavander)) 28%, var(--bg-card-2))" }, g); on(p, [[`Night to ${L.wdm(d)}`, ""], ["In bed", `${L.clock(b)}–${L.clock(w)}`], ["Asleep", n.asleep_h != null ? `${L.hm(n.asleep_h)} h` : "–"]]); }
        for (const a of acts.filter((r) => r.date === d)) {
          const m = L.localMin(a.start_utc), dur = (+a.hours || 0) * 60; total += +a.hours || 0;
          if (m == null || dur < 5) continue;
          const p = s("path", { d: arc(i, m, m + Math.max(dur, 12), 0.5), fill: View.SPORT[L.fam(a.sport)] }, g);
          on(p, [[`${L.wd(d)} · ${L.title(a)}`, ""], ["Start", L.clock(m)], ["Time", `${L.hm(a.hours)} h`], ...(a.tss != null ? [["TSS", String(a.tss)]] : [])]);
        }
        const [lx, ly] = pt(r0 + (i + 0.5) * bandW, -14);
        label(g, lx, ly + 3, L.wd(d).slice(0, 2), "end", "lucy-chart-label" + (d === L.TODAY ? " is-strong" : ""));
      }
      if (wk === L.monday(L.TODAY)) {
        const i = (L.day(L.TODAY).getUTCDay() + 6) % 7, [x1, y1] = pt(r0, L.NOW), [x2, y2] = pt(r0 + (i + 1) * bandW, L.NOW);
        s("line", { x1, y1, x2, y2, stroke: "var(--c-rush)", "stroke-width": 1 }, g); s("circle", { cx: x2, cy: y2, r: 3, fill: "var(--c-rush)" }, g);
      }
      const t1 = s("text", { "text-anchor": "middle", y: 4, style: "font: 600 20px/1 var(--font-sans, inherit); fill: var(--fg-primary)" }, g); t1.textContent = L.hm(total);
      label(g, 0, 20, "h trained");
    });
  }

  // ---------- Critical Power over time: a 90-day fit at every month ----------
  // Three lanes over one time axis. CP with the FTP Lucy used on the same scale (dashed): good fits filled and
  // joined, weak fits hollow and never joined. W′ with its ± as a whisker, good fits only filled. And how sure
  // W′ is, ± as a share of it, as a bar a month against the 10 % that makes a fit firm.
  function cpHistory(box, hist) {
    mount(box, (W) => {
      const rows = hist.map((r) => ({ ...r, good: r.fit === "good", cp: +r.cp, wp: +r.wp_kj, se: r.se_wp_kj != null ? +r.se_wp_kj : null, pm: r.wp_pm_pct != null ? +r.wp_pm_pct : null, ftp: r.ftp != null ? +r.ftp : null }));
      if (rows.length < 2) return;
      const LEFT = 4, RIGHT = 4, t0 = L.day(rows[0].date), span = L.day(rows[rows.length - 1].date) - t0 || 1, x = (r) => LEFT + ((L.day(r.date) - t0) / span) * (W - LEFT - RIGHT);
      const LANES = [{ k: "cp", name: "Critical Power and FTP", unit: "W", h: 130 }, { k: "wp", name: "W′", unit: "kJ", h: 90 }, { k: "pm", name: "How Sure W′ Is", unit: "± %", h: 56 }], HEAD = 26, GAP = 14, AX = 20;
      const H = LANES.reduce((a, l) => a + HEAD + l.h + GAP, 0) + AX, svg = s("svg", { width: W, height: H, class: "lucy-chart", role: "img", "aria-label": "Critical Power, W′ and how sure W′ is, a 90-day fit at every month" }, box), tip = tooltip(box);
      const mark = (cx, cy, fill, hollow, parent = svg) => s("rect", { x: cx - 3.5, y: cy - 3.5, width: 7, height: 7, rx: 1.75, fill: hollow ? "var(--bg-elevated-1)" : fill, stroke: hollow ? "var(--fg-tertiary)" : "none", "stroke-width": 1.2 }, parent);
      const segs = (list) => { const out = []; for (const r of list) { const g = out[out.length - 1]; if (g && L.between(g[g.length - 1].date, r.date) <= 70) g.push(r); else out.push([r]); } return out; };
      let top = 0; const ys = {};
      for (const l of LANES) {
        label(svg, 0, top + 16, l.name, "start", "rp-lane-name");
        const y0 = top + HEAD, y1 = y0 + l.h;
        let vals;
        if (l.k === "cp") vals = rows.flatMap((r) => [r.cp, r.ftp]).filter((v) => v != null);
        else if (l.k === "wp") vals = rows.flatMap((r) => (r.good && r.se != null ? [r.wp - r.se, r.wp + r.se] : [r.wp])).filter((v) => v != null && Number.isFinite(v));
        else vals = [0, 12];
        let lo = Math.min(...vals), hi = Math.max(...vals); if (l.k === "pm") { lo = 0; hi = Math.max(12, Math.min(40, Math.max(...rows.map((r) => r.pm || 0)))); }
        const pad = l.k === "pm" ? 0 : (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
        const y = (v) => y1 - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (l.h - 4);
        ys[l.k] = y;
        label(svg, W, top + 16, `${L.num(Math.round(hi))} ${l.unit}`, "end");
        s("line", { x1: 0, x2: W, y1: crisp(y1), y2: crisp(y1), stroke: "var(--border-light)" }, svg);
        if (l.k === "cp") {
          const fr = rows.filter((r) => r.ftp != null);
          if (fr.length > 1) s("path", { d: fr.map((r, i) => (i ? `H${x(r).toFixed(1)}V${y(r.ftp).toFixed(1)}` : `M${x(r).toFixed(1)},${y(r.ftp).toFixed(1)}`)).join(""), fill: "none", stroke: "var(--c-warm)", "stroke-width": 1, "stroke-dasharray": "4 3" }, svg);
          for (const g of segs(rows.filter((r) => r.good))) if (g.length > 1) s("path", { class: "lucy-chart-line", d: roundedLinePath(g.map((r) => [x(r), y(r.cp)])), style: "--series: var(--pulse)" }, svg);
          for (const r of rows) mark(x(r), y(r.cp), "var(--pulse)", !r.good);
        } else if (l.k === "wp") {
          for (const g of segs(rows.filter((r) => r.good))) if (g.length > 1) s("path", { class: "lucy-chart-line", d: roundedLinePath(g.map((r) => [x(r), y(r.wp)])), style: "--series: var(--c-cypress)" }, svg);
          for (const r of rows) { if (r.good && r.se != null) s("line", { x1: x(r), x2: x(r), y1: y(r.wp - r.se), y2: y(r.wp + r.se), stroke: "var(--c-cypress)", "stroke-width": 1.5, "stroke-opacity": 0.55 }, svg); mark(x(r), y(r.wp), "var(--c-cypress)", !r.good); }
        } else {
          const bw = Math.max(2, Math.min(10, (W - LEFT - RIGHT) / rows.length - 3));
          for (const r of rows) if (r.pm != null) s("rect", { x: x(r) - bw / 2, y: y(r.pm), width: bw, height: Math.max(1, y1 - y(r.pm)), rx: Math.min(2, bw / 2), fill: r.pm <= 10 ? "var(--fg-tertiary)" : "var(--c-rush)", "fill-opacity": r.pm <= 10 ? 0.6 : 0.75 }, svg);
          s("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crisp(y(10)), y2: crisp(y(10)) }, svg);
          label(svg, 4, y(10) - 4, "10 %: firm below", "start");
        }
        top = y1 + GAP;
      }
      s("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crisp(top - GAP), y2: crisp(top - GAP) }, svg);
      const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor(W / 64))));
      rows.forEach((r, i) => { if ((rows.length - 1 - i) % every === 0) label(svg, Math.max(14, Math.min(W - 18, x(r))), top - GAP + 15, i === rows.length - 1 ? L.md(r.date) : `${L.mon(r.date)}${L.mon(r.date) === "Jan" || i === 0 ? " " + r.date.slice(2, 4) : ""}`); });
      const cursor = s("line", { class: "lucy-chart-cursor", y1: 0, y2: top - GAP, visibility: "hidden" }, svg);
      const why = (r) => (r.good ? "Good" : { rides: "Weak: under 10 rides with power", range: "Weak: outside what I keep", wprime: "Weak: W′ not pinned" }[r.why] || "Weak");
      const show = (e) => {
        const rc = svg.getBoundingClientRect(), mx = e.clientX - rc.left, r = rows.reduce((b, q) => (Math.abs(x(q) - mx) < Math.abs(x(b) - mx) ? q : b));
        cursor.setAttribute("x1", x(r)); cursor.setAttribute("x2", x(r)); cursor.setAttribute("visibility", "visible");
        tip.show(x(r), ys.cp(r.cp), [[`90 days to ${L.md(r.date)} ${r.date.slice(0, 4)}`, ""], ["CP", `${r.cp} W${r.se_cp_w != null ? ` ± ${L.num(r.se_cp_w)}` : ""}`], ["W′", `${L.num(r.wp)} kJ${r.se != null ? ` ± ${L.num(r.se)}` : ""}`], ["How sure W′ is", r.pm != null ? `± ${L.num(r.pm)} %` : "–"], ["FTP I used", r.ftp != null ? `${r.ftp} W` : "–"], ["Rides with power", String(r.nride ?? "–")], ["Fit", why(r)]]);
      };
      svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
      svg.addEventListener("pointerleave", () => { cursor.setAttribute("visibility", "hidden"); tip.hide(); });
    });
  }

  // ---------- decoupling: watts per heartbeat along the ride, each half's average as a dashed line across it ----------
  function decoupling(box, ok, dec) {
    mount(box, (W) => {
      const H = 170, AX = 20, TOP = 22, svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": dec ? `Watts per beat: first half ${dec.ef1.toFixed(2)}, second half ${dec.ef2.toFixed(2)}` : "Watts per beat" }, box), tip = tooltip(box);
      if (!dec || ok.length < 20) { label(svg, 0, H / 2, "Too little power and heart rate together on this ride", "start"); return; }
      const T = +ok[ok.length - 1].t_min || 1, x = (t) => (t / T) * W, k = Math.max(4, Math.round(ok.length / 40));
      const ef = ok.map((q, i) => { const w = ok.slice(Math.max(0, i - k), i + k + 1); return L.sum(w, (z) => z.power_w) / L.sum(w, (z) => z.hr_bpm); });
      const lo = Math.min(...ef, dec.ef1, dec.ef2), hi = Math.max(...ef, dec.ef1, dec.ef2), pad = (hi - lo) * 0.12 || 0.1, y = (v) => TOP + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (H - TOP);
      const xh = x(+ok[dec.half].t_min);
      s("rect", { x: xh, y: TOP - 18, width: W - xh, height: H - TOP + 18, fill: "color-mix(in srgb, var(--c-rush) 5%, transparent)" }, svg);
      s("line", { x1: crisp(xh), x2: crisp(xh), y1: TOP - 18, y2: H, stroke: "var(--border-light)" }, svg);
      const pts = ok.map((q, i) => [x(+q.t_min), y(ef[i])]);
      const fid = "dec-fade-" + Math.random().toString(36).slice(2, 7), g = s("linearGradient", { id: fid, class: "lucy-chart-fade", x1: 0, x2: 0, y1: 0, y2: 1 }, s("defs", {}, svg));
      g.style.setProperty("--series", "var(--pulse)"); s("stop", { offset: 0 }, g); s("stop", { offset: 1 }, g);
      s("path", { d: `${roundedLinePath(pts)} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`, fill: `url(#${fid})` }, svg);
      s("path", { class: "lucy-chart-line", d: roundedLinePath(pts), style: "--series: var(--pulse)" }, svg);
      const avg = (a, b, v, c) => s("line", { x1: a, x2: b, y1: crisp(y(v)), y2: crisp(y(v)), stroke: c, "stroke-width": 1, "stroke-dasharray": "6 4" }, svg);
      avg(0, xh, dec.ef1, "var(--c-sky)"); avg(xh, W, dec.ef2, "var(--c-rush)");
      label(svg, 4, TOP - 6, `First half ${dec.ef1.toFixed(2)} W/bpm`, "start", "lucy-chart-label is-strong");
      const fell = dec.drift >= 0;
      label(svg, W - 4, TOP - 6, `Second half ${dec.ef2.toFixed(2)} · ${fell ? "−" : "+"}${Math.abs(dec.drift).toFixed(1)} %`, "end", "lucy-chart-label is-strong");
      s("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crisp(H), y2: crisp(H) }, svg);
      label(svg, 0, H + 15, "0:00", "start"); label(svg, xh, H + 15, L.hm(+ok[dec.half].t_min / 60)); label(svg, W, H + 15, L.hm(T / 60), "end");
      const cursor = s("line", { class: "lucy-chart-cursor", y1: TOP, y2: H, visibility: "hidden" }, svg);
      const show = (e) => {
        const rc = svg.getBoundingClientRect(), mx = e.clientX - rc.left; let i = 0; pts.forEach((p, j) => { if (Math.abs(p[0] - mx) < Math.abs(pts[i][0] - mx)) i = j; });
        cursor.setAttribute("x1", pts[i][0]); cursor.setAttribute("x2", pts[i][0]); cursor.setAttribute("visibility", "visible");
        tip.show(pts[i][0], pts[i][1], [[`${L.hm(ok[i].t_min / 60)} h in`, i < dec.half ? "First half" : "Second half"], ["Watts per beat", ef[i].toFixed(2)], ["Half average", (i < dec.half ? dec.ef1 : dec.ef2).toFixed(2)]]);
      };
      svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
      svg.addEventListener("pointerleave", () => { cursor.setAttribute("visibility", "hidden"); tip.hide(); });
    });
  }

  // ---------- this ride among the recent ones: your other rides as small squares, this one as a marked dot ----------
  function peers(box, rows, id) {
    mount(box, (W) => {
      const H = 200, AX = 20, LEFT = 34, svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "This ride's intensity and watts per beat among your rides of six months" }, box), tip = tooltip(box);
      const pts = rows.filter((q) => q.if_ != null && q.ef != null).map((q) => ({ ...q, x: +q.if_, y: +q.ef }));
      if (pts.length < 3) { label(svg, 0, H / 2, "Too few rides with power and heart rate", "start"); return; }
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), x0 = Math.min(...xs) - 0.02, x1 = Math.max(...xs) + 0.02, y0 = Math.min(...ys) - 0.05, y1 = Math.max(...ys) + 0.05;
      const x = (v) => LEFT + ((v - x0) / (x1 - x0)) * (W - LEFT - 8), y = (v) => 8 + (1 - (v - y0) / (y1 - y0)) * (H - 16);
      for (const v of [y0 + 0.05, (y0 + y1) / 2, y1 - 0.05]) { s("line", { x1: LEFT, x2: W, y1: crisp(y(v)), y2: crisp(y(v)), stroke: "var(--border-light)" }, svg); label(svg, LEFT - 6, y(v) + 4, v.toFixed(2), "end"); }
      const me = pts.find((p) => p.id === id);
      for (const p of pts) if (p !== me) s("rect", { x: x(p.x) - 3, y: y(p.y) - 3, width: 6, height: 6, rx: 1.5, fill: "var(--fg-tertiary)", "fill-opacity": 0.55 }, svg);
      if (me) {
        const cx = x(me.x), cy = y(me.y);
        s("circle", { cx, cy, r: 11, fill: "color-mix(in srgb, var(--pulse) 18%, transparent)", stroke: "var(--pulse)", "stroke-width": 1.5 }, svg);
        s("circle", { cx, cy, r: 5, fill: "var(--pulse)" }, svg);
        label(svg, cx + (cx > W - 90 ? -16 : 16), cy + 4, "This ride", cx > W - 90 ? "end" : "start", "lucy-chart-label is-strong");
      }
      s("line", { class: "lucy-chart-axis", x1: LEFT, x2: W, y1: crisp(H), y2: crisp(H) }, svg);
      for (let k = 0; k < 4; k++) { const v = x0 + 0.02 + ((x1 - x0 - 0.04) * k) / 3; label(svg, x(v), H + 15, `IF ${v.toFixed(2)}`, k === 0 ? "start" : k === 3 ? "end" : "middle"); }
      const show = (e) => {
        const rc = svg.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top, p = pts.reduce((b, q) => ((x(q.x) - mx) ** 2 + (y(q.y) - my) ** 2 < (x(b.x) - mx) ** 2 + (y(b.y) - my) ** 2 ? q : b));
        tip.show(x(p.x), y(p.y), [[p === me ? "This ride" : `${L.md(p.date)} · ${L.title(p)}`, ""], ["Intensity (IF)", p.x.toFixed(2)], ["Watts per beat", `${p.y.toFixed(2)} W/bpm`], ["NP · heart rate", `${p.np_w} W · ${p.hr} bpm`]]);
      };
      svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
      svg.addEventListener("pointerleave", () => tip.hide());
    });
  }

  // ---------- carbs per hour on every ride, day by day like energy per day: logged rides as bars, the rest as
  // a quiet mark at the foot of the day, so what went unfuelled or unlogged is seen too ----------
  function rideCarbs(box, rides, from, to, onPick) {
    mount(box, (W) => {
      const H = 170, AX = 20, TOP = 16, LEFT = 40, CARB = View.MACRO.carb, days = []; for (let d = from; d <= to; d = L.add(d, 1)) days.push(d);
      const svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "Carbs per hour on every ride" }, box), tip = tooltip(box);
      const gs = rides.map(L.gph).filter((v) => v != null), top = Math.max(60, ...gs) * 1.1, y = (v) => TOP + (1 - v / top) * (H - TOP), step = (W - LEFT) / days.length, bw = Math.max(2, Math.min(14, step - 2));
      const at = new Map(); for (const r of rides) { if (!at.has(r.date)) at.set(r.date, []); at.get(r.date).push(r); }
      for (const v of [30, 60, 90].filter((v) => v < top)) { s("line", { x1: LEFT, x2: W, y1: crisp(y(v)), y2: crisp(y(v)), stroke: "var(--border-light)" }, svg); label(svg, LEFT - 6, y(v) + 4, `${v}`, "end"); }
      days.forEach((d, i) => {
        const rs = at.get(d); if (!rs) return; const cx = LEFT + i * step + step / 2;
        rs.forEach((r, k) => {
          const g = L.gph(r), x = cx - bw / 2 + (rs.length > 1 ? (k - (rs.length - 1) / 2) * (bw * 0.6) : 0);
          const el = g != null ? sysBar(svg, x, y(g), bw, Math.max(1, H - y(g)), CARB) : sysBar(svg, x, H - 6, bw, 6, "var(--fg-tertiary)", true);
          const rows = [[`${L.md(r.date)} · ${L.title(r)}`, ""], ["Time", `${L.hm(r.hours)} h`], ["Intensity", r.if_ != null ? `IF ${(+r.if_).toFixed(2)}` : "–"], ["Load", r.tss != null ? `${r.tss} TSS` : "–"], ["Carbs", r.carb_g != null ? `${r.carb_g} g · ${g} g/h` : "nothing logged"]];
          el.addEventListener("pointerenter", () => tip.show(x + bw / 2, g != null ? y(g) : H - 6, rows)); el.addEventListener("pointerleave", () => tip.hide());
          if (onPick) { el.style.cursor = "pointer"; el.addEventListener("click", () => onPick(r)); }
        });
      });
      label(svg, LEFT - 6, H - 2, "g/h", "end");
      s("line", { class: "lucy-chart-axis", x1: LEFT, x2: W, y1: crisp(H), y2: crisp(H) }, svg);
      days.forEach((d, i) => { if ((days.length - 1 - i) % 14 === 0) label(svg, Math.max(LEFT + 14, Math.min(W - 14, LEFT + i * step + step / 2)), H + 15, L.md(d)); });
    });
  }

  // ---------- how hard against how much you ate: intensity across, carbs per hour up, a dot per logged ride
  // sized by its hours; the rides with nothing logged sit as hollow marks on the floor, at their intensity ----------
  function ifCarbs(box, rides, onPick) {
    mount(box, (W) => {
      const H = 210, AX = 20, LEFT = 40, FLOOR = 16, svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "Intensity against carbs per hour" }, box), tip = tooltip(box);
      const ifs = rides.map((r) => +r.if_).filter((v) => v > 0); if (!ifs.length) { label(svg, 0, H / 2, "No rides with power yet", "start"); return; }
      const x0 = Math.max(0.4, Math.min(...ifs) - 0.03), x1 = Math.min(1.2, Math.max(...ifs) + 0.03), gs = rides.map(L.gph).filter((v) => v != null), top = Math.max(60, ...gs) * 1.12;
      const x = (v) => LEFT + ((v - x0) / (x1 - x0)) * (W - LEFT - 10), y = (v) => 8 + (1 - v / top) * (H - 8 - FLOOR - 8), hmax = Math.max(...rides.map((r) => +r.hours || 0), 1);
      for (const v of [30, 60, 90].filter((v) => v < top)) { s("line", { x1: LEFT, x2: W, y1: crisp(y(v)), y2: crisp(y(v)), stroke: "var(--border-light)" }, svg); label(svg, LEFT - 6, y(v) + 4, `${v}`, "end"); }
      label(svg, LEFT - 6, H - 4, "none", "end");
      s("line", { class: "lucy-chart-axis", x1: LEFT, x2: W, y1: crisp(H), y2: crisp(H) }, svg);
      for (const zx of [0.75, 0.9].filter((v) => v > x0 && v < x1)) { s("line", { class: "lucy-chart-reference", x1: crisp(x(zx)), x2: crisp(x(zx)), y1: 8, y2: H }, svg); label(svg, x(zx) + 4, 18, zx === 0.75 ? "steady from here" : "hard from here", "start"); }
      for (const r of rides) {
        if (!(+r.if_ > 0)) continue; const g = L.gph(r), rad = 3 + 6 * Math.sqrt((+r.hours || 0) / hmax), cx = x(+r.if_);
        const el = g != null ? s("circle", { cx, cy: y(g), r: rad, fill: View.MACRO.carb, "fill-opacity": 0.32, stroke: View.MACRO.carb, "stroke-opacity": 0.64 }, svg)
          : s("circle", { cx, cy: H - FLOOR / 2, r: 3.5, fill: "none", stroke: "var(--fg-tertiary)", "stroke-width": 1 }, svg);
        el.addEventListener("pointerenter", () => tip.show(cx, g != null ? y(g) : H - 8, [[`${L.md(r.date)} · ${L.title(r)}`, ""], ["Intensity", `IF ${(+r.if_).toFixed(2)}`], ["Time", `${L.hm(r.hours)} h`], ["Carbs", g != null ? `${g} g/h` : "nothing logged"]]));
        el.addEventListener("pointerleave", () => tip.hide());
        if (onPick) { el.style.cursor = "pointer"; el.addEventListener("click", () => onPick(r)); }
      }
      for (let k = 0; k < 4; k++) { const v = x0 + ((x1 - x0) * k) / 3; label(svg, x(v), H + 15, `IF ${v.toFixed(2)}`, k === 0 ? "start" : k === 3 ? "end" : "middle"); }
    });
  }

  // ---------- the power curve: best power at every duration on a log scale of time, the last 90 days filled,
  // the best of 12 months and ever behind it, the last ride in front; the crosshair names each best and its day,
  // and a press opens the ride that set the 90-day best ----------
  function powerCurve(box, rows, onPick, opt = {}) {
    mount(box, (W) => {
      const H = 320, AX = 22, TOP = 14, LEFT = 44, RIGHT = 10;
      const svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "Best power at every duration" }, box), tip = tooltip(box);
      const rs = rows.filter((r) => +r.duration_s >= 1).sort((a, b) => a.duration_s - b.duration_s); if (rs.length < 2) return;
      const d0 = Math.max(1, +rs[0].duration_s), d1 = +rs[rs.length - 1].duration_s, lx = (d) => LEFT + (Math.log(d / d0) / Math.log(d1 / d0)) * (W - LEFT - RIGHT);
      // the scale follows the last 90 days and 12 months, so one spike of years ago cannot flatten the rest
      const shown = rs.flatMap((r) => (opt.scale || ["recent_w", "year_w", "last_w"]).map((k) => r[k])).filter((v) => v != null).map(Number), hi = Math.max(...shown) * 1.08, lo = Math.max(0, Math.min(...shown) * 0.8);
      const ticksY = []; const stepY = hi - lo > 800 ? 200 : hi - lo > 400 ? 100 : 50; for (let v = Math.ceil(lo / stepY) * stepY; v < hi; v += stepY) ticksY.push(v);
      const y = (v) => TOP + (1 - (v - lo) / (hi - lo)) * (H - TOP);
      const clip = "pc" + Math.random().toString(36).slice(2, 8), defs = s("defs", {}, svg), cp = s("clipPath", { id: clip }, defs); s("rect", { x: LEFT, y: TOP, width: W - LEFT - RIGHT, height: H - TOP }, cp);
      const gr = s("linearGradient", { id: clip + "g", x1: 0, x2: 0, y1: 0, y2: 1 }, defs); s("stop", { offset: "0", "stop-color": opt.fillColor || "var(--pulse)", "stop-opacity": 0.22 }, gr); s("stop", { offset: "1", "stop-color": opt.fillColor || "var(--pulse)", "stop-opacity": 0.02 }, gr);
      for (const v of ticksY) { s("line", { x1: LEFT, x2: W - RIGHT, y1: crisp(y(v)), y2: crisp(y(v)), stroke: "var(--border-light)" }, svg); label(svg, LEFT - 6, y(v) + 4, `${v}`, "end"); }
      label(svg, LEFT - 6, H - 2, "W", "end");
      const TX = [[1, "1 s"], [5, "5 s"], [15, "15 s"], [60, "1 min"], [300, "5 min"], [1200, "20 min"], [3600, "1 h"], [7200, "2 h"]].filter(([d]) => d >= d0 && d <= d1);
      for (const [d, t] of TX) { s("line", { x1: crisp(lx(d)), x2: crisp(lx(d)), y1: TOP, y2: H, stroke: "var(--border-light)", "stroke-dasharray": "2 3" }, svg); label(svg, lx(d), H + 16, t, d === d0 ? "start" : d === d1 ? "end" : "middle"); }
      const g = s("g", { "clip-path": `url(#${clip})` }, svg);
      const pts = (k) => rs.filter((r) => r[k] != null).map((r) => [lx(+r.duration_s), y(+r[k])]);
      const SER = opt.series || [["best_w", "var(--fg-tertiary)", "Best Ever", "best_date", "stroke-dasharray: var(--chart-ghost-dash)"], ["year_w", "var(--c-warm)", "Best of 12 Months", "year_date", ""], ["recent_w", "var(--pulse)", "Last 90 Days", "recent_date", ""], ["last_w", "var(--c-cypress)", "Last Ride", "last_date", "stroke-dasharray: 1 3"]];
      const fk = opt.fill || "recent_w", rp = pts(fk); if (rp.length > 1) s("path", { d: `M${rp[0][0]},${H}L${rp.map((p) => p.join(",")).join("L")}L${rp[rp.length - 1][0]},${H}Z`, fill: `url(#${clip}g)` }, g);
      for (const [k, c, , , st] of SER) { const p = pts(k); if (p.length > 1) s("path", { class: "lucy-chart-line", d: roundedLinePath(p), style: `--series: ${c}; ${st}`, fill: "none" }, g); }
      s("line", { class: "lucy-chart-axis", x1: LEFT, x2: W - RIGHT, y1: crisp(H), y2: crisp(H) }, svg);
      const cursor = s("line", { class: "lucy-chart-cursor", y1: TOP, y2: H, visibility: "hidden" }, svg), dots = SER.map(([, c]) => s("circle", { r: 4, fill: c, stroke: "var(--bg-primary, #fff)", "stroke-width": 1.5, visibility: "hidden" }, svg));
      const dl = (d) => (d < 60 ? `${d} s` : d < 3600 ? `${Math.round(d / 6) / 10} min` : `${L.hm(d / 3600)} h`);
      let cur = null;
      const show = (e) => {
        const rc = svg.getBoundingClientRect(), mx = e.clientX - rc.left; if (mx < LEFT - 4) return;
        cur = rs.reduce((b, r) => (Math.abs(lx(+r.duration_s) - mx) < Math.abs(lx(+b.duration_s) - mx) ? r : b)); const cx = lx(+cur.duration_s);
        cursor.setAttribute("x1", crisp(cx)); cursor.setAttribute("x2", crisp(cx)); cursor.setAttribute("visibility", "visible");
        SER.forEach(([k], i) => { const v = cur[k]; if (v == null || +v > hi) { dots[i].setAttribute("visibility", "hidden"); return; } dots[i].setAttribute("cx", cx); dots[i].setAttribute("cy", y(+v)); dots[i].setAttribute("visibility", "visible"); });
        tip.show(cx, y(+(cur[fk] ?? cur.year_w ?? cur.best_w)), [[dl(+cur.duration_s), onPick && cur.recent_id ? "press to open" : ""], ...SER.map(([k, , n, dk]) => [n, cur[k] != null ? `${cur[k]} W${dk && cur[dk] && k !== "last_w" ? " · " + L.md(cur[dk]) + (k === "best_w" ? " " + cur[dk].slice(0, 4) : "") : ""}` : "–"])]);
      };
      const hide = () => { cursor.setAttribute("visibility", "hidden"); dots.forEach((d) => d.setAttribute("visibility", "hidden")); tip.hide(); cur = null; };
      svg.addEventListener("pointermove", show); svg.addEventListener("pointerleave", hide);
      if (onPick) { svg.style.cursor = "pointer"; svg.addEventListener("click", (e) => { show(e); if (cur && cur.recent_id) onPick(cur.recent_id); }); }
    });
  }

  // ---------- the road to the race: the season on one line of weeks, from eight weeks back to race day. Above, the
  // phases: the blocks the plan holds, solid, and after them Lucy's outline back from the race (base, build, peak,
  // taper), hatched until it is planned. Below, the work week by week: TSS ridden behind today, TSS planned ahead,
  // and fitness drawn over the weeks ridden. Today and race day stand across both ----------
  function road(box, o) {
    mount(box, (W) => {
      const H = 250, AX = 22, LEFT = 40, RIGHT = 4, PH = 30, GAP = 18, BT = PH + GAP + 18, svg = s("svg", { width: W, height: H + AX, class: "lucy-chart", role: "img", "aria-label": "The road to the race" }, box), tip = tooltip(box);
      const t0 = L.day(o.from).getTime(), t1 = L.day(L.add(o.race, 1)).getTime(), x = (d) => LEFT + ((L.day(d).getTime() - t0) / (t1 - t0)) * (W - LEFT - RIGHT), wkW = (W - LEFT - RIGHT) / ((t1 - t0) / 864e5 / 7);
      const defs = s("defs", {}, svg), hid = "rh" + Math.random().toString(36).slice(2, 8);
      for (const ph of o.phases) if (!ph.planned) { const pt = s("pattern", { id: `${hid}-${ph.key}`, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs); s("rect", { width: 6, height: 6, fill: ph.color, "fill-opacity": 0.1 }, pt); s("line", { x1: 0, y1: 0, x2: 0, y2: 6, stroke: ph.color, "stroke-width": 2, "stroke-opacity": 0.35 }, pt); }
      // the phases
      for (const ph of o.phases) {
        const a = x(ph.a), b = x(L.add(ph.b, 1)), w = Math.max(3, b - a - 2);
        const r = s("rect", { x: a + 1, y: 0.5, width: w, height: PH, rx: 7, fill: ph.planned ? ph.color : `url(#${hid}-${ph.key})`, stroke: ph.planned ? "none" : ph.color, "stroke-opacity": 0.55, "stroke-dasharray": ph.planned ? null : "3 3", "fill-opacity": ph.past ? 0.18 : ph.planned ? 0.9 : 1 }, svg);
        const words = ph.name + (ph.planned || ph.past ? "" : " · Outline");
        if (w > 44) { const t = s("text", { x: a + 10, y: PH / 2 + 4.5, "font-size": 12, "font-weight": 600, fill: ph.planned && !ph.past ? "#fff" : ph.past ? "var(--fg-tertiary)" : ph.color }, svg); t.textContent = w > words.length * 7 + 20 ? words : ph.name; }
        r.addEventListener("pointerenter", () => tip.show(a + w / 2, 4, [[ph.name, ph.past ? "Ridden" : ph.planned ? "Planned" : "my outline, not planned yet"], [`${L.md(ph.a)} – ${L.md(ph.b)}`, `${Math.round(L.between(ph.a, ph.b) / 7 + 1 / 7)} wk`], ...(ph.what ? [[ph.what, ""]] : [])]));
        r.addEventListener("pointerleave", () => tip.hide());
      }
      // where each phase hands over to the next, carried down through the weeks
      for (const ph of o.phases.slice(1)) { const bx = crisp(x(ph.a)); s("line", { x1: bx, x2: bx, y1: PH + 2, y2: H, stroke: ph.color, "stroke-opacity": 0.35, "stroke-dasharray": "2 4" }, svg); }
      const open = o.phases.filter((p2) => !p2.planned && !p2.past);
      if (open.length) { const ox = x(open[0].a), ow = W - RIGHT - ox; if (ow > 160) { const t = s("text", { class: "lucy-chart-label", x: ox + ow / 2, y: BT + (H - BT) / 2, "text-anchor": "middle" }, svg); t.textContent = "Not planned yet: I plan each block as the one before it ends"; } }
      // the weeks: TSS done behind today, planned ahead
      const U = o.unit || "TSS", vals = o.weeks.flatMap((w) => [w.done, w.planned]).filter((v) => v != null && v > 0), top = Math.max(U === "h" ? 4 : 300, ...vals) * 1.12, y = (v) => BT + (1 - v / top) * (H - BT);
      for (const v of (U === "h" ? [2, 4, 6, 8, 10, 12, 15, 20] : [200, 400, 600, 800]).filter((v) => v < top)) { s("line", { x1: LEFT, x2: W - RIGHT, y1: crisp(y(v)), y2: crisp(y(v)), stroke: "var(--border-light)" }, svg); label(svg, LEFT - 6, y(v) + 4, `${v}`, "end"); }
      const bw = Math.max(2, wkW - 3);
      for (const w of o.weeks) {
        const a = x(w.wk) + (wkW - bw) / 2, done = w.done || 0, plan = w.planned || 0;
        if (done > 0) sysBar(svg, a, y(done), bw, H - y(done), "var(--pulse)");
        if (plan > 0) sysBar(svg, a, y(plan), bw, H - y(plan), w.color || "var(--c-warm)", true);
        const hit = s("rect", { x: x(w.wk), y: BT, width: wkW, height: H - BT, fill: "transparent" }, svg);
        hit.addEventListener("pointerenter", () => tip.show(a + bw / 2, y(Math.max(done, plan, 1)), [[`Week of ${L.md(w.wk)}`, w.phase || ""], ...(w.done != null ? [[o.doneWord || (U === "h" ? "Run" : "Ridden"), U === "h" ? `${L.hm(w.done)} h` : `${Math.round(w.done)} TSS`]] : []), ...(w.parts || []), ...(w.planned ? [["Planned", U === "h" ? `about ${L.hm(w.planned)} h` : `about ${Math.round(w.planned)} TSS`]] : []), ...(w.ctl != null ? [["Fitness", `${Math.round(w.ctl)} CTL`]] : []), ...(w.intent ? [[w.intent.length > 60 ? w.intent.slice(0, 58) + "…" : w.intent, ""]] : [])]));
        hit.addEventListener("pointerleave", () => tip.hide());
      }
      // fitness over the weeks ridden, on its own scale
      const cp = o.ctl.filter((r) => r.ctl != null);
      if (cp.length > 1) { const cm = Math.max(...cp.map((r) => +r.ctl)) * 1.25, yc = (v) => BT + (1 - v / cm) * (H - BT);
        s("path", { class: "lucy-chart-line", d: roundedLinePath(cp.map((r) => [x(r.date), yc(+r.ctl)])), style: "--series: var(--c-cypress)", fill: "none" }, svg);
        const lt = cp[cp.length - 1]; s("circle", { cx: x(lt.date), cy: yc(+lt.ctl), r: 4, fill: "var(--c-cypress)", stroke: "var(--bg-primary, #fff)", "stroke-width": 1.5 }, svg);
        if (W > 520) label(svg, x(lt.date) - 6, yc(+lt.ctl) - 12, `Fitness ${Math.round(lt.ctl)}`, "end"); }
      label(svg, LEFT - 6, H - 2, U, "end");
      s("line", { class: "lucy-chart-axis", x1: LEFT, x2: W - RIGHT, y1: crisp(H), y2: crisp(H) }, svg);
      // today and race day
      const tx = crisp(x(o.today)); s("line", { x1: tx, x2: tx, y1: PH + 6, y2: H, stroke: "var(--fg-primary)", "stroke-width": 1, "stroke-dasharray": "2 3" }, svg); label(svg, tx, PH + GAP + 6, "Today", "middle");
      const rx = crisp(x(o.race) + wkW / 7 / 2); s("line", { x1: rx, x2: rx, y1: PH + 6, y2: H, stroke: "var(--pulse)", "stroke-width": 2 }, svg);
      const flag = s("path", { d: `M${rx},${PH + 8} l12,5 l-12,5 z`, fill: "var(--pulse)" }, svg); label(svg, rx - 4, PH + GAP + 6, `${o.days} days`, "end");
      flag.addEventListener("pointerenter", () => tip.show(rx, PH + 10, [[o.raceName, L.wdm(o.race)], ["To go", `${o.days} days`]])); flag.addEventListener("pointerleave", () => tip.hide());
      // the months under it
      for (let d = L.add(o.from.slice(0, 8) + "01", 0); d <= o.race; d = (() => { const n = L.day(d); n.setUTCMonth(n.getUTCMonth() + 1); return L.iso ? L.iso(n) : n.toISOString().slice(0, 10); })()) {
        if (d < o.from) continue; const mx = x(d); s("line", { x1: crisp(mx), x2: crisp(mx), y1: H, y2: H + 4, stroke: "var(--border)" }, svg); if (mx < W - 30) label(svg, mx + 3, H + 16, L.mon(d), "start");
      }
    });
  }

  return { effortShape, hrPower, ALONG, energy, blocks, weekClock, cpHistory, decoupling, peers, rideCarbs, ifCarbs, powerCurve, road, sysBar };
})();
