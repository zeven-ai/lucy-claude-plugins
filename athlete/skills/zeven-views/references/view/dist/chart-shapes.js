// Lucy's chart shapes and measures. Generated from the Lucy component library (npm run skill): do not edit.
// Put this script into the page as it is; the functions return the `d` of an SVG path.
const lucyChart = {
  "bar": {
    "topRadius": 2,
    "gap": 6,
    "gapCompared": 12,
    "wideUntil": 8,
    "maxWidth": 160,
    "stackGap": 2,
    "openHatchStep": 4,
    "openHatchLine": 1
  },
  "region": {
    "labelRow": 22,
    "labelInset": 8,
    "labelBaseline": 11,
    "labelWeight": 500,
    "tintOpacity": 0.08
  },
  "dot": {
    "size": 8,
    "radius": 2
  },
  "tooltip": {
    "gap": 4,
    "radius": 8
  },
  "ring": {
    "box": 100,
    "radius": 47,
    "band": 4.69,
    "corner": 1.56,
    "gap": 2.2,
    "grow": 4
  },
  "dayRing": {
    "box": 32,
    "r": 14,
    "w": 4,
    "c": 1.5,
    "gap": 2,
    "minSpan": 0.02
  },
  "stack": {
    "width": 8,
    "height": 64,
    "radius": 2,
    "gap": 1,
    "track": "var(--bg-card-2)"
  },
  "plot": {
    "padTop": 6,
    "padTopLabelled": 20,
    "labelBaseline": 11,
    "lineFoot": 2
  },
  "scatter": {
    "dotSize": 6,
    "dotRadius": 1.5,
    "refLine": "var(--fg-tertiary)",
    "refLineDash": "2 3",
    "crosshair": "var(--pulse)",
    "crosshairDash": "3 3",
    "crosshairWidth": 1,
    "insetX": 8,
    "insetBottom": 10
  },
  "pie": {
    "separator": "var(--bg-surface)",
    "separatorWidth": 2,
    "hoverOffset": 4,
    "donutThickness": 0.075,
    "donutGapDeg": 3,
    "donutGapShare": 0.4,
    "corner": 2,
    "donutHoverGrow": 4,
    "donutEdge": 3,
    "center": {
      "valueSize": 20,
      "labelSize": 10,
      "weight": 500,
      "labelColor": "var(--alpha-contrast-40)",
      "valueLift": 2,
      "labelDrop": 16
    },
    "nestedGap": 10,
    "nestedHoverGrow": 4
  }
};
// a line through points [[x, y], …]: every bend rounded
function roundedLinePath(pts , radius = 4) {
  if (pts.length < 3) return "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L");
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1);
    const r = Math.min(radius, l1 / 2, l2 / 2);
    const a = [x1 - ((x1 - x0) / l1) * r, y1 - ((y1 - y0) / l1) * r];
    const b = [x1 + ((x2 - x1) / l2) * r, y1 + ((y2 - y1) / l2) * r];
    d += ` L${a[0].toFixed(1)},${a[1].toFixed(1)} Q${x1.toFixed(1)},${y1.toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
  }
  d += ` L${pts[pts.length - 1][0].toFixed(1)},${pts[pts.length - 1][1].toFixed(1)}`;
  return d;
}
// a bar: the closed shape for its fill, and the same shape open at the foot for its line
function topRoundedRect(x , y , w , h , r ) {
  const rr = Math.max(0, Math.min(r, w / 2, h));
  return `M${x},${y + h} L${x},${y + rr} Q${x},${y} ${x + rr},${y} L${x + w - rr},${y} Q${x + w},${y} ${x + w},${y + rr} L${x + w},${y + h} Z`;
}
function topRoundedRectOpen(x , y , w , h , r ) {
  const rr = Math.max(0, Math.min(r, w / 2, h));
  return `M${x},${y + h} L${x},${y + rr} Q${x},${y} ${x + rr},${y} L${x + w - rr},${y} Q${x + w},${y} ${x + w},${y + rr} L${x + w},${y + h}`;
}
// what is planned and still open, over the bar of what is done; null when nothing is open
function openBarPath(x , base , width , done , planned , radius ) {
  const from = Math.max(0, done);
  return planned > from ? topRoundedRect(x, base - planned, width, planned - from, radius) : null;
}
// the colour of the nth series of a chart: Pulse first, then the secondary brand colours
const chartSeriesPalette = ["var(--pulse)","var(--c-sky)","var(--c-cypress)","var(--c-warm)","var(--c-lime)","var(--c-lavander)","var(--c-rush)","var(--c-rise)","var(--c-sage)","var(--c-clay)"];
function seriesColor(index ) {
  const n = chartSeriesPalette.length;
  return chartSeriesPalette[((index % n) + n) % n];
}
// where the bars of a chart stand: bands, the bars in them, the band under the pointer
function barBands(width , n , gap , maxWidth , edge = gap, k = 1, innerGap = 0) {
  const band = (width - gap * (n - 1) - edge * 2) / n;
  const group = Math.min(band, k * maxWidth + innerGap * (k - 1));
  const bar = (group - innerGap * (k - 1)) / k;
  const inset = (band - group) / 2;
  return {
    band,
    group,
    bar,
    start: (i ) => edge + i * (band + gap),
    mid: (i ) => edge + i * (band + gap) + band / 2,
    x: (i , slot = 0) => edge + i * (band + gap) + inset + slot * (bar + innerGap),
    at: (px ) => Math.min(n - 1, Math.max(0, Math.floor((px - edge) / (band + gap)))),
  };
}
// one stacked bar: the fill and the line of each segment, the lowest first, and from where to where its fade runs
function stackedBarPaths(heights , x , width , base , radius , gap ) {
  const drawn = heights.map((h, index) => ({ h, index })).filter((segment) => segment.h > 0);
  let foot = base;
  return drawn.map(({ h, index }, k) => {
    const y = foot - h;
    foot = y;
    // the gap is taken from the segment's own foot, so its top stays where its value says
    const tall = Math.max(1, h - (k === 0 ? 0 : gap));
    const r = k === drawn.length - 1 ? radius : 0;
    const fill = topRoundedRect(x, y, width, tall, r);
    return { index, fill, line: k === 0 ? topRoundedRectOpen(x, y, width, tall, r) : fill };
  });
}
function stackedBarFade(heights , base ) {
  return { y1: base - heights.reduce((sum, h) => sum + Math.max(0, h), 0), y2: base };
}
// a labelled stretch behind the bars (a zone): from where to where it reaches, and its label's colour
function barRegionSpan(start , gap , width , from , to ) {
  const edge = (i ) => start(i) - gap / 2;
  return [Math.max(0, edge(from)), to == null ? width : Math.min(width, edge(to + 1))];
}
const chartRegionInk = (color ) => `color-mix(in srgb, ${color} 70%, var(--bg-surface))`;
// the band between two lines: over all of it, or only where the second line runs above the first
function lineGapRuns(a , b ) {
  const out = [];
  let run = [];
  const flush = () => {
    if (run.length >= 2) {
      const fwd = run.map((p) => `${p.x.toFixed(1)},${p.ya.toFixed(1)}`).join(" L");
      const back = run.slice().reverse().map((p) => `${p.x.toFixed(1)},${p.yb.toFixed(1)}`).join(" L");
      out.push(`M${fwd} L${back} Z`);
    }
    run = [];
  };
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    const pa = a[i], pb = b[i];
    if (pa == null || pb == null) { flush(); continue; }
    run.push({ x: pa[0], ya: pa[1], yb: pb[1] });
  }
  flush();
  return out;
}
function lineCrossRuns(a , b ) {
  const out = [];
  let run = [];
  const flush = () => {
    if (run.length >= 2) {
      const fwd = run.map((p) => `${p.x.toFixed(1)},${p.yb.toFixed(1)}`).join(" L");
      const back = run.slice().reverse().map((p) => `${p.x.toFixed(1)},${p.ya.toFixed(1)}`).join(" L");
      out.push(`M${fwd} L${back} Z`);
    }
    run = [];
  };
  // where the lines cross between index i-1 and i, on the screen
  const crossing = (i ) => {
    const a0 = (a[i - 1] )[1], b0 = (b[i - 1] )[1];
    const a1 = (a[i] )[1], b1 = (b[i] )[1];
    const x0 = (a[i - 1] )[0], x1 = (a[i] )[0];
    const d0 = b0 - a0, d1 = b1 - a1;
    const t = d0 === d1 ? 0 : d0 / (d0 - d1);
    const f = Math.max(0, Math.min(1, t));
    const y = a0 + (a1 - a0) * f;
    return { x: x0 + (x1 - x0) * f, ya: y, yb: y };
  };
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    const pa = a[i], pb = b[i];
    if (pa == null || pb == null) { flush(); continue; }
    const above = pb[1] < pa[1];
    const prevOk = i > 0 && a[i - 1] != null && b[i - 1] != null;
    const wasAbove = prevOk && (b[i - 1] )[1] < (a[i - 1] )[1];
    if (above && !wasAbove) { flush(); if (prevOk) run.push(crossing(i)); }
    if (!above && wasAbove) { if (prevOk) run.push(crossing(i)); flush(); }
    if (above) run.push({ x: pa[0], ya: pa[1], yb: pb[1] });
  }
  flush();
  return out;
}
// the y of a value on a line that lies over bars: the line has a scale of its own
function comboLineY(v , lo , hi , top , height ) {
  const pad = Math.max(1e-6, (hi - lo) * 1.2);
  return top + (1 - (v - (lo - pad * 0.25)) / pad) * height * 0.9;
}
// a ring's bands (Segment Ring): where each stands, and one band as a path
const FULL_TURN = 6.282185307179586;
function ringBandSpans(weights , o ) {
  const live = weights.filter((x) => x > 0);
  const sum = live.reduce((a, x) => a + x, 0) || 1;
  const turn = 2 * Math.PI * Math.max(0, Math.min(1, o.fill ?? 1));
  const between = live.length > 1 ? o.gap / o.r : 0;
  // a closed ring of several bands is centred on its gaps: the first gap straddles the top
  let a = turn >= FULL_TURN && live.length > 1 ? between / 2 : 0;
  return weights.map((x) => {
    if (!(x > 0)) return { a0: a, a1: a };
    const span = (x / sum) * turn - between;
    const at = { a0: a, a1: a + Math.max(0, span) };
    a += span + between;
    return at;
  });
}
function arcBandPath(cx , cy , r , w , a0 , a1 , c ) {
  const ro = r + w / 2;
  const ri = r - w / 2;
  const k = Math.max(0, Math.min(c, w / 2, ((a1 - a0) * ri) / 2));
  const at = (rad , a ) => `${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)}`;
  const go = k / ro;
  const gi = k / ri;
  // each arc is shorter than the band by its two corners: its own sweep decides the large-arc flag
  const bo = a1 - a0 - 2 * go > Math.PI ? 1 : 0;
  const bi = a1 - a0 - 2 * gi > Math.PI ? 1 : 0;
  return (
    `M${at(ro, a0 + go)}A${ro} ${ro} 0 ${bo} 1 ${at(ro, a1 - go)}Q${at(ro, a1)} ${at(ro - k, a1)}L${at(ri + k, a1)}Q${at(ri, a1)} ${at(ri, a1 - gi)}` +
    `A${ri} ${ri} 0 ${bi} 0 ${at(ri, a0 + gi)}Q${at(ri, a0)} ${at(ri + k, a0)}L${at(ro - k, a0)}Q${at(ro, a0)} ${at(ro, a0 + go)}Z`
  );
}
// a horizontal 1px line lies on a half pixel, or it blurs
const crispY = (v ) => Math.round(v) + 0.5;
// a line's path closed onto a horizontal edge: the shape of the fade under it
function areaPath(d , pts , edge ) {
  return `${d} L${pts[pts.length - 1][0]},${edge} L${pts[0][0]},${edge} Z`;
}
// a pie and a donut: where a slice stands, and its path
function donutSegPath(cx , cy , rMid , t , a0 , a1 , rr ) {
  const R = rMid + t / 2, Ri = Math.max(1, rMid - t / 2);
  const r2 = Math.min(rr, t / 2);
  const span = a1 - a0;
  const dO = Math.min(r2 / R, span / 2);
  const dI = Math.min(r2 / Ri, span / 2);
  const p = (rad , a ) => `${cx + rad * Math.cos(a)} ${cy + rad * Math.sin(a)}`;
  return [
    `M ${p(R, a0 + dO)}`,
    `A ${R} ${R} 0 ${span - dO * 2 > Math.PI ? 1 : 0} 1 ${p(R, a1 - dO)}`,
    `A ${r2} ${r2} 0 0 1 ${p(R - r2, a1)}`,
    `L ${p(Ri + r2, a1)}`,
    `A ${r2} ${r2} 0 0 1 ${p(Ri, a1 - dI)}`,
    `A ${Ri} ${Ri} 0 ${span - dI * 2 > Math.PI ? 1 : 0} 0 ${p(Ri, a0 + dI)}`,
    `A ${r2} ${r2} 0 0 1 ${p(Ri + r2, a0)}`,
    `L ${p(R - r2, a0)}`,
    `A ${r2} ${r2} 0 0 1 ${p(R, a0 + dO)}`,
    "Z",
  ].join(" ");
}
function gappedSpan(a0 , a1 , gap , share ) {
  const g = Math.min(gap, (a1 - a0) * share);
  return { a0: a0 + g / 2, a1: a1 - g / 2 };
}
function pieSegPath(cx , cy , r , a0 , a1 , rr ) {
  const span = a1 - a0;
  const dA = Math.min(rr / r, span / 2);
  const dTip = Math.min(rr / Math.max(0.2, Math.sin(span / 2)), r / 2);
  const p = (rad , a ) => `${cx + rad * Math.cos(a)} ${cy + rad * Math.sin(a)}`;
  return [
    `M ${p(r - rr, a0)}`,
    `A ${rr} ${rr} 0 0 1 ${p(r, a0 + dA)}`,
    `A ${r} ${r} 0 ${span - dA * 2 > Math.PI ? 1 : 0} 1 ${p(r, a1 - dA)}`,
    `A ${rr} ${rr} 0 0 1 ${p(r - rr, a1)}`,
    // more than half the pie has no tip: its two sides meet in the centre at an open angle, and a rounded
    // tip there would bulge into its neighbours
    ...(span > Math.PI ? [`L ${cx} ${cy}`] : [`L ${p(dTip, a1)}`, `A ${rr} ${rr} 0 0 1 ${p(dTip, a0)}`]),
    "Z",
  ].join(" ");
}
function polar(cx , cy , r , a ) {
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}
function sliceAngles(data ) {
  const total = data.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;
  let a = -Math.PI / 2; // start at 12 o'clock, clockwise
  return data.map((d) => {
    const a0 = a;
    a += (Math.max(0, d.value) / total) * Math.PI * 2;
    return { a0, a1: a };
  });
}
// where a chart's tooltip stands: beside the line or the bar, and which of its corners are square
const INSPECTOR_LIFT = 8;
function inspectorCorners(r , side , free ) {
  const at = (s , end ) => (side === s && !free[end] ? 0 : r);
  return {
    borderTopLeftRadius: at("left", "top"),
    borderBottomLeftRadius: at("left", "bottom"),
    borderTopRightRadius: at("right", "top"),
    borderBottomRightRadius: at("right", "bottom"),
  };
}
function inspectorDock(at 
                                                
                                                                       
                                                                                       
 ) {
  let flipped = false;
  let left = at.lineX + 1;
  if (left + at.cardWidth > at.width) { left = (at.flipX ?? at.lineX) - at.cardWidth - 1; flipped = true; }
  // pushed off its dock because it fits nowhere: then no side abuts the line
  let flush = true;
  if (left < 0) { left = 4; flush = false; }
  const bottomLimit = at.maxY ?? at.height, topLimit = at.minY ?? 2;
  let top = at.mouseY - at.cardHeight - 8;
  if (top < topLimit) top = topLimit;
  if (top + at.cardHeight > bottomLimit) top = Math.max(topLimit, bottomLimit - at.cardHeight);
  const dockRef = at.dockTop == null ? null : typeof at.dockTop === "number" ? at.dockTop : flipped ? at.dockTop.flipped : at.dockTop.docked;
  const side = at.dockTop == null && !flush ? null : flipped ? "right" : "left";
  return {
    left, top, flipped, flush,
    /** the card's side that abuts the line or the bar */
    side,
    /** a docked corner that hangs free over the bar's top */
    free: { top: dockRef != null && top < dockRef - 0.5, bottom: dockRef != null && top + at.cardHeight < dockRef - 0.5 },
  };
}
// a radar: its measures, its rings and the polygon of its values
const RADAR = {"grid":"var(--border-medium-base)","view":600,"center":300,"radius":230,"rings":4,"goalDash":"1.5 4","goalOpacity":0.7,"wedgeFill":{"inner":0.2,"outer":0.05},"emphasisFill":{"inner":0.4,"outer":0.2},"glowOpacity":0.2,"glowBlur":100,"labelOffset":18,"fan":{"fill":{"rest":0.22,"picked":0.45,"hot":0.5},"stroke":{"rest":0.75,"strong":1}},"fanMotion":{"duration":0.5,"ease":[0.16,1,0.3,1],"stagger":0.04,"fadeIn":0.18,"fadeOut":0.24,"tone":0.15},"wedgeFade":0.25,"dotGrow":1.2,"hitMargin":6,"tipGap":12,"tipRoom":{"x":240,"y":120}};
const RADAR_BOX = "relative w-full max-w-[520px] mx-auto aspect-square";
const RADAR_DOT = "absolute cursor-pointer p-[8px]";
const RADAR_LABEL = "absolute h-[24px] inline-flex items-center backdrop-blur-[12.5px] bg-[rgba(255,255,255,0.04)] border border-[color:var(--border-medium-base)] px-[8px] rounded-[8px] shadow-[var(--shadow-s)] cursor-pointer whitespace-nowrap";
const RADAR_LABEL_TEXT = "fig-text-sm-medium leading-none";
const RADAR_TIP = "absolute z-10 pointer-events-none flex flex-col gap-[2px] border border-[color:var(--border-medium-base)] rounded-[8px] shadow-[var(--shadow-l)] px-[10px] py-[8px]";
const RADAR_TIP_AXIS = "flex items-center gap-[6px] fig-text-xs-medium";
const RADAR_TIP_AXIS_DOT = "size-[5px] rounded-[1.5px]";
const RADAR_TIP_MEASURE = "fig-text-sm-medium text-[color:var(--fg-primary)]";
const RADAR_TIP_ROW = "flex items-center justify-between gap-[16px] whitespace-nowrap";
const RADAR_TIP_VALUE = "fig-text-xs text-[color:var(--fg-primary)]";
function radarAngle(i , n ) {
  return -Math.PI / 2 + (i * 2 * Math.PI) / n;
}
function radarBladeAt(vx , vy , i , n , count ) {
  if (!count) return null;
  const c = RADAR.center;
  let d = Math.atan2(vy - c, vx - c) - radarAngle(i, n);
  while (d < 0) d += Math.PI * 2;
  const sector = (2 * Math.PI) / n;
  return d <= sector && Math.hypot(vx - c, vy - c) <= RADAR.radius + 2 ? Math.min(count - 1, Math.floor((d / sector) * count)) : null;
}
function radarEdgeRadius(values , i , th ) {
  const n = values.length;
  const j = (i + 1) % n;
  const r1 = Math.max(4, values[i]) * (RADAR.radius / 100);
  const r2 = Math.max(4, values[j]) * (RADAR.radius / 100);
  const a1 = radarAngle(i, n);
  const a2 = radarAngle(j, n);
  const denom = r1 * Math.sin(th - a1) + r2 * Math.sin(a2 - th);
  return denom > 1e-6 ? (r1 * r2 * Math.sin(a2 - a1)) / denom : r1;
}
function radarFan(values , i , ratios ) {
  const n = values.length;
  const c = RADAR.center;
  const a0 = radarAngle(i, n);
  const slot = (2 * Math.PI) / n / ratios.length;
  const f = (v ) => v.toFixed(2);
  return ratios.map((ratio, k) => {
    const aS = a0 + k * slot;
    const aE = a0 + (k + 1) * slot;
    const rS = radarEdgeRadius(values, i, aS);
    const rE = radarEdgeRadius(values, i, aE);
    const scale = Math.min(ratio, RADAR.radius / Math.max(rS, rE));
    const [x1, y1] = radarPoint(c, c, rS * scale, aS);
    const [x2, y2] = radarPoint(c, c, rE * scale, aE);
    const [bx1, by1] = radarPoint(c, c, rS, aS);
    const [bx2, by2] = radarPoint(c, c, rE, aE);
    return {
      rMax: Math.max(rS, rE) * scale,
      target: `${f(c)},${f(c)} ${f(x1)},${f(y1)} ${f(x2)},${f(y2)}`,
      collapsed: `${f(c)},${f(c)} ${f(bx1)},${f(by1)} ${f(bx2)},${f(by2)}`,
      line: { x1, y1, x2, y2 },
      lineCollapsed: { x1: bx1, y1: by1, x2: bx2, y2: by2 },
    };
  });
}
function radarFanHit(values , i , blades ) {
  const n = values.length;
  const j = (i + 1) % n;
  const c = RADAR.center;
  const r = Math.max(...blades.map((b) => b.rMax), values[i] * (RADAR.radius / 100), values[j] * (RADAR.radius / 100)) + RADAR.hitMargin;
  const [x1, y1] = radarPoint(c, c, r, radarAngle(i, n));
  const [x2, y2] = radarPoint(c, c, r, radarAngle(j, n));
  return `${c},${c} ${x1.toFixed(2)},${y1.toFixed(2)} ${x2.toFixed(2)},${y2.toFixed(2)}`;
}
function radarLabelAnchor(i , n , goal ) {
  return radarPoint(RADAR.center, RADAR.center, goal * (RADAR.radius / 100) + RADAR.labelOffset, radarAngle(i, n));
}
const radarLabelPickedStyle = (color ) => ({ borderColor: color, background: `color-mix(in srgb, ${color} 10%, var(--bg-base))` });
function radarLabelTransform(i , n ) {
  const a = radarAngle(i, n);
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const s = 50 / Math.max(Math.abs(cos), Math.abs(sin));
  return `translate(${(cos * s - 50).toFixed(1)}%, ${(sin * s - 50).toFixed(1)}%)`;
}
function radarPoint(cx , cy , r , a ) {
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}
function radarPolygon(values , n , scale = RADAR.radius / 100) {
  return values
    .map((v, i) => {
      const [x, y] = radarPoint(RADAR.center, RADAR.center, Math.max(0, v) * scale, radarAngle(i, n));
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
}
function radarRings(n ) {
  return Array.from({ length: RADAR.rings }, (_, ri) => {
    const r = ((ri + 1) / RADAR.rings) * RADAR.radius;
    return Array.from({ length: n }, (_, i) => {
      const [x, y] = radarPoint(RADAR.center, RADAR.center, r, radarAngle(i, n));
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    }).join(" ");
  });
}
function radarTipParts(text ) {
  const parts = text.split(" · ");
  return [parts[0], parts.length > 1 ? parts.slice(1).join(" · ") : null];
}
const radarTipStyle = () => ({ background: "var(--alpha-inverted-4)", backdropFilter: "blur(25px)", WebkitBackdropFilter: "blur(25px)" });
function radarTipTransform(toLeft , toTop ) {
  const at = (turned ) => (turned ? `calc(-100% - ${RADAR.tipGap}px)` : `${RADAR.tipGap}px`);
  return `translate(${at(toLeft)}, ${at(toTop)})`;
}
function radarWedge(values , i ) {
  const n = values.length;
  const j = (i + 1) % n;
  const [xi, yi] = radarPoint(RADAR.center, RADAR.center, values[i] * (RADAR.radius / 100), radarAngle(i, n));
  const [xj, yj] = radarPoint(RADAR.center, RADAR.center, values[j] * (RADAR.radius / 100), radarAngle(j, n));
  return `${RADAR.center},${RADAR.center} ${xi.toFixed(2)},${yi.toFixed(2)} ${xj.toFixed(2)},${yj.toFixed(2)}`;
}
// lanes of blocks over time (Stage Timeline)
const STAGE = {"height":128,"padY":8,"rowGap":8,"corner":3,"blockGap":1,"minBlockWidth":1.5,"minBlockHeight":1,"axisHeight":18,"tickBaseline":13,"labelWidth":44,"labelDrop":3,"ticks":5,"minWidth":80};
const STAGE_LANE_LINE = {"stroke":"var(--border-light)","strokeWidth":1};
const STAGE_TYPE = {"phone":{"fontSize":12,"fill":"var(--fg-tertiary)"},"desktop":{"fontSize":10,"fill":"var(--fg-quaternary)"}};
function stageBlock(
  from ,
  to ,
  lane ,
  o ,
) {
  const rowGap = o.rowGap ?? STAGE.rowGap;
  const span = Math.max(1e-9, o.hi - o.lo);
  const x0 = ((from - o.lo) / span) * o.plotWidth;
  const x1 = ((to - o.lo) / span) * o.plotWidth;
  return {
    x: o.left + x0,
    y: STAGE.padY + lane * o.laneHeight + rowGap / 2,
    width: Math.max(STAGE.minBlockWidth, x1 - x0 - STAGE.blockGap),
    height: Math.max(STAGE.minBlockHeight, o.laneHeight - rowGap),
    rx: STAGE.corner,
  };
}
function stageDomain(spans , domain ) {
  let lo = domain?.[0] ?? Infinity;
  let hi = domain?.[1] ?? -Infinity;
  if (domain == null) {
    for (const s of spans) {
      if (s.from < lo) lo = s.from;
      if (s.to > hi) hi = s.to;
    }
    if (!isFinite(lo)) [lo, hi] = [0, 1];
  }
  return [lo, hi];
}
function stageLabelY(i , laneHeight ) {
  return STAGE.padY + i * laneHeight + laneHeight / 2 + STAGE.labelDrop;
}
function stageLaneHeight(height , lanes ) {
  return (height - STAGE.padY * 2) / Math.max(1, lanes);
}
function stageLaneLineY(i , laneHeight ) {
  return STAGE.padY + (i + 1) * laneHeight;
}
function stageTicks(
  count ,
  o ,
) {
  if (!(count > 1)) return [];
  const span = Math.max(1e-9, o.hi - o.lo);
  return Array.from({ length: count }, (_, i) => {
    const f = i / (count - 1);
    return { x: o.left + f * o.plotWidth, anchor: f === 0 ? "start" : f === 1 ? "end" : "middle", value: o.lo + f * span };
  });
}
// an elevation profile: its line, its area and the colour of a grade
const ELEVATION = {"height":168,"padTop":8,"padTopGradeRow":24,"padBottom":2,"padBottomBadgeRow":10,"padBottomGradeRow":24,"minWidth":{"figure":360,"dock":60},"gradeLabel":{"fontSize":10,"fontWeight":500,"above":8.5,"below":15.5},"monoFill":{"top":0.28,"foot":0.04},"surfaceFade":0.45,"greyFill":0.055,"windowFill":{"mono":0.38,"grey":0.45},"trace":{"mono":1,"monoOverWindows":0.85,"grey":0.3,"line":0.45}};
const ELEV_GRADE_LABEL_STOPS = [[-10,[46,109,246]],[-9,[61,114,227]],[-8,[72,116,208]],[-7,[83,118,193]],[-6,[91,119,178]],[-5,[97,118,164]],[-4,[103,119,153]],[-3,[108,119,143]],[-2,[111,119,134]],[-1,[120,124,133]],[-0.5,[120,122,128]],[0,[118,118,119]],[0.5,[120,118,108]],[1,[120,117,101]],[2,[126,120,91]],[3,[134,116,79]],[4,[146,114,67]],[5,[157,110,52]],[6,[165,105,52]],[7,[172,100,52]],[8,[182,94,52]],[9,[191,88,52]],[10,[203,80,53]]];
const ELEV_GRADE_STOPS = [[-10,[47,113,255]],[-9,[66,126,253]],[-8,[85,139,252]],[-7,[105,152,250]],[-6,[124,165,249]],[-5,[144,178,248]],[-4,[163,191,246]],[-3,[182,204,244]],[-2,[202,217,243]],[-1,[218,227,241]],[-0.5,[227,233,241]],[0,[241,243,241]],[0.5,[242,238,211]],[1,[242,236,196]],[2,[244,232,168]],[3,[247,213,136]],[4,[251,194,105]],[5,[255,175,74]],[6,[252,158,71]],[7,[249,142,68]],[8,[246,125,65]],[9,[243,109,62]],[10,[241,93,60]]];
const chartElevDock = {"plotTop":2,"gradeRow":24,"gradeBaseline":14};
const chartElevMapStyle = {"traceWidth":1,"bucketPx":1,"gradeBlurPx":4,"dayOverlayTopAlpha":0.3,"dayOverlayBottomAlpha":0.6,"nightOverlayTopAlpha":0.6,"nightOverlayBottomAlpha":0.9};
function elevGradeColor(g ) {
  if (g == null || !Number.isFinite(g)) return "rgb(118,118,119)";
  const xv = Math.max(-10, Math.min(10, g));
  let lo = ELEV_GRADE_STOPS[0], hi = ELEV_GRADE_STOPS[ELEV_GRADE_STOPS.length - 1];
  for (let i = 1; i < ELEV_GRADE_STOPS.length; i += 1) {
    if (ELEV_GRADE_STOPS[i][0] >= xv) { hi = ELEV_GRADE_STOPS[i]; lo = ELEV_GRADE_STOPS[i - 1]; break; }
  }
  const span = (hi[0] - lo[0]) || 1;
  const t = (xv - lo[0]) / span;
  const c = [0, 1, 2].map((k) => Math.round(lo[1][k] + (hi[1][k] - lo[1][k]) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function elevGradeTextColor(g ) {
  if (g == null || !Number.isFinite(g)) return "rgba(17,16,20,0.4)";
  const xv = Math.max(-10, Math.min(10, g));
  let lo = ELEV_GRADE_LABEL_STOPS[0], hi = ELEV_GRADE_LABEL_STOPS[ELEV_GRADE_LABEL_STOPS.length - 1];
  for (let i = 1; i < ELEV_GRADE_LABEL_STOPS.length; i += 1) {
    if (ELEV_GRADE_LABEL_STOPS[i][0] >= xv) { hi = ELEV_GRADE_LABEL_STOPS[i]; lo = ELEV_GRADE_LABEL_STOPS[i - 1]; break; }
  }
  const span = (hi[0] - lo[0]) || 1;
  const t = (xv - lo[0]) / span;
  const c = [0, 1, 2].map((k) => Math.round(lo[1][k] + (hi[1][k] - lo[1][k]) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
function elevationAreaPath(samples , f ) {
  const base = f.top + f.height;
  return `${elevationLinePath(samples, f)} L ${elevationX(f.totalM / 1000 || 1, f).toFixed(1)},${base} L ${f.left},${base} Z`;
}
function elevationBucketAreaPath(buckets , base ) {
  const top = buckets.map((b) => ({ x: b.cx, y: b.ey }));
  if (buckets.length) {
    top.unshift({ x: buckets[0].x0, y: buckets[0].ey });
    top.push({ x: buckets[buckets.length - 1].x1, y: buckets[buckets.length - 1].ey });
  }
  return top.length
    ? "M" + top.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" L") + ` L ${top[top.length - 1].x.toFixed(1)},${base} L ${top[0].x.toFixed(1)},${base} Z`
    : "";
}
function elevationBuckets(samples , distM , f ) {
  const buckets = [];
  if (!(samples.length > 1)) return buckets;
  const BW = chartElevMapStyle.bucketPx;
  const nB = Math.max(1, Math.round(f.width / BW));
  const sumE = new Array(nB).fill(0), sumG = new Array(nB).fill(0), cnt = new Array(nB).fill(0);
  for (const p of samples) {
    let b = Math.floor(((elevationX(p.d, f) - f.left) / f.width) * nB);
    if (b < 0) b = 0; else if (b >= nB) b = nB - 1;
    sumE[b] += p.e; sumG[b] += Number.isFinite(p.g) ? p.g : 0; cnt[b] += 1;
  }
  for (let b = 0; b < nB; b++) {
    if (cnt[b]) continue;
    const frac = (b + 0.5) / nB;
    const i1 = Math.max(1, elevationIndexAt(distM, frac * f.totalM));
    const p0 = samples[i1 - 1], p1 = samples[Math.min(i1, samples.length - 1)];
    const km = frac * (f.totalM / 1000);
    const t = p1.d === p0.d ? 0 : Math.max(0, Math.min(1, (km - p0.d) / (p1.d - p0.d)));
    sumE[b] = p0.e + (p1.e - p0.e) * t;
    sumG[b] = Number.isFinite(p1.g) ? p1.g : 0;
    cnt[b] = 1;
  }
  for (let b = 0; b < nB; b++) {
    const x0 = f.left + (b / nB) * f.width, x1 = f.left + ((b + 1) / nB) * f.width;
    buckets.push({ x0, x1, cx: (x0 + x1) / 2, ey: elevationY(sumE[b] / cnt[b], f), g: sumG[b] / cnt[b] });
  }
  if (chartElevMapStyle.gradeBlurPx > 0) {
    const r = Math.max(1, Math.round(chartElevMapStyle.gradeBlurPx / BW));
    const raw = buckets.map((b) => b.g);
    for (let i = 0; i < buckets.length; i++) {
      let s = 0, n = 0;
      for (let k = Math.max(0, i - r); k <= Math.min(buckets.length - 1, i + r); k++) { s += raw[k]; n++; }
      buckets[i].g = s / n;
    }
  }
  return buckets;
}
function elevationGradeCells(samples , extremes ) {
  const cells = [];
  if (!(samples.length >= 3)) return cells;
  const bins = Math.min(samples.length - 1, 6);
  const sm = samples.map((_, i) => {
    let s = 0, n = 0;
    for (let k = Math.max(0, i - 2); k <= Math.min(samples.length - 1, i + 2); k++) {
      if (Number.isFinite(samples[k].g)) { s += samples[k].g; n++; }
    }
    return n ? s / n : NaN;
  });
  for (let bi = 0; bi < bins; bi++) {
    const lo = Math.floor((bi * (samples.length - 1)) / bins);
    const hi = Math.max(lo + 1, Math.floor(((bi + 1) * (samples.length - 1)) / bins));
    const vals = (extremes ? sm : samples.map((p) => p.g)).slice(lo + 1, hi + 1).filter((g) => Number.isFinite(g));
    if (!vals.length) { cells.push(null); continue; }
    if (extremes) {
      const sorted = [...vals].sort((a, b) => Math.abs(a) - Math.abs(b));
      cells.push(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))]);
    } else {
      cells.push(vals.reduce((a, b) => a + b, 0) / vals.length);
    }
  }
  return cells;
}
function elevationGradeLabel(g ) {
  return `${g >= 0 ? "+" : ""}${g.toFixed(1)}%`;
}
function elevationGradeStops(buckets , f ) {
  return buckets.flatMap((b, i) => {
    const c = elevGradeColor(b.g);
    const end = i < buckets.length - 1 ? buckets[i + 1].x0 : b.x1;
    return [
      { offset: `${(Math.max(0, Math.min(1, (b.x0 - f.left) / f.width)) * 100).toFixed(2)}%`, color: c },
      { offset: `${(Math.max(0, Math.min(1, (end - f.left) / f.width)) * 100).toFixed(2)}%`, color: c },
    ];
  });
}
function elevationIndexAt(distM , targetM ) {
  let lo = 0, hi = distM.length - 1;
  if (targetM <= distM[0]) return 0;
  if (targetM >= distM[hi]) return hi;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (distM[mid] < targetM) lo = mid + 1; else hi = mid; }
  return lo;
}
function elevationLinePath(samples , f ) {
  return "M" + samples.map((p) => `${elevationX(p.d, f).toFixed(1)},${elevationY(p.e, f).toFixed(1)}`).join(" L");
}
function elevationPads(o ) {
  const dockRow = o.dock && o.gradeRow && o.gradeAxisTop ? chartElevDock.gradeRow : 0;
  return {
    top: o.dock ? dockRow + chartElevDock.plotTop : o.gradeRow && o.gradeAxisTop ? ELEVATION.padTopGradeRow : ELEVATION.padTop,
    bottom: o.dock ? 0 : o.badgeRow ? ELEVATION.padBottomBadgeRow : o.gradeRow && !o.gradeAxisTop ? ELEVATION.padBottomGradeRow : ELEVATION.padBottom,
    dockRow,
  };
}
function elevationX(km , f ) {
  return f.left + (km / (f.totalM / 1000 || 1)) * f.width;
}
function elevationY(e , f ) {
  return f.top + (1 - (e - f.eMin) / Math.max(1, f.eMax - f.eMin)) * f.height;
}
// a strip of day tiles: how many days it shows in a width
const DAY_STRIP_MEASURE = {"gap":8,"tileMax":120,"least":7,"most":10};
function dayStripCount(width , have ) {
  const fit = Math.ceil((width + DAY_STRIP_MEASURE.gap) / (DAY_STRIP_MEASURE.tileMax + DAY_STRIP_MEASURE.gap));
  return Math.min(have, DAY_STRIP_MEASURE.most, Math.max(DAY_STRIP_MEASURE.least, fit));
}
// an upright bar of parts (Segment Stack): how high each part is
function stackSlotHeights(values , fill , trackHeight , gap ) {
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0);
  const visible = values.filter((v) => v > 0).length;
  const filled = Math.round(Math.min(1, Math.max(0, fill)) * trackHeight);
  const inner = Math.max(0, filled - Math.max(0, visible - 1) * gap);
  const px = values.map((v) => (total > 0 ? Math.round((Math.max(0, v) / total) * inner) : 0));
  const drift = inner - px.reduce((a, b) => a + b, 0);
  for (let i = values.length - 1; i >= 0 && drift !== 0; i--) {
    if (values[i] > 0) { px[i] += drift; break; }
  }
  return px;
}
// a step's bar in a Structure Chart, and the wash over it: the styles the library sets
function structureBarStyle(span , level , color ) {
  return {
    flex: `${Math.max(0, span)} 1 0`,
    height: `${Math.min(1, Math.max(0, level)) * 100}%`,
    borderColor: color,
    background: `linear-gradient(color-mix(in srgb, ${color} 32%, transparent), color-mix(in srgb, ${color} 12%, transparent))`,
  };
}
const structureWashStyle = (color ) => ({ background: `color-mix(in srgb, ${color} 24%, transparent)` });
// the few icons the parts' script draws itself, as the `d` of a path in a 256 box (the rest: icons/)
const lucyIcon = {
  "CaretLeft": "M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z",
  "CaretRight": "M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z",
  "CaretDown": "M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z",
  "X": "M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z",
  "Sparkle": "M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144ZM144,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H184V64a8,8,0,0,1-16,0V48H152A8,8,0,0,1,144,40ZM248,88a8,8,0,0,1-8,8h-8v8a8,8,0,0,1-16,0V96h-8a8,8,0,0,1,0-16h8V72a8,8,0,0,1,16,0v8h8A8,8,0,0,1,248,88Z",
  "CheckCircle": "M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z",
  "Warning": "M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM222.93,203.8a8.5,8.5,0,0,1-7.48,4.2H40.55a8.5,8.5,0,0,1-7.48-4.2,7.59,7.59,0,0,1,0-7.72L120.52,44.21a8.75,8.75,0,0,1,15,0l87.45,151.87A7.59,7.59,0,0,1,222.93,203.8ZM120,144V104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,180Z",
  "WarningCircle": "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm-8-80V80a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,172Z"
};
// Lucy's lockup (the Atlas mark and the word Lucy), as the library draws it: lucyPart.logo() draws it
const lucyLogo = {"viewBox":"0 0 1128 400","paths":["M196.052 12.9381C198.173 11.7659 200.736 13.0644 201.276 15.4267L216.03 80.0578C216.453 81.9081 215.465 83.7781 213.753 84.5979C183.655 99.014 181.38 134.715 187.777 158.353C190.681 169.084 194.905 179.735 198.262 187.431C201.126 179.416 205.623 167.788 211.03 157.101C229.752 120.096 280.979 51.8025 329.171 65.6841C331.499 66.3548 332.394 69.086 331.105 71.1377L295.837 127.272C294.827 128.879 292.807 129.503 291.017 128.872C259.54 117.783 232.687 141.419 220.496 162.657C214.597 172.933 209.822 184.205 206.762 192.139C214.412 188.466 226.659 182.946 238.882 178.936C278.287 166.008 362.801 153.94 387.062 197.833C388.234 199.954 386.935 202.517 384.573 203.056L319.942 217.812C318.092 218.234 316.222 217.246 315.402 215.534C300.986 185.436 265.285 183.161 241.647 189.558C231.113 192.408 220.657 196.53 212.997 199.856C220.923 202.73 231.797 207.007 241.84 212.088C278.845 230.811 347.139 282.038 333.257 330.23C332.586 332.558 329.855 333.453 327.803 332.164L271.669 296.896C270.062 295.886 269.439 293.865 270.069 292.075C281.158 260.599 257.522 233.746 236.285 221.555C226.643 216.02 216.124 211.475 208.309 208.407C211.951 216.1 216.994 227.501 220.728 238.882C233.656 278.287 245.723 362.801 201.83 387.062C199.71 388.234 197.146 386.935 196.607 384.573L181.852 319.942C181.429 318.092 182.417 316.222 184.129 315.402C214.227 300.986 216.502 265.285 210.105 241.647C207.201 230.916 202.977 220.264 199.62 212.569C196.756 220.584 192.26 232.212 186.853 242.899C168.13 279.904 116.904 348.197 68.7114 334.316C66.383 333.645 65.4886 330.914 66.7776 328.862L102.045 272.728C103.055 271.121 105.076 270.497 106.866 271.128C138.342 282.216 165.196 258.581 177.387 237.343C182.575 228.305 186.893 218.497 189.94 210.867C182.319 214.425 171.709 219.034 161.118 222.509C121.712 235.437 37.1992 247.504 12.9381 203.611C11.7659 201.491 13.0645 198.927 15.4267 198.388L80.058 183.633C81.9083 183.21 83.7781 184.198 84.5979 185.91C99.014 216.008 134.715 218.283 158.353 211.886C169.289 208.927 180.142 204.596 187.869 201.21C179.853 198.388 167.415 193.665 156.042 187.911C119.037 169.189 50.7437 117.962 64.6254 69.7701C65.2961 67.4418 68.0273 66.5471 70.079 67.8361L126.213 103.104C127.82 104.114 128.444 106.135 127.813 107.925C116.725 139.401 140.36 166.254 161.598 178.445C171.24 183.98 181.758 188.525 189.573 191.593C185.931 183.9 180.888 172.498 177.155 161.118C164.227 121.712 152.159 37.1992 196.052 12.9381Z","M471.5 305V95H507.5V272.9H628.1V305H471.5ZM690.707 308C656.207 308 639.707 284.6 639.707 252.2V155H674.207V247.1C674.207 268.7 683.207 279.8 700.007 279.8H702.407C720.407 279.8 736.307 262.1 736.307 237.5V155H770.807V305H736.307V280.7C728.507 296.3 712.307 308 690.707 308ZM876.487 308C833.287 308 804.487 276.2 804.487 230C804.487 183.8 833.287 152 876.487 152C913.387 152 938.287 170.9 941.287 206.3H906.787C904.387 191 894.187 180.2 877.687 180.2H875.287C850.087 180.2 838.987 203.3 838.987 230C838.987 256.7 850.087 279.8 875.287 279.8H877.687C894.187 279.8 904.387 269 906.787 253.7H941.287C938.287 289.1 913.387 308 876.487 308ZM954.597 363.5V333.2H995.4C1007.1 333.2 1010.1 330.2 1010.1 318.8V297.2L945.597 155H983.697L1026.9 254.6L1068.3 155H1105.8L1042.8 295.7V327.5C1042.8 351.2 1030.5 363.5 1007.1 363.5H954.597Z"],"wordX":20};
// the colours Lucy's cards give a thing, wherever it is drawn: a night's stages (in their order), a meal's macros
const lucyColor = {
  "stage": {
    "deep": "var(--c-sky)",
    "rem": "var(--pulse)",
    "light": "var(--c-lavander)",
    "awake": "var(--c-stone)"
  },
  "stageOrder": [
    "deep",
    "rem",
    "light",
    "awake"
  ],
  "macro": {
    "carbs": "var(--c-warm)",
    "protein": "var(--c-lime)",
    "fat": "var(--c-sage)"
  }
};
