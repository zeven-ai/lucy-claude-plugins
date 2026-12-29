// How a Lucy chart is drawn: SVG in real pixels, with the pointer's answer. A line with its fade is the
// area chart.
// The shapes and measures come from chart-shapes.js (load it first), the look from the lucy-chart-* classes
// of lucy.css. Use it as it is, or as the pattern for a chart it does not cover.
//
//   lucyDraw.line(box, { labels, series: [{ name, data, color?, dashed? }], unit, reference?, referenceLabel?, band? })
//     band: { a, b, cross?, color? } fills between the series `a` and `b` (their index): the whole way, or with
//     `cross` only where `b` runs above `a`. The story is then the gap: no series has a fade.
//   lucyDraw.bars(box, { labels, data, unit, name?, planned?, plannedName?, selected?, max?, color? })
//   lucyDraw.bars(box, { labels, series: [{ name, data, color? }], stacked?, regions?, unit, selected?, max? })
//     several series stand side by side in a band; with `stacked` they stand on each other.
//     regions: [{ from, to?, label, color, plain? }] names stretches of the bands (zones) in a row over the plot.
//   lucyDraw.combo(box, { labels, bars: { name, data, unit, color? }, line: { name, data, unit, color? } })
//     a line over bars. The line has a scale of its own: name both measures in the title or a legend.
//   lucyDraw.ring(box, { segments: [{ value, color, label?, tip? }], value?, label?, fill? })
//   lucyDraw.donut(box, { data: [{ label, value, color }], size?, value?, label?, unit? })
//   lucyDraw.pie(box, { data: [{ label, value, color }], size?, unit? })
//   lucyDraw.scatter(box, { points: [{ x, y, label?, color? }], xLabels?, xName?, unit?, xUnit?, baseline? })
//   lucyDraw.radar(box, { axes: [{ label, value, goal?, color?, tip?, note?, subs?: [{ label, pct }] }], onPick? })
//   lucyDraw.stages(box, { lanes: [{ key, label, color }], spans: [{ lane, from, to }], format?, name? })
//   lucyDraw.elevation(box, { samples: [{ d, e, g }], color?, height? })
//
//   lucyDraw.lanes(box, { slots, lanes, stretches?, ticks, tip, gap?, nameRows? })   measures over one time axis, each in a lane (at the file's end)
//   lucyDraw.legend([[colour, name], …])                                           a chart's legend, for under the chart
//
// `box` is an empty element; the chart takes its width and redraws when the width changes. A press on a
// phone does what the pointer does. Every value is also in the chart's aria-label.
// ---------- what every part shares ----------
// Whether a part stands on a desktop: what a `data-device` around it says (a phone shown on a desktop page),
// otherwise the window. Every part asks this, none asks the window itself.
const lucyOnDesktop = (el) => { const said = el.closest("[data-device]"); return said ? said.dataset.device === "desktop" : matchMedia("(min-width: 768px)").matches; };
function lucyHost(box) {
  if (box.__lucyEnd) box.__lucyEnd();
  const stop = new AbortController(), ends = [() => stop.abort()];
  let alive = true;
  box.__lucyEnd = () => { alive = false; ends.forEach((end) => end()); box.__lucyEnd = null; };
  return {
    signal: stop.signal,
    get alive() { return alive; },
    watch(fn) { if (typeof ResizeObserver !== "function") return; const seen = new ResizeObserver(() => requestAnimationFrame(() => { if (alive) fn(); })); seen.observe(box); ends.push(() => seen.disconnect()); },
    after(promise, fn) { promise.then(() => { if (alive) fn(); }); },
  };
}

// What is secondary stands under the pointer: an element with `data-tip` (a JSON list of [label, value]) shows
// it in the look's tooltip while the pointer is on it. One tip for the page; a part calls this once on its box.
let lucyTip = null;
function lucyTips(box, signal) {
  const span = (text) => { const n = document.createElement("span"); n.textContent = text; return n; };
  const hide = () => { if (lucyTip) lucyTip.hidden = true; };
  box.addEventListener("mouseover", (e) => {
    const at = e.target.closest ? e.target.closest("[data-tip]") : null;
    if (!lucyTip) { lucyTip = document.createElement("div"); lucyTip.className = "lucy-tooltip is-values lucy-table-tip"; lucyTip.setAttribute("role", "tooltip"); document.body.append(lucyTip); }
    if (!at || !box.contains(at)) { lucyTip.hidden = true; return; }
    lucyTip.replaceChildren(...JSON.parse(at.dataset.tip).flatMap(([label, value]) => [span(label), span(value)]));
    lucyTip.hidden = false;
    const cell = (at.closest("td") || at).getBoundingClientRect(), own = lucyTip.getBoundingClientRect();
    lucyTip.style.left = Math.max(8, Math.min(innerWidth - own.width - 8, cell.left)) + "px";
    lucyTip.style.top = (cell.bottom + own.height + 8 > innerHeight ? cell.top - own.height - 4 : cell.bottom + 4) + "px";
  }, { signal });
  box.addEventListener("mouseleave", hide, { signal });
  signal.addEventListener("abort", hide); // the tip goes with its part
  return hide;
}

const lucyDraw = (() => {
  const NS = "http://www.w3.org/2000/svg", HEIGHT = 160, LABELS = 20, TOP = 8;
  const el = (name, attrs, parent) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.append(n); return n; };
  let fades = 0;
  // a fade is a gradient of its own id; one serves every bar of a series
  // `over` ({ y1, y2 }, in the plot's units) lets the fade run over more than the shape it fills: a stacked bar
  function fade(svg, bar, color, over) {
    const id = "lucyfade" + ++fades;
    const span = over ? { gradientUnits: "userSpaceOnUse", x1: 0, y1: over.y1, x2: 0, y2: over.y2 } : { x1: 0, y1: 0, x2: 0, y2: 1 };
    const g = el("linearGradient", { id, class: "lucy-chart-fade" + (bar ? " is-bar" : ""), ...span }, el("defs", {}, svg));
    if (color) g.style.setProperty("--series", color);
    el("stop", { offset: 0 }, g); el("stop", { offset: 1 }, g);
    return "url(#" + id + ")";
  }
  // the hatch of what is planned and still open: a pattern of its own id; one serves every bar of a series
  function hatch(svg, color) {
    const id = "lucyhatch" + ++fades, step = lucyChart.bar.openHatchStep;
    const p = el("pattern", { id, class: "lucy-chart-hatch", width: step, height: step, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, el("defs", {}, svg));
    if (color) p.style.setProperty("--series", color);
    el("rect", { width: step, height: step }, p);
    // the line lies on the tile's edge, so half of its width shows
    el("line", { x1: 0, y1: 0, x2: 0, y2: step, "stroke-width": lucyChart.bar.openHatchLine * 2 }, p);
    return "url(#" + id + ")";
  }
  function tooltip(box) {
    const tip = document.createElement("div");
    tip.className = "lucy-tooltip is-values";
    tip.style.cssText = "position:absolute;display:none;pointer-events:none;transition:border-radius 150ms ease";
    box.append(tip);
    return tip;
  }
  // the focus dot on the point under the pointer: an element of the chart's box made after the tooltip, so
  // it stands over the drawing and over the tooltip
  function marker(box, color) { const m = document.createElement("span"); m.className = "lucy-chart-dot"; m.style.display = "none"; if (color) m.style.setProperty("--series", color); box.append(m); return m; }
  const mark = (m, x, y) => { m.style.display = ""; m.style.left = x + "px"; m.style.top = y + "px"; };
  // The tooltip docks as the library's Chart Inspector does: flush at the right of the line or the bar,
  // turned to the left where the chart ends, opening over the pointer; the side that abuts is square.
  // `at`: lineX (the line, or the bar's right edge), flipX (the bar's left edge), dockTop (the bar's top),
  // minY and maxY (the plot), all in px of the chart's box.
  function show(tip, box, e, at, rows) {
    tip.replaceChildren(...rows.flatMap(([label, value]) => { const a = document.createElement("span"), b = document.createElement("span"); a.textContent = label; b.textContent = value; return [a, b]; }));
    tip.style.display = "";
    const dock = inspectorDock({ ...at, mouseY: e.clientY - box.getBoundingClientRect().top, width: box.clientWidth, height: box.clientHeight, cardWidth: tip.offsetWidth, cardHeight: tip.offsetHeight });
    tip.style.left = dock.left + "px"; tip.style.top = dock.top + "px";
    for (const [corner, r] of Object.entries(inspectorCorners(lucyChart.tooltip.radius, dock.side, at.dockTop == null ? { top: false, bottom: false } : dock.free))) tip.style[corner] = r + "px";
  }
  // the pointer and a press show, the pointer's leaving hides; a press elsewhere hides what a press showed
  function answer(target, tip, onShow, onHide) {
    const hide = () => { tip.style.display = "none"; if (onHide) onHide(); };
    target.addEventListener("pointermove", onShow);
    target.addEventListener("pointerdown", onShow);
    target.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hide(); });
    document.addEventListener("pointerdown", (e) => { if (!target.contains(e.target)) hide(); });
  }
  function mount(box, draw) {
    box.style.position = "relative";
    let width = 0;
    const redraw = () => { if (box.clientWidth === width || !box.clientWidth) return; width = box.clientWidth; box.replaceChildren(); draw(width); };
    new ResizeObserver(redraw).observe(box);
    redraw();
  }

  // The value axis: one label inside the plot, at its top, the highest value with its unit ("548 TSS"). At the
  // right for a second scale. Never a column of ticks beside the plot.
  const peakLabel = (svg, value, unit, W) => {
    if (!Number.isFinite(value)) return;
    const text = el("text", { class: "lucy-chart-label", x: W == null ? 0 : W, y: lucyChart.plot.labelBaseline, "text-anchor": W == null ? "start" : "end" }, svg);
    text.textContent = (Math.round(value * 10) / 10).toLocaleString("en-US") + (unit ? " " + unit : "");
  };

  function line(box, { labels, series, unit, reference, referenceLabel, band }) {
    mount(box, (W) => {
      const max = Math.max(reference || 0, ...series.flatMap((s) => s.data)) * 1.1 || 1;
      const said = series.map((s) => s.name + ": " + s.data.map((v, i) => labels[i] + " " + v + " " + unit).join(", ")).join(". ");
      const svg = el("svg", { class: "lucy-chart", width: W, height: HEIGHT + LABELS, role: "img", "aria-label": said }, null); box.append(svg);
      const x = (i) => (labels.length < 2 ? W / 2 : (i / (labels.length - 1)) * W), y = (v) => TOP + (1 - v / max) * (HEIGHT - TOP);
      peakLabel(svg, Math.max(...series.flatMap((s) => s.data.filter((v) => v != null))), unit);
      if (reference != null) {
        el("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crispY(y(reference)), y2: crispY(y(reference)) }, svg);
        if (referenceLabel) el("text", { class: "lucy-chart-label", x: 0, y: y(reference) - 4, "text-anchor": "start" }, svg).textContent = referenceLabel;
      }
      // the band between two series lies under both lines
      if (band) {
        const points = (si) => series[si].data.map((v, i) => (v == null ? null : [x(i), y(v)]));
        (band.cross ? lineCrossRuns : lineGapRuns)(points(band.a), points(band.b)).forEach((d) => {
          const between = el("path", { class: "lucy-chart-between", d }, svg);
          between.style.setProperty("--series", band.color || series[band.b].color || seriesColor(band.b));
        });
      }
      series.forEach((s, si) => {
        const d = roundedLinePath(s.data.map((v, i) => [x(i), y(v)]));
        // only the main series has a fade, and none where the band between two lines is the story
        if (si === 0 && !band) el("path", { d: d + ` L${W},${HEIGHT} L0,${HEIGHT} Z`, fill: fade(svg, false, s.color) }, svg);
        const path = el("path", { class: "lucy-chart-line" + (s.dashed ? " is-dashed" : ""), d }, svg);
        if (s.color) path.style.setProperty("--series", s.color);
      });
      el("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crispY(HEIGHT), y2: crispY(HEIGHT) }, svg);
      labels.forEach((l, i) => (el("text", { class: "lucy-chart-label", x: x(i), y: HEIGHT + 16, "text-anchor": i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle" }, svg).textContent = l));
      // the line through the point under the pointer, under the dots
      const cursor = el("line", { class: "lucy-chart-cursor", y1: 0, y2: HEIGHT, visibility: "hidden" }, svg);
      const tip = tooltip(box), dots = series.map((s) => marker(box, s.color));
      answer(svg, tip, (e) => {
        const i = Math.max(0, Math.min(labels.length - 1, Math.round(((e.clientX - svg.getBoundingClientRect().left) / W) * (labels.length - 1))));
        dots.forEach((m, si) => mark(m, x(i), y(series[si].data[i])));
        cursor.setAttribute("x1", x(i)); cursor.setAttribute("x2", x(i)); cursor.setAttribute("visibility", "visible");
        show(tip, box, e, { lineX: x(i), maxY: HEIGHT }, series.map((s) => [series.length > 1 ? (labels[i] ? labels[i] + ", " : "") + s.name : labels[i], s.data[i] + " " + unit]));
      }, () => { cursor.setAttribute("visibility", "hidden"); dots.forEach((m) => (m.style.display = "none")); });
    });
  }

  // one bar: its fade, the colour that comes over it under the pointer, and its line, open at the foot
  function bar(g, fillPath, linePath, fill) {
    el("path", { d: fillPath, fill }, g);
    el("path", { class: "lucy-chart-bar-boost", d: fillPath }, g);
    el("path", { class: "lucy-chart-bar-line", d: linePath }, g);
  }
  // a group of marks in one series' colour
  function inSeries(parent, color) {
    const g = el("g", {}, parent);
    if (color) g.style.setProperty("--series", color);
    return g;
  }
  function bars(box, { labels, data, series, stacked, regions, unit, name, planned, plannedName, selected, max, color }) {
    mount(box, (W) => {
      // one series is a chart of its own bars; several stand side by side, or on each other (`stacked`)
      const all = (series || [{ name, data, color }]).map((s, si) => ({ ...s, color: s.color || (series ? seriesColor(si) : color) }));
      const n = labels.length, many = all.length > 1, B = lucyChart.bar, r = B.topRadius;
      const value = (s, i) => Math.max(0, s.data[i] || 0), sum = (i) => all.reduce((acc, s) => acc + value(s, i), 0);
      // one scale for what is compared: pass `max` when the chart switches between series
      const top = (max || Math.max(...labels.map((_, i) => (stacked ? sum(i) : Math.max(...all.map((s) => value(s, i))))), ...(planned || []))) * 1.1 || 1;
      // the wide gap where it sets things apart (bars that are compared, or a few bars), the narrow one else
      const gap = (many && !stacked) || planned || n <= B.wideUntil ? B.gapCompared : B.gap;
      const bands = barBands(W, n, gap, B.maxWidth, gap, stacked ? 1 : all.length, B.gap);
      // the regions' labels stand in a row of their own over the plot
      const head = regions ? lucyChart.region.labelRow : 0;
      const said = all.map((s) => (s.name ? s.name + ": " : "") + s.data.map((v, i) => labels[i] + " " + (v || 0) + " " + unit + (planned ? " of " + planned[i] + " " + unit + " planned" : "")).join(", ")).join(". ");
      const svg = el("svg", { class: "lucy-chart", width: W, height: head + HEIGHT + LABELS, role: "img", "aria-label": said }, null); box.append(svg);
      const plot = el("g", { transform: `translate(0,${head})` }, svg), tip = tooltip(box);
      if (!regions) peakLabel(svg, top / 1.1, unit);
      (regions || []).forEach((region) => {
        const [x0, x1] = barRegionSpan(bands.start, gap, W, region.from, region.to);
        if (x1 <= x0) return;
        const g = inSeries(plot, region.color);
        if (!region.plain) {
          const id = "lucyregion" + ++fades, tint = el("linearGradient", { id, class: "lucy-chart-region", x1: 0, y1: 0, x2: 1, y2: 0 }, el("defs", {}, g));
          el("stop", { offset: 0 }, tint); el("stop", { offset: 1 }, tint);
          el("rect", { x: x0, y: -head, width: x1 - x0, height: head + HEIGHT, fill: `url(#${id})` }, g);
        }
        el("text", { class: "lucy-chart-label is-region", x: x0 + lucyChart.region.labelInset, y: lucyChart.region.labelBaseline - head }, g).textContent = region.label;
      });
      const fills = all.map((s) => fade(svg, true, s.color));
      const open = planned && !many ? hatch(svg, all[0].color) : null;
      labels.forEach((label, i) => {
        const g = el("g", { class: "lucy-chart-band" + (i === selected ? " is-selected" : "") }, plot);
        el("rect", { x: bands.start(i), y: 0, width: bands.band, height: HEIGHT, fill: "transparent" }, g);
        let tallest = 0;
        if (stacked && many) {
          // one bar cut into rectangles: the fade runs once over the whole bar. Every fill first, every line after
          const heights = all.map((s) => (value(s, i) / top) * HEIGHT), over = stackedBarFade(heights, HEIGHT);
          const parts = stackedBarPaths(heights, bands.x(i), bands.bar, HEIGHT, r, B.stackGap);
          parts.forEach((p) => el("path", { d: p.fill, fill: fade(g, true, all[p.index].color, over) }, g));
          parts.forEach((p) => el("path", { class: "lucy-chart-bar-boost", d: p.fill }, inSeries(g, all[p.index].color)));
          parts.forEach((p) => el("path", { class: "lucy-chart-bar-line", d: p.line }, inSeries(g, all[p.index].color)));
          tallest = (sum(i) / top) * HEIGHT;
        } else {
          all.forEach((s, si) => {
            const x0 = bands.x(i, si), w = bands.bar, h = (value(s, i) / top) * HEIGHT, own = inSeries(g, s.color);
            // what is still open of the plan stands hatched on the bar of what was done; nothing where the plan is met
            const ph = open ? ((planned[i] || 0) / top) * HEIGHT : 0, rest = open ? openBarPath(x0, HEIGHT, w, h, ph, r) : null;
            if (rest) el("path", { d: rest, fill: open }, own);
            tallest = Math.max(tallest, ph);
            // a measured zero draws no bar: the baseline says it. Under an open part the bar's top is flat
            if (h > 0) bar(own, topRoundedRect(x0, HEIGHT - h, w, h, rest ? 0 : r), topRoundedRectOpen(x0, HEIGHT - h, w, h, rest ? 0 : r), fills[si]);
            tallest = Math.max(tallest, h);
          });
        }
        el("text", { class: "lucy-chart-label", x: bands.mid(i), y: HEIGHT + 16, "text-anchor": "middle" }, plot).textContent = label;
        const rows = planned && !many ? [[label + ", " + (name || "Done"), value(all[0], i) + " " + unit], [plannedName || "Planned", planned[i] + " " + unit]]
          : many ? [...(stacked ? [[label, sum(i) + " " + unit]] : []), ...all.map((s) => [stacked ? s.name : label + ", " + s.name, value(s, i) + " " + unit])]
          : [[label, value(all[0], i) + " " + unit]];
        // the tooltip docks at the band's bars: at the right of the last one, or turned over at the left of the first
        const slots = stacked && many ? 1 : all.length, topOf = (si) => head + HEIGHT - (stacked && many ? (sum(i) / top) * HEIGHT : Math.max((value(all[si], i) / top) * HEIGHT, planned && !many ? (planned[i] / top) * HEIGHT : 0));
        answer(g, tip, (e) => show(tip, box, e, { lineX: bands.x(i, slots - 1) + bands.bar, flipX: bands.x(i, 0), dockTop: { docked: topOf(slots - 1), flipped: topOf(0) }, maxY: head + HEIGHT }, rows));
      });
      el("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crispY(HEIGHT), y2: crispY(HEIGHT) }, plot);
    });
  }
  // a line over bars (Combo Chart). The bars stand on zero and reach the plot's edges; the line has a scale
  // of its own (comboLineY) and its points stand over the middle of the bars.
  function combo(box, { labels, bars: b, line: l }) {
    mount(box, (W) => {
      const n = labels.length, B = lucyChart.bar, r = B.topRadius, top = Math.max(...b.data) * 1.1 || 1;
      const bands = barBands(W, n, B.gap, B.maxWidth, 0), lineColor = l.color || seriesColor(6);
      const known = l.data.filter((v) => v != null), lo = Math.min(...known), hi = Math.max(...known);
      const y = (v) => comboLineY(v, lo, hi, TOP, HEIGHT - TOP);
      const said = [b, l].map((s) => s.name + ": " + s.data.map((v, i) => labels[i] + " " + v + " " + s.unit).join(", ")).join(". ");
      const svg = el("svg", { class: "lucy-chart", width: W, height: HEIGHT + LABELS, role: "img", "aria-label": said }, null); box.append(svg);
      if (b.color) svg.style.setProperty("--series", b.color);
      const fill = fade(svg, true, b.color), tip = tooltip(box);
      peakLabel(svg, Math.max(...b.data), b.unit); peakLabel(svg, hi, l.unit, W);
      const groups = labels.map((label, i) => {
        const g = el("g", { class: "lucy-chart-band" }, svg), h = (b.data[i] / top) * HEIGHT, x0 = bands.x(i), w = bands.bar;
        el("rect", { x: bands.start(i), y: 0, width: bands.band + B.gap, height: HEIGHT, fill: "transparent" }, g);
        if (h > 0) bar(g, topRoundedRect(x0, HEIGHT - h, w, h, r), topRoundedRectOpen(x0, HEIGHT - h, w, h, r), fill);
        if (label) el("text", { class: "lucy-chart-label", x: bands.mid(i), y: HEIGHT + 16, "text-anchor": "middle" }, svg).textContent = label;
        return g;
      });
      el("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crispY(HEIGHT), y2: crispY(HEIGHT) }, svg);
      const over = el("path", { class: "lucy-chart-line", d: roundedLinePath(l.data.flatMap((v, i) => (v == null ? [] : [[bands.mid(i), y(v)]]))), "pointer-events": "none" }, svg);
      over.style.setProperty("--series", lineColor);
      // two focus dots, as in a chart of several lines: the bar's top and the line's point
      const barDot = marker(box, b.color), dot = marker(box, lineColor);
      const cursor = el("line", { class: "lucy-chart-cursor", y1: 0, y2: HEIGHT, visibility: "hidden" }, svg);
      groups.forEach((g, i) => answer(g, tip, (e) => {
        const v = l.data[i], h = (b.data[i] / top) * HEIGHT;
        mark(barDot, bands.mid(i), HEIGHT - h);
        if (v == null) dot.style.display = "none"; else mark(dot, bands.mid(i), y(v));
        cursor.setAttribute("x1", bands.mid(i)); cursor.setAttribute("x2", bands.mid(i)); cursor.setAttribute("visibility", "visible");
        show(tip, box, e, { lineX: bands.mid(i), maxY: HEIGHT }, [[labels[i] || b.name, b.data[i] + " " + b.unit], ...(v == null ? [] : [[l.name, v + " " + l.unit]])]);
      }, () => { cursor.setAttribute("visibility", "hidden"); barDot.style.display = dot.style.display = "none"; }));
    });
  }
  // a ring of bands (Segment Ring): `box` becomes a lucy-ring; `value` and `label` stand in its centre,
  // `fill` (0 to 1) is how far the ring closes. A band with a label answers the pointer and a press.
  function ring(box, { segments, value, label, fill }) {
    const { box: S, radius: R, band, corner, gap, grow } = lucyChart.ring, c = S / 2;
    box.classList.add("lucy-ring");
    box.replaceChildren();
    const svg = el("svg", { viewBox: `0 0 ${S} ${S}`, role: "img", "aria-label": segments.filter((s) => s.label).map((s) => s.label + (s.tip ? " " + s.tip : "")).join(", ") }, null);
    box.append(svg);
    el("circle", { class: "is-track", cx: c, cy: c, r: R, "stroke-width": band }, svg);
    const tip = tooltip(box);
    tip.style.position = "";
    const spans = ringBandSpans(segments.map((s) => s.value), { r: R, gap, fill });
    segments.forEach((seg, i) => {
      const { a0, a1 } = spans[i];
      if (a1 - a0 <= 0.02) return;
      const whole = a1 - a0 >= FULL_TURN;
      const mark = whole ? el("circle", { cx: c, cy: c, r: R, fill: "none", stroke: seg.color, "stroke-width": band }, svg) : el("path", { d: arcBandPath(c, c, R, band, a0, a1, corner), fill: seg.color }, svg);
      if (!seg.label) return;
      const size = (w) => whole ? mark.setAttribute("stroke-width", w) : mark.setAttribute("d", arcBandPath(c, c, R, w, a0, a1, corner));
      answer(mark, tip, () => { size(band + grow); tip.replaceChildren(...[seg.label, seg.tip].filter(Boolean).map((t) => { const s = document.createElement("span"); s.textContent = t; return s; })); tip.style.display = ""; }, () => size(band));
    });
    if (value != null || label != null) {
      const centre = document.createElement("div");
      for (const text of [value, label]) { const s = document.createElement("span"); s.textContent = text == null ? "" : text; centre.append(s); }
      box.append(centre);
    }
  }
  // what stands under the pointer on a round chart: label and value, at the slice
  function sliceTip(tip, x, y, label, value) {
    tip.replaceChildren(...[label, value].map((t) => { const n = document.createElement("span"); n.textContent = t; return n; }));
    tip.style.display = ""; tip.style.left = x + "px"; tip.style.top = y + "px"; tip.style.transform = "translate(-50%, -50%)";
  }
  // a donut (Donut Chart): slices with a gap, `value` and `label` in its centre. A slice grows under the pointer.
  function donut(box, { data, size = 160, value, label, unit = "" }) {
    const P = lucyChart.pie, t = Math.round(size * P.donutThickness), c = size / 2, r = c - t / 2 - P.donutEdge, gap = (P.donutGapDeg * Math.PI) / 180;
    box.style.cssText += ";position:relative;display:inline-block;width:" + size + "px;height:" + size + "px";
    box.replaceChildren();
    const svg = el("svg", { class: "lucy-chart", width: size, height: size, viewBox: `0 0 ${size} ${size}`, role: "img", "aria-label": data.map((d) => d.label + " " + d.value + unit).join(", ") }, null); box.append(svg);
    const tip = tooltip(box), angles = sliceAngles(data);
    data.forEach((d, i) => {
      if (angles[i].a1 - angles[i].a0 <= 0) return;
      const { a0, a1 } = gappedSpan(angles[i].a0, angles[i].a1, gap, P.donutGapShare), shape = (w) => donutSegPath(c, c, r, w, a0, a1, P.corner);
      const path = el("path", { d: shape(t), fill: d.color || "var(--pulse)" }, svg);
      const [tx, ty] = polar(c, c, r, (angles[i].a0 + angles[i].a1) / 2);
      answer(path, tip, () => { path.setAttribute("d", shape(t + P.donutHoverGrow)); sliceTip(tip, tx, ty, d.label, d.value + unit); }, () => path.setAttribute("d", shape(t)));
    });
    const K = P.center;
    if (value != null) el("text", { class: "lucy-chart-value", x: c, y: label != null ? c - K.valueLift : c + 1, "text-anchor": "middle", "dominant-baseline": "middle" }, svg).textContent = value;
    if (label != null) el("text", { class: "lucy-chart-note", x: c, y: c + (value != null ? K.labelDrop : 1), "text-anchor": "middle", "dominant-baseline": "middle" }, svg).textContent = label;
  }
  // a pie (Pie Chart): whole slices with a line of the ground between them. A slice steps out under the pointer.
  function pie(box, { data, size = 160, unit = "" }) {
    const P = lucyChart.pie, c = size / 2, r = c - P.hoverOffset * 2, grow = (r + P.hoverOffset) / r;
    box.style.cssText += ";position:relative;display:inline-block;width:" + size + "px;height:" + size + "px";
    box.replaceChildren();
    const svg = el("svg", { class: "lucy-chart", width: size, height: size, viewBox: `0 0 ${size} ${size}`, role: "img", "aria-label": data.map((d) => d.label + " " + d.value + unit).join(", ") }, null); box.append(svg);
    const tip = tooltip(box);
    sliceAngles(data).forEach(({ a0, a1 }, i) => {
      if (a1 - a0 <= 0) return;
      const d = data[i], mid = (a0 + a1) / 2;
      const path = el("path", { class: "lucy-chart-slice", d: pieSegPath(c, c, r, a0, a1, P.corner), fill: d.color || "var(--pulse)", "stroke-width": P.separatorWidth }, svg);
      path.style.transformOrigin = c + "px " + c + "px";
      const [tx, ty] = polar(c, c, r * 0.6, mid);
      answer(path, tip, () => { path.style.transform = `translate(${Math.cos(mid) * P.hoverOffset}px, ${Math.sin(mid) * P.hoverOffset}px) scale(${grow})`; sliceTip(tip, tx, ty, d.label, d.value + unit); }, () => (path.style.transform = ""));
    });
  }
  // points in two measures (Scatter Chart). Under the pointer: a dotted cross through the nearest point.
  function scatter(box, { points, xLabels, xName = "Time", unit = "", xUnit = "", baseline }) {
    mount(box, (W) => {
      const S = lucyChart.scatter, padT = lucyChart.plot.padTop, plotH = HEIGHT - padT - S.insetBottom;
      const xs = points.map((p) => p.x), ys = points.map((p) => p.y).concat(baseline == null ? [] : [baseline]);
      const xLo = Math.min(...xs), xr = Math.max(...xs) - xLo || 1, yLo = Math.min(...ys), yr = Math.max(...ys) - yLo || 1;
      const X = (v) => S.insetX + ((v - xLo) / xr) * (W - S.insetX * 2), Y = (v) => padT + (1 - (v - yLo) / yr) * plotH;
      const svg = el("svg", { class: "lucy-chart", width: W, height: HEIGHT + (xLabels ? LABELS : 0), role: "img", "aria-label": points.map((p) => (p.label ? p.label + ": " : "") + p.x + xUnit + ", " + p.y + unit).join("; ") }, null); box.append(svg);
      if (baseline != null) el("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crispY(Y(baseline)), y2: crispY(Y(baseline)) }, svg);
      const cross = el("g", { visibility: "hidden", "pointer-events": "none" }, svg), h = el("line", { class: "lucy-chart-crosshair", x1: 0, x2: W }, cross), v = el("line", { class: "lucy-chart-crosshair", y1: padT, y2: HEIGHT }, cross);
      for (const p of points) el("rect", { x: X(p.x) - S.dotSize / 2, y: Y(p.y) - S.dotSize / 2, width: S.dotSize, height: S.dotSize, rx: S.dotRadius, fill: p.color || "var(--pulse)" }, svg);
      el("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crispY(HEIGHT), y2: crispY(HEIGHT) }, svg);
      (xLabels || []).forEach((l, i, all) => (el("text", { class: "lucy-chart-label", x: all.length < 2 ? W / 2 : (i / (all.length - 1)) * W, y: HEIGHT + 16, "text-anchor": i === 0 ? "start" : i === all.length - 1 ? "end" : "middle" }, svg).textContent = l));
      const tip = tooltip(box);
      answer(svg, tip, (e) => {
        const rect = svg.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const p = points.reduce((best, q) => ((X(q.x) - mx) ** 2 + (Y(q.y) - my) ** 2 < (X(best.x) - mx) ** 2 + (Y(best.y) - my) ** 2 ? q : best));
        h.setAttribute("y1", Y(p.y)); h.setAttribute("y2", Y(p.y)); v.setAttribute("x1", X(p.x)); v.setAttribute("x2", X(p.x)); cross.setAttribute("visibility", "visible");
        show(tip, box, e, { lineX: X(p.x), maxY: HEIGHT }, [[xName, p.x + xUnit], [p.label || "Value", p.y + unit]]);
      }, () => cross.setAttribute("visibility", "hidden"));
    });
  }
  // several measures of one thing at once (Signature Radar): an axis per measure from the centre, 0 to 100.
  // `value` is where it stands, `goal` where it should (a dotted line). The tooltip follows the pointer: its
  // first row is the axis' name and `tip` ("5.42 of 5.75 W/kg"), its second `note` ("VO2 Max 5 min · 80 %").
  // `subs` are the measures an axis is made of ([{ label, pct }], pct 0 to 100): over its area the axis opens
  // into a fan with a blade for each, and the tooltip's second row names the blade under the pointer.
  // A press picks an axis and keeps it open, a second press lets it go; `onPick(axis or null)` hears of it.
  function radar(box, { axes, onPick }) {
    const n = axes.length, R = RADAR, c = R.center, k = R.radius / 100, id = "lucyradar" + ++fades, col = (a) => a.color || "var(--pulse)";
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, sec = (t) => (still ? 0 : t) + "s", M = R.fanMotion;
    box.classList.add("lucy-radar"); box.replaceChildren();
    const values = axes.map((a) => a.value), pct = (v) => (v / R.view) * 100 + "%", at = (i, r) => radarPoint(c, c, r, radarAngle(i, n));
    // the wash of colour behind the shape
    const glow = el("svg", { viewBox: `0 0 ${R.view} ${R.view}`, class: "lucy-radar-glow", "aria-hidden": "true" }, null); box.append(glow);
    el("feGaussianBlur", { stdDeviation: R.glowBlur }, el("filter", { id: id + "g", x: "-75%", y: "-75%", width: "250%", height: "250%" }, el("defs", {}, glow)));
    const washed = el("g", { filter: `url(#${id}g)` }, glow);
    axes.forEach((a, i) => el("polygon", { points: radarWedge(values, i), fill: col(a) }, washed));
    const svg = el("svg", { viewBox: `0 0 ${R.view} ${R.view}`, class: "lucy-chart", role: "img", "aria-label": axes.map((a) => a.label + " " + a.value + (a.goal != null ? " of " + a.goal : "")).join(", ") }, null); box.append(svg);
    svg.style.cssText = "position:relative;height:100%";
    const defs = el("defs", {}, svg);
    const gradient = (key, fill) => axes.forEach((a, i) => {
      const g = el("radialGradient", { id: id + key + i, gradientUnits: "userSpaceOnUse", cx: c, cy: c, r: R.radius }, defs);
      el("stop", { offset: 0, "stop-color": col(a), "stop-opacity": fill.inner }, g); el("stop", { offset: 1, "stop-color": col(a), "stop-opacity": fill.outer }, g);
    });
    gradient("w", R.wedgeFill); gradient("e", R.emphasisFill);
    for (const r of radarRings(n)) el("polygon", { class: "lucy-radar-grid", points: r }, svg);
    axes.forEach((a, i) => { const [x, y] = at(i, R.radius); el("line", { class: "lucy-radar-grid", x1: c, y1: c, x2: x, y2: y }, svg); });

    // what is under the pointer (and whether it is an axis' area, which opens its fan), which blade, which axis is picked
    let hover = null, blade = null, picked = -1, pointer = null;
    const fans = axes.map((a, i) => (a.subs && a.subs.length ? radarFan(values, i, a.subs.map((s) => s.ratio != null ? s.ratio : s.pct / Math.max(...a.subs.map((o) => o.pct), 1))) : null));
    const open = (i) => !!fans[i] && (picked === i || (hover && hover.area && hover.i === i));
    const pick = (i) => { picked = picked === i ? -1 : i; if (onPick) onPick(picked < 0 ? null : axes[picked]); render(); };
    const over = (target, i, area) => {
      target.addEventListener("pointerenter", (e) => { hover = { i, area }; blade = null; track(e); render(); });
      target.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hover = null; blade = null; render(); } });
      target.addEventListener("click", () => pick(i));
    };

    // each sector's own fill; it makes way when the sector's fan is open
    const wedges = axes.map((a, i) => { const w = el("polygon", { class: "lucy-radar-area", points: radarWedge(values, i), fill: `url(#${id}w${i})` }, svg); w.style.transition = `opacity ${sec(R.wedgeFade)}`; if (!fans[i]) over(w, i, true); return w; });
    if (axes.some((a) => a.goal != null)) el("polygon", { class: "lucy-radar-goal", points: radarPolygon(axes.map((a) => (a.goal == null ? a.value : a.goal)), n), "stroke-dasharray": R.goalDash, "stroke-opacity": R.goalOpacity }, svg);
    // the shape's edge, in each axis' colour; an axis with a fan draws its edge as its blades' outer edges
    axes.forEach((a, i) => {
      if (fans[i]) return;
      const [x1, y1] = at(i, a.value * k), [x2, y2] = at((i + 1) % n, axes[(i + 1) % n].value * k);
      el("line", { class: "lucy-chart-line", x1, y1, x2, y2 }, svg).style.setProperty("--series", col(a));
    });
    // the stronger fill of the axis under the pointer and of the picked one
    const strong = axes.map((a, i) => { const p = el("polygon", { class: "lucy-radar-fan", points: radarWedge(values, i), fill: `url(#${id}e${i})`, stroke: col(a), visibility: "hidden" }, svg); return p; });
    // the fans: a blade is its closed triangle scaled from the centre, so it grows out of the shape's edge
    const blades = fans.map((fan, i) => fan && fan.map((b, j) => {
      const scale = b.rMax / Math.max(...b.collapsed.split(" ").slice(1).map((p) => { const [x, y] = p.split(",").map(Number); return Math.hypot(x - c, y - c); }));
      const grow = `transform ${sec(M.duration)} cubic-bezier(${M.ease.join(",")})`, shape = el("polygon", { class: "lucy-radar-fan", points: b.collapsed, fill: col(axes[i]), stroke: col(axes[i]), opacity: 0 }, svg);
      const edge = el("line", { class: "lucy-chart-line", x1: b.lineCollapsed.x1, y1: b.lineCollapsed.y1, x2: b.lineCollapsed.x2, y2: b.lineCollapsed.y2 }, svg);
      edge.style.setProperty("--series", col(axes[i]));
      for (const part of [shape, edge]) { part.style.transformOrigin = `${c}px ${c}px`; part.style.pointerEvents = "none"; }
      return { shape, edge, scale, grow, delay: j * M.stagger };
    }));
    fans.forEach((fan, i) => { if (fan) over(el("polygon", { class: "lucy-radar-area", points: radarFanHit(values, i, fan), fill: "transparent" }, svg), i, true); });

    const dots = [], chips = [];
    axes.forEach((a, i) => {
      const [x, y] = at(i, a.value * k), [lx, ly] = radarLabelAnchor(i, n, a.goal == null ? a.value : a.goal);
      const dot = document.createElement("span"); dot.className = "lucy-radar-dot"; dot.style.cssText = `left:${pct(x)};top:${pct(y)};transform:translate(-50%,-50%)`;
      const mark = document.createElement("span"); mark.className = "lucy-dot is-ringed"; mark.style.setProperty("--series", col(a)); dot.append(mark);
      const chip = document.createElement("button"); chip.type = "button"; chip.className = "lucy-radar-label"; chip.style.cssText = `left:${pct(lx)};top:${pct(ly)};transform:${radarLabelTransform(i, n)}`;
      const word = document.createElement("span"); word.textContent = a.label; word.style.color = col(a); chip.append(word);
      box.append(dot, chip); dots.push(mark); chips.push(chip);
      over(dot, i, false); over(chip, i, false);
    });

    // the tooltip: beside the pointer, turned over where the window ends
    const tip = document.createElement("div"); tip.className = "lucy-radar-tip"; tip.style.display = "none"; box.append(tip);
    const row = (...cells) => { const r = document.createElement("div"); r.className = "lucy-radar-tip-row"; r.append(...cells); return r; };
    const cell = (cls, text) => { const s = document.createElement("span"); s.className = cls; if (text != null) s.textContent = text; return s; };
    function track(e) {
      const rect = box.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top, toLeft: innerWidth - e.clientX < R.tipRoom.x, toTop: innerHeight - e.clientY < R.tipRoom.y };
      const count = hover && hover.area && fans[hover.i] ? fans[hover.i].length : 0;
      blade = count ? radarBladeAt((pointer.x / rect.width) * R.view, (pointer.y / rect.height) * R.view, hover.i, n, count) : null;
    }
    box.addEventListener("pointermove", (e) => { track(e); render(); });
    box.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hover = null; blade = null; pointer = null; render(); } });
    document.addEventListener("pointerdown", (e) => { if (!box.contains(e.target) && hover) { hover = null; blade = null; render(); } });

    function render() {
      axes.forEach((a, i) => {
        const fanned = open(i), on = (hover && hover.i === i) || picked === i;
        wedges[i].style.opacity = fanned ? 0 : 1;
        strong[i].setAttribute("visibility", on && !fanned ? "visible" : "hidden");
        dots[i].style.transform = on ? `scale(${R.dotGrow})` : "";
        const mark = picked === i ? radarLabelPickedStyle(col(a)) : { borderColor: "", background: "" };
        chips[i].style.borderColor = mark.borderColor; chips[i].style.background = mark.background;
        chips[i].setAttribute("aria-pressed", String(picked === i));
        if (!blades[i]) return;
        const hovered = hover && hover.area && hover.i === i;
        blades[i].forEach((b, j) => {
          const was = b.open; b.open = fanned;
          const hot = fanned && ((hovered && blade === j) || (picked === i && blade == null)), wait = fanned && !was ? sec(b.delay) : "0s";
          b.shape.style.transition = `${b.grow} ${wait}, opacity ${sec(fanned ? M.fadeIn : M.fadeOut)} ${wait}, fill-opacity ${sec(M.tone)}, stroke-opacity ${sec(M.tone)}`;
          b.edge.style.transition = `${b.grow} ${wait}`;
          b.shape.style.transform = b.edge.style.transform = fanned ? `scale(${b.scale})` : "";
          // the line is as wide open as closed: the blade's scale is taken out of it
          b.shape.style.strokeWidth = b.edge.style.strokeWidth = fanned ? `calc(var(--chart-line) / ${b.scale})` : "";
          b.shape.style.opacity = fanned ? 1 : 0;
          b.shape.style.fillOpacity = hot ? R.fan.fill.hot : picked === i ? R.fan.fill.picked : R.fan.fill.rest;
          b.shape.style.strokeOpacity = hot || picked === i ? R.fan.stroke.strong : R.fan.stroke.rest;
        });
      });
      if (!hover) { tip.style.display = "none"; return; }
      const a = axes[hover.i], sub = open(hover.i) && blade != null ? a.subs[blade] : null;
      const axis = cell("lucy-radar-tip-axis", a.label); axis.style.color = col(a);
      const dot = cell("lucy-radar-tip-dot"); dot.style.background = col(a); axis.prepend(dot);
      const rows = [row(axis, cell("lucy-radar-tip-value", a.tip || a.value + (a.goal != null ? " of " + a.goal : "")))];
      const [measure, amount] = sub ? [sub.label, sub.pct + " %"] : a.note ? radarTipParts(a.note) : [null, null];
      if (measure) rows.push(row(...[cell("lucy-radar-tip-measure", measure), amount && cell("lucy-radar-tip-measure", amount)].filter(Boolean)));
      tip.replaceChildren(...rows); tip.style.display = "";
      // before the pointer has moved (a press, the keyboard): at the value's dot
      const [vx, vy] = at(hover.i, a.value * k), p = pointer || { x: (vx / R.view) * box.clientWidth, y: (vy / R.view) * box.clientHeight, toLeft: vx / R.view > 0.82, toTop: vy / R.view > 0.85 };
      tip.style.left = p.x + "px"; tip.style.top = p.y + "px"; tip.style.transform = radarTipTransform(p.toLeft, p.toTop);
    }
    render();
  }
  // what happened when, in lanes (Stage Timeline): a night's sleep stages, a day's zones. `lanes` are
  // [{ key, label, color }] from top to foot, `spans` [{ lane, from, to }] in any unit, `format` writes a tick.
  function stages(box, { lanes, spans, format = String, name = "Time" }) {
    mount(box, (W) => {
      const S = STAGE, left = S.labelWidth, w = Math.max(S.minWidth, W - left), laneH = stageLaneHeight(S.height, lanes.length), [lo, hi] = stageDomain(spans), plot = { lo, hi, plotWidth: w, left, laneHeight: laneH };
      const svg = el("svg", { class: "lucy-chart", width: W, height: S.height + S.axisHeight, role: "img", "aria-label": spans.map((s) => s.lane + " " + format(s.from) + " to " + format(s.to)).join(", ") }, null); box.append(svg);
      lanes.slice(1).forEach((_, i) => el("line", { class: "lucy-chart-axis", x1: left, x2: left + w, y1: stageLaneLineY(i, laneH), y2: stageLaneLineY(i, laneH) }, svg));
      lanes.forEach((l, i) => { if (l.label != null) el("text", { class: "lucy-chart-label", x: 0, y: stageLabelY(i, laneH) }, svg).textContent = l.label; });
      const tip = tooltip(box);
      for (const s of spans) {
        const li = lanes.findIndex((l) => l.key === s.lane);
        if (li < 0) continue;
        const b = stageBlock(s.from, s.to, li, plot), rect = el("rect", { x: b.x, y: b.y, width: b.width, height: b.height, rx: b.rx, fill: lanes[li].color }, svg);
        answer(rect, tip, (e) => show(tip, box, e, { lineX: e.clientX - box.getBoundingClientRect().left, maxY: S.height }, [[name, format(s.from) + " to " + format(s.to)], [lanes[li].label == null ? lanes[li].key : lanes[li].label, ""]]));
      }
      for (const t of stageTicks(S.ticks, plot)) el("text", { class: "lucy-chart-label", x: t.x, y: S.height + S.tickBaseline, "text-anchor": t.anchor }, svg).textContent = format(t.value);
    });
  }
  // a route's height over its distance (Elevation Profile). `samples` are [{ d (km), e (m), g (grade in %) }].
  // As it comes every stretch has the colour of its grade; with `color` it is one colour with a fade.
  function elevation(box, { samples, color, height = ELEVATION.height }) {
    mount(box, (W) => {
      const E = ELEVATION, top = E.padTop, es = samples.map((s) => s.e), totalM = samples[samples.length - 1].d * 1000, base = top + height;
      const f = { left: 0, top, width: W, height, totalM, eMin: Math.min(...es), eMax: Math.max(...es) }, id = "lucyelev" + ++fades;
      const svg = el("svg", { class: "lucy-chart", width: W, height: top + height + E.padBottom, role: "img", "aria-label": "Elevation over " + samples[samples.length - 1].d + " km, from " + f.eMin + " to " + f.eMax + " m" }, null); box.append(svg);
      const defs = el("defs", {}, svg);
      if (color) {
        const g = el("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        el("stop", { offset: 0, "stop-color": color, "stop-opacity": E.monoFill.top }, g); el("stop", { offset: 1, "stop-color": color, "stop-opacity": E.monoFill.foot }, g);
        el("path", { d: elevationAreaPath(samples, f), fill: `url(#${id})` }, svg);
        el("path", { class: "lucy-chart-line", d: elevationLinePath(samples, f), "stroke-opacity": E.trace.mono }, svg).style.setProperty("--series", color);
        return;
      }
      const M = chartElevMapStyle, night = !!box.closest(".dark"), buckets = elevationBuckets(samples, samples.map((s) => s.d * 1000), f);
      el("path", { d: elevationBucketAreaPath(buckets, base) }, el("clipPath", { id: id + "c" }, defs));
      const grades = el("linearGradient", { id: id + "h", x1: 0, y1: 0, x2: W, y2: 0, gradientUnits: "userSpaceOnUse" }, defs);
      for (const st of elevationGradeStops(buckets, f)) el("stop", { offset: st.offset, "stop-color": st.color }, grades);
      // the ground's colour over the fill, more of it towards the foot
      const over = el("linearGradient", { id: id + "o", x1: 0, y1: top, x2: 0, y2: base, gradientUnits: "userSpaceOnUse" }, defs), a0 = night ? M.nightOverlayTopAlpha : M.dayOverlayTopAlpha, a1 = night ? M.nightOverlayBottomAlpha : M.dayOverlayBottomAlpha;
      for (const [offset, alpha] of [[0, a0], [0.5, a0], [1, a1]]) el("stop", { offset, "stop-color": "var(--bg-surface)", "stop-opacity": alpha }, over);
      const body = el("g", { "clip-path": `url(#${id}c)` }, svg);
      el("rect", { x: 0, y: top, width: W, height, fill: `url(#${id}h)` }, body); el("rect", { x: 0, y: top, width: W, height, fill: `url(#${id}o)` }, body);
      const trace = el("g", {}, svg);
      if (!night) trace.style.mixBlendMode = "multiply";
      buckets.forEach((b, i) => { if (i) el("line", { x1: buckets[i - 1].cx, y1: buckets[i - 1].ey, x2: b.cx, y2: b.ey, stroke: elevGradeColor(b.g), "stroke-width": M.traceWidth, "stroke-linecap": "round" }, trace); });
    });
  }
  return { line, bars, combo, ring, donut, pie, scatter, radar, stages, elevation };
})();

// ---------- lucyDraw.lanes ----------
// Several measures over one time axis, each a line in a lane of its own, with one pointer through all of
// them. Use it for a night's HRV, resting heart rate and sleep, and for one line against a range (a weight
// against its target).
//
//   slots      [{ t }]: where each value stands on the time axis, t from 0 to 1
//   lanes      [{ name, unit, values, lo?, hi?, bad?, off?, fmt, color? }]: an entry per slot, null where nothing was
//              measured (the line stops there). lo, hi: the range the value is measured against (the person's
//              own normal, a target), drawn as a quiet hatched band. zero: true for a lane that holds a
//              balance (form): a line marks zero. bad: the side of the range that counts
//              as outside, "below" or "above": there the line and the room to the range's edge are Warm.
//              off: per slot, true where the data counts the value as outside. fmt(v): the value as words.
//              color: the line's colour; without it a lane with a range is Pulse and the others take
//              Pulse, Warm, Cypress in turn. Never give a line the neutral colour
//   stretches  [{ a, b, label, color }]: a named stretch of the time axis (a note, a block, a race day), a and b
//              from 0 to 1. Its name stands at its start, over the lanes. color: one of the nine colours
//   ticks      [{ t, label }]: the labels of the time axis. The last one is the last day of the data
//   tip(i)     [[label, value], …]: what stands under the pointer for slot i
//   gap        how far apart (in t) two values may stand and still be joined
//   nameRows   the rows of stretch names the fullest pick needs, where the chart follows a pick (see SKILL.md)
// The legend is not part of it: put lucyDraw.legend(…) under the chart, at its left.
(() => {
  const LANE_COLOURS = ["var(--pulse)", "var(--c-warm)", "var(--c-cypress)", "var(--c-lime)", "var(--c-lavander)"];
  const CORNER = 4, BEND = 24; // px: a band's four corners, and the bends of its edges (wide, so a range that moves by small steps reads as one calm ribbon)
  const NS = "http://www.w3.org/2000/svg";
  const svg = (name, attrs, parent) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.append(n); return n; };
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const swatch = (color) => { const dot = make("i", "lucy-dot"); dot.style.setProperty("--series", color); return dot; };
  // the chart's legend: one row of entries under the plot, at its left, on every chart. entries: [[colour, name]]
  const legend = (entries) => { const row = make("div", "lucy-legend"); for (const [color, name] of entries) { const entry = make("span"); entry.append(swatch(color), name); row.append(entry); } return row; };

  let clips = 0; // ids of the clip paths, one per lane that is drawn
  function lanesChart(box, { slots, lanes, stretches, ticks, tip, gap = Infinity, nameRows = 1 }) {
    const host = lucyHost(box);
    let width = 0;
    const draw = (W) => {
      box.replaceChildren();
      box.classList.add("lucy-lanes"); // the classes the builder gave the box stay
      const x = (i) => slots[i].t * W, LH = lucyOnDesktop(box) ? 88 : 72, PAD = lucyChart.plot.padTop;

      // The stretches' names, each at its stretch, in as many rows as they need to stand clear of each other:
      // no name is cut and none is left out. `nameRows` keeps room for that many rows at least, so a chart that
      // follows a pick (a period) is equally high for every pick. The room is there whenever stretches are given.
      const names = make("div"); names.style.position = "relative"; box.append(names);
      const ends = [];
      const placed = [...(stretches || [])].sort((p, q) => p.a - q.a).map((s) => {
        const left = s.a * W, w = Math.max(2, (s.b - s.a) * W), name = make("span", "lucy-chart-label lucy-stretch-name", s.label);
        name.style.setProperty("--series", s.color); names.append(name);
        const inset = Math.min(lucyChart.region.labelInset, w / 2), at = Math.max(0, Math.min(left + inset, W - name.offsetWidth));
        let row = ends.findIndex((end) => end + 8 <= at); if (row < 0) row = ends.length;
        ends[row] = at + name.offsetWidth;
        name.style.left = at + "px"; name.style.top = 4 + row * 16 + "px";
        return { s, left, w };
      });
      names.style.height = (stretches ? 8 + Math.max(ends.length, nameRows, 1) * 16 : 0) + "px";

      // A lane's colour: its own (`color`), else Pulse where it has a range (Warm there says "outside"), else
      // the next of the colours that tell measures apart.
      let free = 0;
      const drawn = lanes.map((L) => {
        // the lane's head: its name, and at the row's end the top of its scale (the y axis stands at the right,
        // on the name's line, so a lane needs no room of its own for it)
        const head = make("div", "lucy-lane-head"), scale = make("span", "lucy-chart-label");
        head.append(make("span", "lucy-label", L.name), scale); box.append(head);
        const all = [...L.values, ...(L.lo || []), ...(L.hi || [])].filter((v) => v != null);
        let lo = all.length ? Math.min(...all) : 0, hi = all.length ? Math.max(...all) : 1; if (hi === lo) { lo -= 1; hi += 1; }
        const H = LH, y = (v) => PAD + (1 - (v - lo) / (hi - lo)) * (LH - PAD * 2);
        const s = svg("svg", { class: "lucy-chart", width: W, height: H, role: "img", "aria-label": L.name }, box);
        const ink = L.color || (L.lo || L.hi ? null : LANE_COLOURS[free++ % LANE_COLOURS.length]);
        if (ink) s.style.setProperty("--series", ink);
        // the scale's top, as the plot has it (a range may reach higher than the line); nothing where nothing was measured
        scale.textContent = all.length ? L.fmt(hi) + " " + L.unit : "";
        // a lane without a measurement keeps its room and says so, so the chart is equally high for every pick
        if (!all.length) svg("text", { class: "lucy-chart-label", x: 0, y: H / 2 + 4 }, s).textContent = L.none || "Not recorded";
        const at = (list) => list.map((v, i) => (v == null ? null : [x(i), y(v)]));
        // the range: one soft band from its first day to its last. It is a reference, so it also runs over a
        // night without a value.
        const upper = L.hi ? at(L.hi).filter(Boolean) : [], lower = L.lo ? at(L.lo).filter(Boolean) : [];
        const edgePath = (edge) => roundedLinePath(edge, BEND);
        if (lower.length > 1) {
          // the band: its two edges with their bends, four small corners at its ends, filled with the
          // library's hatch at half its strength. It is ground, never a series.
          const n = upper.length, ends = new Set([0, n - 1, n, n + lower.length - 1]), id = "lane-range-" + ++clips;
          const step = lucyChart.bar.openHatchStep, tile = svg("pattern", { id, class: "lucy-chart-hatch", width: step, height: step, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)", style: "--series:var(--fg-quaternary);--chart-bar-open-line:.16;--chart-bar-open-ground:.04" }, svg("defs", {}, s));
          svg("rect", { width: step, height: step }, tile); svg("line", { x1: 0, y1: 0, x2: 0, y2: step, "stroke-width": lucyChart.bar.openHatchLine * 2 }, tile);
          svg("path", { d: roundedLoop([...upper, ...lower.slice().reverse()], (i) => (ends.has(i) ? CORNER : BEND)), fill: `url(#${id})` }, s);
        }
        // a lane that holds a balance (form) says where zero is
        if (L.zero && all.length && lo < 0 && hi > 0) svg("line", { class: "lucy-chart-reference", x1: 0, x2: W, y1: crispY(y(0)), y2: crispY(y(0)) }, s);
        // the line ends where nothing was measured
        const lines = runs(L.values.flatMap((v, i) => [...(i && slots[i].t - slots[i - 1].t > gap ? [null] : []), v == null ? null : [x(i), y(v)]]));
        const dot = (run, parent) => svg("rect", { x: run[0][0] - 2, y: run[0][1] - 2, width: 4, height: 4, rx: 1, fill: "var(--series, var(--pulse))" }, parent);
        // A line that is not measured against a range has the area's fade under it, down to the lane's foot,
        // as the lanes of an activity have it in Lucy's cards. With a range, the range is the line's ground.
        if (!lower.length && !upper.length) {
          const fid = "lane-fade-" + ++clips, under = svg("linearGradient", { id: fid, class: "lucy-chart-fade", x1: 0, x2: 0, y1: 0, y2: 1 }, svg("defs", {}, s));
          svg("stop", { offset: 0 }, under); svg("stop", { offset: 1 }, under);
          lines.forEach((run) => { if (run.length > 1) svg("path", { d: `${roundedLinePath(run)} L${run[run.length - 1][0].toFixed(1)},${H} L${run[0][0].toFixed(1)},${H} Z`, fill: `url(#${fid})` }, s); });
        }
        lines.forEach((run) => (run.length > 1 ? svg("path", { class: "lucy-chart-line", d: roundedLinePath(run) }, s) : dot(run, s)));
        // where the line leaves the range on the side that counts (L.bad), the line and the room between it
        // and the range's edge are Warm. Nothing marks a single night: the line's colour says it.
        if (L.bad && lower.length > 1) {
          const below = L.bad === "below", edge = below ? lower : upper, far = below ? H : 0, near = below ? 0 : H, id = "lane-out-" + ++clips;
          const clip = svg("clipPath", { id }, s);
          svg("path", { d: `${edgePath(edge)} L${edge[edge.length - 1][0].toFixed(1)},${far} L${edge[0][0].toFixed(1)},${far} Z` }, clip);
          // a night the data counts as outside while its rounded value lies on the edge: its stretch of the line
          const step = slots.length > 1 ? ((slots[slots.length - 1].t - slots[0].t) * W) / (slots.length - 1) : W;
          L.values.forEach((v, i) => { if (v != null && L.off && L.off[i] && !(below ? v < L.lo[i] : v > L.hi[i])) svg("rect", { x: x(i) - step / 2, y: y(v) - 1.5, width: step, height: 3 }, clip); });
          const out = svg("g", { "clip-path": `url(#${id})`, style: "--series:var(--c-warm)" }, s);
          // The room between the line and the range's edge has the fade of the library's area: strongest at
          // the line, almost gone at the edge. Each stretch outside has the fade over its own depth: a box
          // around it holds the fade, cut to the room between line and edge.
          const fade = svg("linearGradient", { id: id + "-fade", class: "lucy-chart-fade", x1: 0, x2: 0, y1: below ? 1 : 0, y2: below ? 0 : 1 }, svg("defs", {}, out));
          svg("stop", { offset: 0 }, fade); svg("stop", { offset: 1 }, fade);
          const room = svg("clipPath", { id: id + "-room" }, s);
          lines.forEach((run) => { if (run.length > 1) svg("path", { d: `${roundedLinePath(run)} L${run[run.length - 1][0].toFixed(1)},${near} L${run[0][0].toFixed(1)},${near} Z` }, room); });
          const filled = svg("g", { "clip-path": `url(#${id}-room)` }, out), values = at(L.values), edges = at(below ? L.lo : L.hi);
          for (const d of below ? lineCrossRuns(values, edges) : lineCrossRuns(edges, values)) {
            const n = d.match(/-?\d+(\.\d+)?/g).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
            svg("rect", { x: Math.min(...xs) - 1, y: Math.min(...ys) - 1, width: Math.max(...xs) - Math.min(...xs) + 2, height: Math.max(...ys) - Math.min(...ys) + 2, fill: `url(#${id}-fade)` }, filled);
          }
          lines.forEach((run) => (run.length > 1 ? svg("path", { class: "lucy-chart-line", d: roundedLinePath(run) }, out) : dot(run, out)));
        }
        return { L, s, y, ink };
      });

      const axis = svg("svg", { width: W, height: 20, "aria-hidden": "true" }, box);
      svg("line", { class: "lucy-chart-axis", x1: 0, x2: W, y1: crispY(0), y2: crispY(0) }, axis);
      // the labels of the axis: the last one always, and none that touches the one kept to its right
      const every = Math.max(1, Math.ceil(ticks.length / Math.max(1, Math.floor(W / 48))));
      const tickNames = ticks.filter((_, k) => k % every === 0 || k === ticks.length - 1).map((t) => { const n = svg("text", { class: "lucy-chart-label", x: Math.max(12, Math.min(W - 12, t.t * W)), y: 15, "text-anchor": "middle" }, axis); n.textContent = t.label; return n; });
      for (let k = tickNames.length - 1, left = Infinity; k >= 0; k--) { const b = tickNames[k].getBBox(); if (b.x + b.width + 12 > left) tickNames[k].remove(); else left = b.x; }

      // the stretches run behind everything, from their name down to the axis
      const foot = axis.getBoundingClientRect().top - box.getBoundingClientRect().top;
      placed.forEach(({ s, left, w }) => { const e = make("div", "lucy-stretch"); e.style.setProperty("--series", s.color); e.style.left = left + "px"; e.style.width = w + "px"; e.style.setProperty("--corner", Math.min(8, Math.round(w / 4)) + "px"); e.style.height = foot + "px"; box.prepend(e); });

      // under the pointer: one line through every lane, a dot on each value, and the slot's values
      const cursor = make("div", "lucy-lanes-cursor"); cursor.style.height = foot + "px"; cursor.style.display = "none"; box.append(cursor);
      const card = make("div", "lucy-tooltip is-values"); card.style.cssText = "position:absolute;display:none;pointer-events:none"; box.append(card);
      const dots = drawn.map(({ ink }) => { const m = make("span", "lucy-chart-dot"); m.style.display = "none"; if (ink) m.style.setProperty("--series", ink); box.append(m); return m; });
      const show = (e) => {
        if (!slots.length) return;
        const rect = box.getBoundingClientRect(), t = (e.clientX - rect.left) / W;
        let i = 0; slots.forEach((slot, k) => { if (Math.abs(slot.t - t) < Math.abs(slots[i].t - t)) i = k; });
        const cx = x(i);
        cursor.style.display = ""; cursor.style.left = cx + "px";
        drawn.forEach(({ L, s, y }, k) => {
          const v = L.values[i];
          if (v == null) { dots[k].style.display = "none"; return; }
          dots[k].style.display = ""; dots[k].style.left = cx + "px"; dots[k].style.top = s.getBoundingClientRect().top - rect.top + y(v) + "px";
        });
        card.replaceChildren(...tip(i).flatMap(([a, b]) => [make("span", "", a), make("span", "", b)])); card.style.display = "";
        const dock = inspectorDock({ lineX: cx, mouseY: e.clientY - rect.top, width: box.clientWidth, height: box.clientHeight, cardWidth: card.offsetWidth, cardHeight: card.offsetHeight, maxY: foot });
        card.style.left = dock.left + "px"; card.style.top = dock.top + "px";
        for (const [corner, rad] of Object.entries(inspectorCorners(lucyChart.tooltip.radius, dock.side, { top: false, bottom: false }))) card.style[corner] = rad + "px";
      };
      const hide = () => { card.style.display = "none"; cursor.style.display = "none"; dots.forEach((m) => (m.style.display = "none")); };
      box.onpointermove = show; box.onpointerdown = show;
      box.onpointerleave = (e) => { if (e.pointerType === "mouse") hide(); };
    };
    // drawn in the next frame: drawing changes the box's height, which the observer must not see as its own doing
    host.watch(() => { if (box.clientWidth && box.clientWidth !== width) { width = box.clientWidth; draw(width); } });
  }
  // a closed shape through points, every corner rounded as a line's bends are (the outline of a band)
  const roundedLoop = (pts, radius = () => 4) => {
    const n = pts.length, f = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1);
    return pts.map((p1, i) => {
      const p0 = pts[(i - 1 + n) % n], p2 = pts[(i + 1) % n], l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      if (!l1 || !l2) return `${i ? "L" : "M"}${f(p1)}`;
      const r = Math.min(radius(i), l1 / 2, l2 / 2), a = [p1[0] - ((p1[0] - p0[0]) / l1) * r, p1[1] - ((p1[1] - p0[1]) / l1) * r], b = [p1[0] + ((p2[0] - p1[0]) / l2) * r, p1[1] + ((p2[1] - p1[1]) / l2) * r];
      return `${i ? "L" : "M"}${f(a)} Q${f(p1)} ${f(b)}`;
    }).join(" ") + " Z";
  };
  // the stretches of a list of points between its gaps
  const runs = (points) => { const out = [[]]; for (const p of points) { if (p) out[out.length - 1].push(p); else if (out[out.length - 1].length) out.push([]); } return out.filter((run) => run.length); };

  lucyDraw.lanes = lanesChart;
  lucyDraw.legend = legend;
})();
