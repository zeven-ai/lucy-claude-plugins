// The parts this view needs and the lucy-look skill has no part for, built from its tokens, its chart
// classes (lucy-chart-line, -label, -axis, -reference, -cursor, -dot, -region), its tooltip and its rounded
// square marks: the day as a calendar, a grid of days by week, when the rider trains, the sleep window, nights
// against their band, the Critical Power model, and a scatter with clock values.
const Own = (() => {
  const { h, s } = View, L = Logic;

  // draw into a box in real pixels, again when its width changes
  function mount(box, draw) {
    // a box that fills its card (chart-fill) holds its drawing out of the flow, so its height is the card's: draw again when it changes
    let w = 0, ht = 0;
    const fill = box.classList.contains("chart-fill");
    box.style.position = "relative";
    const redraw = () => { if (!box.clientWidth || (box.clientWidth === w && (!fill || box.clientHeight === ht))) return; w = box.clientWidth; ht = box.clientHeight; box.replaceChildren(); draw(w, box.clientHeight); };
    new ResizeObserver(() => requestAnimationFrame(redraw)).observe(box);
    redraw();
  }
  // the pointer's answer: label and value in turn, beside the mark, inside the box
  function tooltip(box) {
    const tip = h("div", { class: "lucy-tooltip is-values own-tip" });
    tip.hidden = true; box.append(tip);
    return {
      show(x, y, rows) {
        tip.replaceChildren(...rows.flatMap(([a, b]) => [h("span", {}, a), h("span", {}, b)]));
        tip.hidden = false;
        const W = box.clientWidth, tw = tip.offsetWidth, th = tip.offsetHeight;
        tip.style.left = Math.max(0, Math.min(W - tw, x + 12 + tw > W ? x - tw - 12 : x + 12)) + "px";
        tip.style.top = Math.max(0, y - th - 8 < 0 ? y + 12 : y - th - 8) + "px";
      },
      hide() { tip.hidden = true; },
    };
  }
  const answer = (target, onShow, tip) => { target.addEventListener("pointermove", onShow); target.addEventListener("pointerdown", onShow); target.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") tip.hide(); }); };
  const label = (svg, x, y, text, anchor = "middle", cls = "lucy-chart-label") => { const t = s("text", { class: cls, x, y, "text-anchor": anchor }, svg); t.textContent = text; return t; };
  // a mark that says a value: a rounded square, its corner a quarter of its size
  const square = (svg, x, y, size, color, extra = {}) => s("rect", { x: x - size / 2, y: y - size / 2, width: size, height: size, rx: size / 4, fill: color, ...extra }, svg);

  // ---------- the day as a calendar: hours down the side, blocks where things are ----------
  // The hours share the height the card has (the card takes the height of the parts beside it); on a phone,
  // where it stands alone, the body has a height of its own (--day-hours × 28px, in index.html). A box keeps
  // 2px from the hour lines it spans.
  function dayTimeline({ items, floating, lo, hi, now }) {
    // the day starts and ends on a line that says its hour: an even count of hours, a label on every second
    // line from the first one, so no unlabelled hour stands over the first label or under the last
    if ((hi - lo) % 2) { if (hi < 24) hi++; else lo--; }
    const card = h("div", { class: "lucy-card day-card" }), span = hi - lo, pc = (v) => ((Math.max(lo, Math.min(hi, v)) - lo) / span) * 100;
    if (floating.length) card.append(h("div", { class: "day-all" }, floating));
    const body = h("div", { class: "day-body", "--day-hours": String(span) });
    for (let hr = lo; hr <= hi; hr++) {
      body.append(h("i", { class: "day-line", style: `top:${pc(hr)}%` }));
      if ((hr - lo) % 2 === 0) body.append(h("span", { class: "lucy-chart-label day-hour", "data-hour": String(hr), style: `top:${pc(hr)}%` }, `${String(hr % 24).padStart(2, "0")}:00`));
    }
    // The events are laid out in pixels, once the day has its height and whenever it changes: a box is as high
    // as its time and never lower than one line; boxes that would touch or cover each other stand side by
    // side in equal parts, and 2px stay between any two boxes.
    const sorted = items.filter((i) => i.e > lo && i.s < hi).sort((a, b) => a.s - b.s || b.e - a.e), GAP = 2, LEAD = 64;
    const clock = `${String(Math.floor(now)).padStart(2, "0")}:${String(Math.round((now % 1) * 60)).padStart(2, "0")}`;
    const layer = h("div", { class: "day-events" }); body.append(layer);
    const lay = () => {
      const H = body.clientHeight, W = body.clientWidth; if (!H || !W) return;
      // a box is never lower than one line of its title and its padding (the line is higher on a phone)
      const MIN = (parseFloat(getComputedStyle(body).getPropertyValue("--type-note-leading")) || 16) + 8;
      const px = (v) => ((Math.max(lo, Math.min(hi, v)) - lo) / span) * H;
      // What the calendar and the past hold stands at its time. What Lucy plans (`plan`: the session, the meals
      // ahead) is set around them: at its own time where that is free, else at the nearest free time after
      // now, so nothing Lucy plans covers anything. Its time is then read from where it stands.
      const high = (i) => Math.max(MIN, px(i.e) - px(i.s) - GAP), placed = [];
      const free = (top, hgt, self) => placed.every((b) => b === self || top >= b.bottom + GAP || top + hgt + GAP <= b.top);
      for (const i of sorted.filter((x) => !x.plan)) { const top = px(i.s) + GAP / 2; placed.push({ i, top, bottom: top + high(i) }); }
      const floor = px(Math.max(lo, now));
      for (const i of sorted.filter((x) => x.plan)) {
        const want = px(i.s) + GAP / 2, hgt = high(i); let top = null;
        for (let d = 0; d <= H && top == null; d += 2) { for (const t of [want + d, want - d]) if (t >= floor && t + hgt <= H && free(t, hgt)) { top = t; break; } }
        if (top == null) top = want;
        const at = Math.round((lo + ((top - GAP / 2) / H) * span) * 12) / 12, min = (v) => `${String(Math.floor(v + 1e-9)).padStart(2, "0")}:${String(Math.round(((v + 1e-9) % 1) * 60)).padStart(2, "0")}`;
        i.sub = `${min(at)}–${min(at + (i.e - i.s))}`;
        placed.push({ i, top, bottom: top + hgt });
      }
      const boxes = placed.sort((a, b) => a.top - b.top);
      // groups of boxes that reach into each other (two entries of the calendar at one time), each with as many columns as it needs
      const groups = []; let open = null;
      for (const b of boxes) {
        if (!open || b.top >= open.bottom + GAP) { open = { list: [], cols: [], bottom: 0 }; groups.push(open); }
        let c = open.cols.findIndex((end) => b.top >= end + GAP); if (c < 0) { c = open.cols.length; open.cols.push(0); }
        open.cols[c] = b.bottom; b.col = c; open.list.push(b); open.bottom = Math.max(open.bottom, b.bottom);
      }
      layer.replaceChildren();
      for (const g of groups) for (const b of g.list) {
        const n = g.cols.length, wide = (W - LEAD - GAP * (n - 1)) / n, two = b.bottom - b.top >= 2 * MIN - 8; // room for the title and its time (two lines of 16px and the box's 8px)
        // what is Lucy's is pressed and opens its page; an entry of the calendar is not
        const ev = h(b.i.go ? "button" : "div", { class: "day-ev", "--series": b.i.c, title: `${b.i.t}, ${b.i.sub}`, style: `top:${b.top.toFixed(1)}px;height:${(b.bottom - b.top).toFixed(1)}px;left:${(LEAD + b.col * (wide + GAP)).toFixed(1)}px;width:${wide.toFixed(1)}px` }, h("b", {}, b.i.t), two ? h("span", {}, b.i.sub) : null);
        if (b.i.go) { ev.type = "button"; ev.addEventListener("click", b.i.go); }
        layer.append(ev);
      }
      // now: its time stands where the hours stand; an hour's label it would touch gives way
      for (const label of body.querySelectorAll(".day-hour")) label.style.visibility = now >= lo && now <= hi && Math.abs(parseFloat(label.dataset.hour) - now) * (H / span) < 14 ? "hidden" : "";
    };
    if (now >= lo && now <= hi) body.append(h("i", { class: "day-now", style: `top:${pc(now)}%` }), h("span", { class: "lucy-chart-label day-now-time", style: `top:${pc(now)}%` }, clock));
    new ResizeObserver(() => requestAnimationFrame(lay)).observe(body);
    card.append(body);
    return card;
  }

  // ---------- days by week: a row a week, a cell a day, the colour as strong as the hours ----------
  function weekGrid({ weeks, hoursOn, picked, onPick, today }) {
    const max = Math.max(1, ...weeks.flatMap((w) => [0, 1, 2, 3, 4, 5, 6].map((i) => hoursOn(L.add(w, i)))));
    const head = h("div", { class: "grid-line is-head", "aria-hidden": "true" }, h("span"), h("span", { class: "grid-cells" }, ["M", "T", "W", "T", "F", "S", "S"].map((d) => h("span", { class: "lucy-chart-label" }, d))), h("span", { class: "lucy-chart-label" }, "h"));
    const lines = weeks.map((w) => {
      const cells = [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = L.add(w, i), v = hoursOn(d), future = d > today; return h("i", { class: future ? "is-ahead" : v ? "" : "is-none", "--ink": v ? `color-mix(in srgb, var(--pulse) ${Math.round(16 + 84 * Math.min(1, v / max))}%, var(--bg-card-2))` : null, title: `${L.wdm(d)}: ${future ? "ahead" : v ? L.hm(v) + " h" : "rest"}` }); });
      const total = [0, 1, 2, 3, 4, 5, 6].reduce((x, i) => x + hoursOn(L.add(w, i)), 0);
      return h("button", { type: "button", class: "grid-line lucy-wash", "aria-pressed": String(w === picked), "aria-label": `Week of ${L.md(w)}, ${L.hm(total)} h`, onclick: () => onPick(w) }, h("span", { class: "grid-name" }, L.md(w)), h("span", { class: "grid-cells" }, cells), h("span", { class: "grid-sum" }, L.hm(total)));
    });
    const legend = h("div", { class: "lucy-legend" }, h("span", {}, "Rest", h("i", { class: "lucy-heat-ramp", style: `background:linear-gradient(to right, var(--bg-card-2), var(--pulse))` }), `${L.hm(max)} h`));
    return h("div", { class: "lucy-card grid-card" }, h("div", { class: "grid" }, head, lines), legend);
  }

  // ---------- when the rider trains: weekday by start hour, a mark as big as the hours started there ----------
  function whenYouTrain(box, acts) {
    mount(box, (W) => {
      const pts = acts.filter((r) => L.localMin(r.start_utc) != null && +r.hours > 0), cell = new Map();
      for (const r of pts) { const k = `${(L.day(r.date).getUTCDay() + 6) % 7}-${Math.floor(L.localMin(r.start_utc) / 60)}`, o = cell.get(k) || { h: 0, n: 0, f: {} }; o.h += +r.hours; o.n++; o.f[L.fam(r.sport)] = (o.f[L.fam(r.sport)] || 0) + +r.hours; cell.set(k, o); }
      const hrs = pts.map((r) => Math.floor(L.localMin(r.start_utc) / 60)), h0 = Math.max(0, Math.min(6, ...hrs)), h1 = Math.min(23, Math.max(21, ...hrs));
      const lab = 40, cols = h1 - h0 + 1, cw = (W - lab) / cols, rh = 28, H = 7 * rh + 20, max = Math.max(...[...cell.values()].map((v) => v.h));
      const svg = s("svg", { width: W, height: H, class: "lucy-chart", role: "img", "aria-label": "When your sessions started, ten weeks" }, box), tip = tooltip(box);
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((n, i) => {
        const y = i * rh + rh / 2;
        label(svg, 0, y + 4, n, "start");
        s("line", { x1: lab, x2: W, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5, stroke: "var(--border-light)" }, svg);
        for (let hh = h0; hh <= h1; hh++) {
          const v = cell.get(`${i}-${hh}`), x = lab + (hh - h0) * cw + cw / 2;
          if (!v) continue;
          const main = Object.entries(v.f).sort((a, b) => b[1] - a[1])[0][0], size = Math.max(4, Math.min(cw, rh) * 0.85 * Math.sqrt(v.h / max));
          const m = square(svg, x, y, size, View.SPORT[main]);
          answer(m, () => tip.show(x, y - size / 2, [[`${n} from ${String(hh).padStart(2, "0")}:00`, ""], ["Sessions", String(v.n)], ["Hours", `${L.hm(v.h)} h`]]), tip);
        }
      });
      s("line", { class: "lucy-chart-axis", x1: lab, x2: W, y1: 7 * rh + 0.5, y2: 7 * rh + 0.5 }, svg);
      const step = cw < 24 ? 3 : 2;
      for (let hh = h0; hh <= h1; hh++) if ((hh - h0) % step === 0) label(svg, lab + (hh - h0) * cw + cw / 2, H - 4, String(hh).padStart(2, "0"));
    });
  }

  // ---------- the sleep window: a row a night from bed to waking, the usual bed and wake dashed ----------
  function sleepWindow(box, { nights, picked, onPick }) {
    mount(box, (W) => {
      const eve = (v) => { const m = L.stampMin(v); return m == null ? null : m >= 720 ? m - 1080 : m + 360; };
      const ns = nights.filter((r) => eve(r.bed) != null && eve(r.wake) != null), rh = 3, gap = 1, H = ns.length * (rh + gap), AX = 20;
      const lo = Math.floor((Math.min(...ns.map((r) => eve(r.bed))) - 30) / 60) * 60, hi = Math.ceil((Math.max(...ns.map((r) => eve(r.wake))) + 30) / 60) * 60, x = (v) => ((v - lo) / (hi - lo)) * W;
      const svg = s("svg", { width: W, height: H + AX + 16, class: "lucy-chart", role: "img", "aria-label": `Bed and wake times, ${ns.length} nights` }, box), tip = tooltip(box), g = s("g", { transform: "translate(0,16)" }, svg);
      ns.forEach((r, i) => {
        const short = r.asleep_mean != null && +r.asleep_h - +r.asleep_mean <= -0.75, y = i * (rh + gap);
        s("rect", { x: x(eve(r.bed)), y, width: Math.max(2, x(eve(r.wake)) - x(eve(r.bed))), height: rh, rx: 1, fill: short ? "var(--c-warm)" : "var(--pulse)" }, g);
      });
      for (const [k, name] of [["bed", "Bed"], ["wake", "Up"]]) {
        const v = L.mean(ns.map((r) => eve(r[k]))), X = Math.round(x(v)) + 0.5;
        s("line", { class: "lucy-chart-reference", x1: X, x2: X, y1: 0, y2: H + 16 }, svg);
        label(svg, k === "bed" ? X - 4 : X + 4, 11, `${name} ${L.clock(v + 1080)}`, k === "bed" ? "end" : "start");
      }
      s("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: H + 16.5, y2: H + 16.5 }, svg);
      const step = W < 480 ? 180 : 120;
      for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) label(svg, Math.max(16, Math.min(W - 16, x(t))), H + 16 + 15, L.clock(t + 1080));
      const at = (e) => { const r = svg.getBoundingClientRect(), i = Math.floor((e.clientY - r.top - 16) / (rh + gap)); return ns[Math.max(0, Math.min(ns.length - 1, i))]; };
      svg.addEventListener("pointermove", (e) => { const r = at(e), rc = box.getBoundingClientRect(); tip.show(e.clientX - rc.left, e.clientY - rc.top, [[`Night to ${L.wdm(r.date)}`, ""], ["In bed", `${L.clock(eve(r.bed) + 1080)}–${L.clock(eve(r.wake) + 1080)}`], ["Asleep", `${L.hm(r.asleep_h)} h`], ["Your usual", r.asleep_mean != null ? `${L.hm(r.asleep_mean)} h` : "–"]]); });
      svg.addEventListener("pointerleave", () => tip.hide());
      svg.addEventListener("click", (e) => onPick(at(e).date));
    });
  }

  // ---------- nights against their band: a row a week, a cell a night ----------
  const METRIC = { hrv: { k: "hrv", m: "hrv_mean", s: "hrv_sd", unit: "ms", label: "HRV", low: "bad" }, rhr: { k: "rhr", m: "rhr_mean", s: "rhr_sd", unit: "bpm", label: "Resting HR", low: "good" }, asleep: { k: "asleep_h", m: "asleep_mean", unit: "h", label: "Asleep", low: "bad" } };
  function nightGrid({ nights, metric, picked, onPick }) {
    const M = METRIC[metric], by = new Map(nights.map((r) => [r.date, r])), first = L.monday(nights[0].date), last = nights[nights.length - 1].date, weeks = [];
    for (let w = first; w <= last; w = L.add(w, 7)) weeks.push(w);
    const sdOf = (r) => (M.s ? r[M.s] : 0.6), fmt = (v) => (v == null ? "–" : metric === "asleep" ? `${L.hm(v)} h` : `${Math.round(v)} ${M.unit}`);
    const ink = (zz) => { if (zz == null || Math.abs(zz) < 1) return null; const worse = (zz < 0) === (M.low === "bad"), strength = Math.round(32 + 34 * Math.min(1, (Math.abs(zz) - 1) / 1.5)); return `color-mix(in srgb, ${worse ? "var(--c-warm)" : "var(--c-cypress)"} ${strength}%, var(--bg-card-2))`; };
    const head = h("div", { class: "grid-line is-head", "aria-hidden": "true" }, h("span"), h("span", { class: "grid-cells" }, ["M", "T", "W", "T", "F", "S", "S"].map((d) => h("span", { class: "lucy-chart-label" }, d))), h("span"));
    const lines = weeks.map((w) => h("div", { class: "grid-line" }, h("span", { class: "grid-name" }, L.md(w)), h("span", { class: "grid-cells" }, [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const d = L.add(w, i), r = by.get(d);
      if (d > last || d < nights[0].date) return h("i", { class: "is-ahead" });
      if (!r || r[M.k] == null) return h("i", { class: "is-none", title: `${L.wdm(d)}: nothing measured` });
      const zz = L.z(r[M.k], r[M.m], sdOf(r), M.s ? r.n28 : 99);
      return h("button", { type: "button", class: d === picked ? "is-picked" : "", "--ink": ink(zz) || "var(--lucy-quiet-ground)", "aria-label": `${L.wdm(d)}: ${fmt(r[M.k])}`, title: `${L.wdm(d)}: ${fmt(r[M.k])}, your usual ${r[M.m] != null ? fmt(r[M.m]) : "–"}`, onclick: () => onPick(d) });
    })), h("span")));
    const sw = (c) => h("i", { class: "lucy-dot", "--series": c });
    const legend = h("div", { class: "lucy-legend" }, h("span", {}, sw(M.low === "bad" ? "var(--c-warm)" : "var(--c-cypress)"), `Lower than Your Usual`), h("span", {}, sw("var(--fg-tertiary)"), "Within It"), h("span", {}, sw(M.low === "bad" ? "var(--c-cypress)" : "var(--c-warm)"), "Higher"), h("span", {}, h("i", { class: "lucy-heat-none" }), "Not Measured"));
    return h("div", { class: "lucy-card grid-card" }, h("div", { class: "grid" }, head, lines), legend);
  }

  // ---------- Critical Power: the bests and the model over 1 min to 1 h, and each best against it ----------
  function cpChart(box, rows) {
    mount(box, (W, boxH) => {
      const H = Math.max(280, boxH || 0), AX = 20, RH = 64, GAP = 28, TOP = 24, PH = H - AX - RH - GAP - TOP;
      const cp = +rows[0].cp, wp = +rows[0].wp_kj * 1000, lx = (d) => (Math.log(d / 60) / Math.log(60)) * (W - 8) + 4;
      const pmax = Math.max(...rows.map((r) => +r.power_w)) * 1.06, pmin = Math.min(cp, ...rows.map((r) => +r.power_w)) - 16, y = (v) => TOP + (1 - (v - pmin) / (pmax - pmin)) * PH;
      const svg = s("svg", { width: W, height: H, class: "lucy-chart", role: "img", "aria-label": rows.map((r) => `${r.duration_s / 60} min ${r.power_w} W, model ${Math.round(r.model_w)} W`).join(", ") }, box), tip = tooltip(box);
      // the fitted window
      const id = "own-region-" + Math.random().toString(36).slice(2, 7), gr = s("linearGradient", { id, class: "lucy-chart-region", x1: 0, y1: 0, x2: 1, y2: 0 }, s("defs", {}, svg));
      gr.style.setProperty("--series", "var(--pulse)"); s("stop", { offset: 0 }, gr); s("stop", { offset: 1 }, gr);
      s("rect", { x: lx(180), y: 0, width: lx(1200) - lx(180), height: TOP + PH, fill: `url(#${id})` }, svg);
      s("rect", { x: lx(180), y: TOP + PH + GAP, width: lx(1200) - lx(180), height: RH, fill: `url(#${id})` }, svg);
      label(svg, lx(180) + lucyChart.region.labelInset, lucyChart.region.labelBaseline, "Fitted: 3–20 Min", "start", "lucy-chart-label is-region");
      label(svg, W, 11, `${Math.round(pmax / 1.06)} W`, "end");
      // CP: the floor the model flattens onto
      s("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crispY(y(cp)), y2: crispY(y(cp)) }, svg);
      label(svg, 4, y(cp) - 4, `CP ${Math.round(cp)} W`, "start");
      const model = []; for (let i = 0; i <= 60; i++) { const d = 60 * Math.pow(60, i / 60), v = cp + wp / d; if (y(v) >= TOP - 4) model.push([lx(d), y(v)]); }
      s("path", { class: "lucy-chart-line", d: roundedLinePath(model), style: "--series: var(--c-warm)" }, svg);
      for (const r of rows) {
        const inFit = r.in_fit === true || r.in_fit === "true";
        square(svg, lx(r.duration_s), y(r.power_w), 6, inFit ? "var(--pulse)" : "var(--fg-tertiary)");
      }
      s("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crispY(TOP + PH), y2: crispY(TOP + PH) }, svg);
      // each best against the model
      const y0 = TOP + PH + GAP, ext = Math.max(10, Math.ceil(Math.max(...rows.filter((r) => r.duration_s >= 120).map((r) => Math.abs(r.res_w))) / 5) * 5), yr = (v) => y0 + RH / 2 - (Math.max(-ext, Math.min(ext, v)) / ext) * (RH / 2);
      label(svg, 0, y0 - 8, "Best against the model (W)", "start");
      s("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crispY(yr(0)), y2: crispY(yr(0)) }, svg);
      label(svg, W, y0 - 8, `±${ext} W`, "end");
      for (const r of rows) {
        const x = lx(r.duration_s), a = yr(0), b = yr(r.res_w);
        s("rect", { x: x - 3, y: Math.min(a, b), width: 6, height: Math.max(1, Math.abs(b - a)), rx: 1, fill: r.res_w >= 0 ? "var(--c-cypress)" : "var(--c-rush)" }, svg);
      }
      for (const [d, t] of [[60, "1′"], [180, "3′"], [300, "5′"], [600, "10′"], [1200, "20′"], [1800, "30′"], [3600, "1 h"]]) label(svg, Math.max(8, Math.min(W - 12, lx(d))), H - 4, t);
      const cursor = s("line", { class: "lucy-chart-cursor", y1: 0, y2: y0 + RH, visibility: "hidden" }, svg);
      svg.addEventListener("pointermove", (e) => {
        const rc = svg.getBoundingClientRect(), mx = e.clientX - rc.left, r = rows.reduce((b, q) => (Math.abs(lx(q.duration_s) - mx) < Math.abs(lx(b.duration_s) - mx) ? q : b));
        cursor.setAttribute("x1", lx(r.duration_s)); cursor.setAttribute("x2", lx(r.duration_s)); cursor.setAttribute("visibility", "visible");
        tip.show(lx(r.duration_s), y(r.power_w), [[`${r.duration_s < 3600 ? Math.round(r.duration_s / 60) + " min" : "1 h"}`, r.in_fit === true || r.in_fit === "true" ? "In the fit" : "Outside it"], ["Your best", `${r.power_w} W`], ["The model", `${Math.round(r.model_w)} W`], ["Against it", `${L.signed(Math.round(r.res_w))} W`], ["Set", `${L.md(r.date)} · ${r.title}`]]);
      });
      svg.addEventListener("pointerleave", () => { cursor.setAttribute("visibility", "hidden"); tip.hide(); });
    });
  }

  // ---------- a scatter whose values are written as the page writes them (a clock time, not minutes) ----------
  // lucyDraw.scatter's form and measures; only the tooltip's words differ
  function scatter(box, { points, x: fx, y: fy, xName, yName, baseline, xLabels }) {
    mount(box, (W) => {
      const S = lucyChart.scatter, padT = lucyChart.plot.padTop, HEIGHT = 160, plotH = HEIGHT - padT - S.insetBottom;
      const xs = points.map((p) => p.x), ys = points.map((p) => p.y).concat(baseline == null ? [] : [baseline]);
      const xLo = Math.min(...xs), xr = Math.max(...xs) - xLo || 1, yLo = Math.min(...ys), yr = Math.max(...ys) - yLo || 1;
      const X = (v) => S.insetX + ((v - xLo) / xr) * (W - S.insetX * 2), Y = (v) => padT + (1 - (v - yLo) / yr) * plotH;
      const svg = s("svg", { class: "lucy-chart", width: W, height: HEIGHT + 20, role: "img", "aria-label": points.map((p) => `${fx(p.x)}, ${fy(p.y)}`).join("; ") }, box), tip = tooltip(box);
      if (baseline != null) s("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crispY(Y(baseline)), y2: crispY(Y(baseline)) }, svg);
      const cross = s("g", { visibility: "hidden", "pointer-events": "none" }, svg), ch = s("line", { class: "lucy-chart-crosshair", x1: 0, x2: W }, cross), cv = s("line", { class: "lucy-chart-crosshair", y1: padT, y2: HEIGHT }, cross);
      for (const p of points) s("rect", { x: X(p.x) - S.dotSize / 2, y: Y(p.y) - S.dotSize / 2, width: S.dotSize, height: S.dotSize, rx: S.dotRadius, fill: p.color || "var(--pulse)" }, svg);
      s("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crispY(HEIGHT), y2: crispY(HEIGHT) }, svg);
      label(svg, 0, lucyChart.plot.labelBaseline, fy(Math.max(...ys)), "start");
      (xLabels || []).forEach((l, i, all) => label(svg, all.length < 2 ? W / 2 : (i / (all.length - 1)) * W, HEIGHT + 16, l, i === 0 ? "start" : i === all.length - 1 ? "end" : "middle"));
      const show = (e) => {
        const rc = svg.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top, p = points.reduce((b, q) => ((X(q.x) - mx) ** 2 + (Y(q.y) - my) ** 2 < (X(b.x) - mx) ** 2 + (Y(b.y) - my) ** 2 ? q : b));
        ch.setAttribute("y1", Y(p.y)); ch.setAttribute("y2", Y(p.y)); cv.setAttribute("x1", X(p.x)); cv.setAttribute("x2", X(p.x)); cross.setAttribute("visibility", "visible");
        tip.show(X(p.x), Y(p.y), [[xName, fx(p.x)], [yName, fy(p.y)], ...(p.date ? [["Night to", L.wdm(p.date)]] : [])]);
      };
      svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
      svg.addEventListener("pointerleave", () => { cross.setAttribute("visibility", "hidden"); tip.hide(); });
    });
  }

  return { mount, tooltip, scatter, dayTimeline, weekGrid, whenYouTrain, sleepWindow, nightGrid, cpChart, METRIC };
})();
