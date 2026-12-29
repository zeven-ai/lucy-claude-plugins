// The ride as Lucy's activity card draws it, on the Activities page, without the map. Everything else is the
// card's own: its chips, the elevation lane coloured by grade, a lane per recorded channel (power with its
// peaks, speed, heart rate, cadence, torque), one cursor with a dot on every lane and a floating tooltip, and
// the drag (two taps on a phone) that selects a stretch, shows its numbers and zooms every lane to it.
//
// Ported from zeven-mcp main (cacbee233, 13 Dec 2026). When the card changes there, change it here the same way:
//   packages/mcp/src/apps/activityCanvas/widget.ts   the lanes, the scrubber, the section select, the styles
//   packages/mcp/src/apps/activityCanvas/courseMath.ts   timeWeightedMean, sectionTotals
//   packages/mcp/src/apps/activityCanvas/text.ts   the English words
//   packages/mcp/src/userDb.ts getCanvasSeries   what a series holds (the ride_card dataset asks for the same)
// What differs, and why:
//   - no map, so the control that clears a committed section stands at the end of the chips' row;
//   - the series comes through Activity_Replay (the card's own tool is not open to a page), packed into one
//     row because a replay answers 200 rows at most;
//   - a distance that never advances (a trainer that writes 0 km) is no distance axis, and a channel written
//     as 0 from start to end is not a lane: the card's rule is that what was not recorded is absent.
// Honesty, as the card: a channel the device never recorded is absent; a gap in the recording breaks the line.
const RideCard = (() => {
  const W = 700;
  const CHANNELS = [
    { key: 'power_w', id: 'Power', label: 'Power', unit: 'W', color: 'var(--c-sky)', dec: 0 },
    { key: 'speed_kmh', id: 'Speed', label: 'Speed', unit: 'km/h', color: 'var(--c-lavander)', dec: 1 },
    { key: 'hr_bpm', id: 'Heartrate', label: 'Heart rate', unit: 'bpm', color: 'var(--c-sage)', dec: 0 },
    { key: 'cadence', id: 'Cadence', label: 'Cadence', unit: 'rpm', color: 'var(--c-rise)', dec: 0 },
    { key: 'torque_nm', id: 'Torque', label: 'Torque', unit: 'N·m', color: 'var(--c-warm)', dec: 1 },
  ];
  // the card's words (text.ts, English)
  const TEXT = {
    clearSelection: 'Clear selection', elevation: 'Elevation', hrShort: 'HR', distance: 'Distance', time: 'Time',
    laneStats: (max, avg) => `${max} max · ${avg} avg.`, pct: (v) => `${v}%`,
    section: { duration: 'Duration', gain: 'Elevation gain', loss: 'Elevation loss', grade: 'Avg grade', power: 'Avg power', speed: 'Avg speed', hr: 'Avg HR', cadence: 'Avg cadence' },
    noChannels: 'The recorded channels are not available for this activity.',
  };
  // the card's icons (lucyUi.ts ICON_PATH: Phosphor regular)
  const ICON_PATH = {
    path: 'M200,168a32.06,32.06,0,0,0-31,24H72a32,32,0,0,1,0-64h96a40,40,0,0,0,0-80H72a8,8,0,0,0,0,16h96a24,24,0,0,1,0,48H72a48,48,0,0,0,0,96h97a32,32,0,1,0,31-40Zm0,48a16,16,0,1,1,16-16A16,16,0,0,1,200,216Z',
    mountains: 'M164,80a28,28,0,1,0-28-28A28,28,0,0,0,164,80Zm0-40a12,12,0,1,1-12,12A12,12,0,0,1,164,40Zm90.88,155.92-54.56-92.08A15.87,15.87,0,0,0,186.55,96h0a15.85,15.85,0,0,0-13.76,7.84L146.63,148l-44.84-76.1a16,16,0,0,0-27.58,0L1.11,195.94A8,8,0,0,0,8,208H248a8,8,0,0,0,6.88-12.08ZM88,80l23.57,40H64.43ZM22,192l33-56h66l18.74,31.8,0,0L154,192Zm150.57,0-16.66-28.28L186.55,112,234,192Z',
    timer: 'M128,40a96,96,0,1,0,96,96A96.11,96.11,0,0,0,128,40Zm0,176a80,80,0,1,1,80-80A80.09,80.09,0,0,1,128,216ZM173.66,90.34a8,8,0,0,1,0,11.32l-40,40a8,8,0,0,1-11.32-11.32l40-40A8,8,0,0,1,173.66,90.34ZM96,16a8,8,0,0,1,8-8h48a8,8,0,0,1,0,16H104A8,8,0,0,1,96,16Z',
    x: 'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z',
  };
  const icon = (name, cls = 'meta-ic') => `<svg class="${cls}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="${ICON_PATH[name] || ''}"></path></svg>`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const whole = (n) => String(n);
  const fixed = (v, dec) => v.toFixed(dec);
  const fmtClock = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return `${h}:${String(m).padStart(2, '0')}`; };

  // ---------- courseMath.ts ----------
  // A bucket's value describes the interval ending at its timestamp. Used by both the lane head and the selected
  // section, so their averages cannot disagree.
  function timeWeightedMean(times, chan, i0 = 0, i1 = times.length - 1) {
    if (!chan) return null;
    let sum = 0, seconds = 0;
    for (let i = Math.max(i0 + 1, 1); i <= i1; i++) {
      const value = chan[i];
      if (value == null) continue;
      const dt = times[i] - times[i - 1];
      if (dt <= 0) continue;
      sum += value * dt; seconds += dt;
    }
    return seconds ? sum / seconds : null;
  }
  // the section's numbers over buckets [i0, i1]: distance and clock from the endpoints, gain and loss from the
  // drawn profile's deltas, the grade from the gain, every channel average weighted by the bucket's seconds
  function sectionTotals(s, i0, i1) {
    const t0 = s.t_s[i0], t1 = s.t_s[i1], distKm = s.km ? s.km[i1] - s.km[i0] : null;
    let gain = 0, loss = 0;
    if (s.alt_m) for (let i = i0 + 1; i <= i1; i++) {
      const a = s.alt_m[i], b = s.alt_m[i - 1];
      if (a == null || b == null) continue;
      if (a > b) gain += a - b; else loss += b - a;
    }
    const wavg = (chan) => timeWeightedMean(s.t_s, chan, i0, i1);
    return { distKm, t0, t1, gain: s.alt_m ? gain : null, loss: s.alt_m ? loss : null,
      grade: s.alt_m && distKm != null && distKm > 0.2 ? (gain / (distKm * 1000)) * 100 : null,
      power: wavg(s.power_w), speed: wavg(s.speed_kmh), hr: wavg(s.hr_bpm), cad: wavg(s.cadence) };
  }

  // ---------- the series (userDb.ts getCanvasSeries), from the ride_card dataset's one row ----------
  function series(row, { ride = false } = {}) {
    if (!row) return null;
    const list = (v) => { if (typeof v === 'string') { try { v = JSON.parse(v); } catch { v = null; } } return Array.isArray(v) ? v.map((x) => (x == null || x === '' || Number.isNaN(+x) ? null : +x)) : null; };
    const t = list(row.t_s);
    if (!t || t.length < 2 || t.some((x) => x == null)) return null;
    // a channel is served only if the device recorded it: on more than 5 % of the samples
    const n = +row.n || 0, has = (c) => n > 0 && (+c || 0) / n > 0.05;
    const col = (key, c) => { const a = has(c) ? list(row[key]) : null; return a && a.length === t.length && a.some((v) => v != null && v !== 0) ? a : null; };
    // the distance axis must be monotonic: forward-filled through pauses, device resets clamped
    let km = null;
    if (has(row.c_km)) {
      const raw = list(row.km) || []; let last = 0;
      km = t.map((_, i) => { const v = raw[i]; if (v != null && v >= last) last = v; return last; });
      if (!(km[km.length - 1] >= 0.1)) km = null;
    }
    const power = col('power_w', row.c_pw), cadence = col('cadence', row.c_cad);
    // torque is derived, never recorded: P·60 / (2π·rpm) on the bucket averages, on a bike only
    const torque = ride && power && cadence ? power.map((p, i) => { const c = cadence[i]; return p != null && c != null && c > 10 ? Math.round(((p * 60) / (2 * Math.PI * c)) * 10) / 10 : null; }) : null;
    const peaks = power ? list(row.power_max_w) : null;
    return { points: t.length, n_samples: n, axis: km ? 'km' : 't_s', t_s: t, km, alt_m: col('alt_m', row.c_alt), power_w: power,
      power_max_w: peaks && peaks.length === t.length ? peaks : null, hr_bpm: col('hr_bpm', row.c_hr), speed_kmh: col('speed_kmh', row.c_sp), cadence, torque_nm: torque };
  }

  // ---------- widget.ts: the lanes ----------
  // Gap-aware segments: a null bucket ends the current segment (no bridge across pauses).
  function segmentsOf(xs, ys) {
    const segs = []; let cur = [];
    for (let i = 0; i < xs.length; i++) {
      const y = ys[i];
      if (y == null) { if (cur.length > 1) segs.push(cur); cur = []; } else cur.push([xs[i], y]);
    }
    if (cur.length > 1) segs.push(cur);
    return segs;
  }
  // the elevation map: grade-coloured profile (blue downhill, pale flat, orange and red climbs)
  const GRADE_RAMP = [[-10, [47, 113, 255]], [-9, [66, 126, 253]], [-8, [85, 139, 252]], [-7, [105, 152, 250]], [-6, [124, 165, 249]], [-5, [144, 178, 248]], [-4, [163, 191, 246]], [-3, [182, 204, 244]], [-2, [202, 217, 243]], [-1, [218, 227, 241]], [-0.5, [227, 233, 241]], [0, [241, 243, 241]], [0.5, [242, 238, 211]], [1, [242, 236, 196]], [2, [244, 232, 168]], [3, [247, 213, 136]], [4, [251, 194, 105]], [5, [255, 175, 74]], [6, [252, 158, 71]], [7, [249, 142, 68]], [8, [246, 125, 65]], [9, [243, 109, 62]], [10, [241, 93, 60]]];
  function gradeColor(g) {
    const v = Math.max(-10, Math.min(10, g));
    let lo = GRADE_RAMP[0], hi = GRADE_RAMP[GRADE_RAMP.length - 1];
    for (let i = 1; i < GRADE_RAMP.length; i++) if (GRADE_RAMP[i][0] >= v) { hi = GRADE_RAMP[i]; lo = GRADE_RAMP[i - 1]; break; }
    const t = (v - lo[0]) / (hi[0] - lo[0] || 1);
    const c = [0, 1, 2].map((k) => Math.round(lo[1][k] + (hi[1][k] - lo[1][k]) * t));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }
  // one column per viewBox pixel: the profile resampled, the grade from a ±4 px smoothed slope, a horizontal
  // gradient of grade colours under a vertical fade, a coloured trace on top
  function elevMap(xs, ys, xMax, top, plotH, yOf, gid, xline) {
    const a = W, sum = new Array(a).fill(0), cnt = new Array(a).fill(0);
    for (let o = 0; o < xs.length; o++) {
      const y = ys[o];
      if (y == null) continue;
      const c = Math.min(a - 1, Math.max(0, Math.floor((xs[o] / xMax) * a)));
      sum[c] += y; cnt[c] += 1;
    }
    const filled = [];
    for (let o = 0; o < a; o++) if (cnt[o]) filled.push(o);
    if (filled.length < 2) return null;
    const v = new Array(a).fill(0);
    for (let o = 0; o < a; o++) {
      if (cnt[o]) { v[o] = sum[o] / cnt[o]; continue; }
      let lo = -1, hi = -1;
      for (const n of filled) { if (n < o) lo = n; if (n > o) { hi = n; break; } }
      if (lo < 0) v[o] = sum[hi] / cnt[hi];
      else if (hi < 0) v[o] = sum[lo] / cnt[lo];
      else { const t = (o - lo) / (hi - lo); v[o] = (sum[lo] / cnt[lo]) * (1 - t) + (sum[hi] / cnt[hi]) * t; }
    }
    const mPerCol = (xMax / a) * 1e3;
    const grade = v.map((_, y) => ((v[Math.min(a - 1, y + 1)] - v[Math.max(0, y - 1)]) / (2 * mPerCol)) * 100);
    const half = 4;
    const smooth = grade.map((_, y) => { let acc = 0, n = 0; for (let c = Math.max(0, y - half); c <= Math.min(a - 1, y + half); c++) { acc += grade[c]; n++; } return acc / n; });
    const bottom = top + plotH, k = v.map((o) => yOf(o));
    const pts = [`0,${k[0].toFixed(1)}`];
    for (let o = 0; o < a; o++) pts.push(`${(o + 0.5).toFixed(1)},${k[o].toFixed(1)}`);
    pts.push(`${a},${k[a - 1].toFixed(1)}`);
    const clip = `M0,${bottom}L${pts.join('L')}L${a},${bottom}Z`;
    let stops = '', trace = '', runStart = 0, runColor = gradeColor(smooth[0]);
    for (let o = 1; o <= a; o++) {
      const c = o < a ? gradeColor(smooth[o]) : '';
      if (c !== runColor || o === a) {
        stops += `<stop offset="${((runStart / a) * 100).toFixed(2)}%" stop-color="${runColor}"/><stop offset="${((o / a) * 100).toFixed(2)}%" stop-color="${runColor}"/>`;
        runStart = o; runColor = c;
      }
      if (o < a) trace += `<line x1="${(o - 0.5).toFixed(1)}" y1="${k[o - 1].toFixed(1)}" x2="${(o + 0.5).toFixed(1)}" y2="${k[o].toFixed(1)}" stroke="${gradeColor(smooth[o])}"/>`;
    }
    return `<defs>
      <clipPath id="${gid}-clip"><path d="${clip}"/></clipPath>
      <linearGradient id="${gid}-h" x1="0" y1="0" x2="${a}" y2="0" gradientUnits="userSpaceOnUse">${stops}</linearGradient>
      <linearGradient id="${gid}-fade" x1="0" y1="${top}" x2="0" y2="${bottom}" gradientUnits="userSpaceOnUse">
        <stop offset="0" style="stop-color:var(--bg-surface);stop-opacity:var(--elev-fade-top)"/>
        <stop offset="0.5" style="stop-color:var(--bg-surface);stop-opacity:var(--elev-fade-top)"/>
        <stop offset="1" style="stop-color:var(--bg-surface);stop-opacity:var(--elev-fade-bottom)"/>
      </linearGradient></defs>
      <g clip-path="url(#${gid}-clip)">
        <rect x="0" y="${top}" width="${a}" height="${plotH}" fill="url(#${gid}-h)"/>
        <rect x="0" y="${top}" width="${a}" height="${plotH}" fill="url(#${gid}-fade)"/>
      </g>
      <g class="elev-trace" fill="none" stroke-width="1" stroke-linecap="round" vector-effect="non-scaling-stroke">${trace}</g>
      ${xline}`;
  }
  // one lane: head (label and max · avg) and the plot; elevation is 120px tall with the grade map (on a km axis),
  // every other channel 48px with a tinted area and its line
  function laneRow(xs, ys, opts) {
    const h = opts.elev ? 120 : 48, top = opts.elev ? 8 : 6, plotH = opts.elev ? 100 : 38, bottom = top + plotH;
    const xMax = xs[xs.length - 1] || 1;
    const vals = ys.filter((v) => v != null), maxVals = (opts.max || []).filter((v) => v != null);
    const yMax = Math.max(...vals, ...(maxVals.length ? maxVals : [Number.NEGATIVE_INFINITY]));
    const yMin = opts.elev ? Math.min(...vals) : 0;
    const span = Math.max(yMax - yMin, 1e-9);
    const avg = timeWeightedMean(opts.times, ys);
    const px = (x) => ((x / xMax) * W).toFixed(1);
    const yOf = (y) => top + plotH - ((y - yMin) / span) * plotH;
    const py = (y) => yOf(y).toFixed(1);
    const segs = segmentsOf(xs, ys);
    const line = segs.map((seg) => seg.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x)},${py(y)}`).join('')).join('');
    const area = segs.map((seg) => { const first = seg[0], last = seg[seg.length - 1]; return `M${px(first[0])},${bottom}${seg.map(([x, y]) => `L${px(x)},${py(y)}`).join('')}L${px(last[0])},${bottom}Z`; }).join('');
    const maxLine = (opts.max ? segmentsOf(xs, opts.max) : []).map((seg) => seg.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x)},${py(y)}`).join('')).join('');
    // the ids of the gradients are this page's own (rc-), so no other chart's defs answer to them
    const gid = `rc-g${opts.id.replace(/\W/g, '')}`;
    const lineAttrs = `fill="none" style="stroke:${opts.color}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"`;
    const xline = `<rect class="xline" x="0" y="${bottom}" width="${W}" height="1"/>`;
    const plainArea = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color:${opts.color};stop-opacity:0.28"/>
        <stop offset="1" style="stop-color:${opts.color};stop-opacity:0.04"/>
      </linearGradient></defs>
      <path d="${area}" fill="url(#${gid})"/>
      <path d="${line}" ${lineAttrs}/>
      ${xline}`;
    const inner = opts.elev
      ? ((opts.kmAxis ? elevMap(xs, ys, xMax, top, plotH, yOf, gid, xline) : null) ?? plainArea)
      : `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color:var(--bg-surface);stop-opacity:0.8"/>
        <stop offset="1" style="stop-color:var(--bg-surface);stop-opacity:1"/>
      </linearGradient></defs>
      <path d="${area}" style="fill:${opts.color}"/>
      <path d="${area}" fill="url(#${gid})"/>
      ${xline}
      ${maxLine ? `<path d="${maxLine}" fill="none" style="stroke:${opts.color};stroke-opacity:0.12" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}
      <path d="${line}" ${lineAttrs}/>`;
    const row = el('div', 'lane');
    row.innerHTML = `
    <div class="lane-head"><span>${esc(opts.label)} (${opts.unit})</span>
      <span class="lane-stats">${esc(TEXT.laneStats(fixed(yMax, opts.dec), avg != null ? fixed(avg, opts.dec) : '–'))}</span></div>
    <div class="plot"><svg viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" style="height:${h}px">${inner}</svg></div>`;
    return { row, meta: { chan: ys, plot: row.querySelector('.plot'), yOf, color: opts.color } };
  }

  // the drag's listeners on the window belong to the ride on the page: the next ride takes them over
  let winHandlers = null;

  // ---------- widget.ts render(), without its header and its map ----------
  // facts: the card's chips as [icon name or null, words]; s: a series, or null when the ride has no recording
  function mount(box, s, { facts = [] } = {}) {
    if (winHandlers) { window.removeEventListener('mouseup', winHandlers.up); window.removeEventListener('mousemove', winHandlers.move); winHandlers = null; }
    style();
    const flow = el('div', 'zv-ride');
    box.replaceChildren(flow);
    const head = el('div', 'rc-head');
    head.innerHTML = `<div class="chips mapchips">${facts.map(([ic, label]) => `<span class="chip">${ic ? icon(ic) : ''}${esc(label)}</span>`).join('')}</div>`;
    // the control that clears a committed section: on the card it stands on the map
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button'; resetBtn.className = 'map-reset'; resetBtn.hidden = true;
    resetBtn.setAttribute('aria-label', TEXT.clearSelection); resetBtn.title = TEXT.clearSelection;
    resetBtn.innerHTML = icon('x', '');
    head.appendChild(resetBtn);
    flow.appendChild(head);
    if (!s) { flow.appendChild(el('div', 'note', esc(TEXT.noChannels))); return; }

    const xs = s.axis === 'km' && s.km ? s.km : s.t_s;
    const body = el('div', 'charts');
    flow.appendChild(body);
    const metas = [];
    const band = el('div', 'band'); band.style.display = 'none';
    const cursor = el('div', 'cursorbar'); cursor.style.display = 'none';
    const dots = el('div', 'dots');
    body.append(band, cursor, dots);
    const axis = el('div', 'axis');
    flow.appendChild(axis);
    // the tooltip floats over the charts beside the cursor; one dot per lane marks the value under the cursor
    const tip = el('div', 'tip'); tip.style.display = 'none';
    flow.appendChild(tip);
    const panel = el('div', 'panel'); panel.style.display = 'none';
    flow.appendChild(panel);

    // the visible window of buckets: the whole ride at rest (origin 0), the committed section once zoomed
    const last = xs.length - 1;
    let win = [0, last];
    const full = () => win[0] === 0 && win[1] === last;
    const org = () => (win[0] === 0 ? 0 : xs[win[0]]);
    const span = () => Math.max(xs[win[1]] - org(), 1e-9);
    const sl = (c) => (c ? c.slice(win[0], win[1] + 1) : null);
    // the lanes over the window: laneRow re-fits y and the grade map resamples the window's columns (a real
    // zoom); lane heads read the window's max · avg; metas keep the whole channel so the scrubber indexes by bucket
    const drawLanes = () => {
      for (const r of Array.from(body.querySelectorAll('.lane'))) r.remove();
      metas.length = 0;
      const o = org();
      const xsW = xs.slice(win[0], win[1] + 1).map((x) => x - o);
      const add = (lane, chan) => { lane.meta.chan = chan; body.insertBefore(lane.row, band); metas.push(lane.meta); };
      if (s.alt_m) add(laneRow(xsW, sl(s.alt_m), { label: TEXT.elevation, id: 'Elevation', unit: 'm', color: 'var(--pulse)', dec: 0, elev: true, kmAxis: s.axis === 'km', times: s.t_s.slice(win[0], win[1] + 1) }), s.alt_m);
      for (const ch of CHANNELS) {
        const ys = s[ch.key];
        if (!ys) continue;
        add(laneRow(xsW, sl(ys), { label: ch.label, id: ch.id, unit: ch.unit, color: ch.color, dec: ch.dec, elev: false, times: s.t_s.slice(win[0], win[1] + 1), max: ch.key === 'power_w' && s.power_max_w ? sl(s.power_max_w) : undefined }), ys);
      }
      axis.innerHTML = '';
      const ticks = 5, dec = !full() && span() < 20 ? 1 : 0;
      for (let i = 0; i <= ticks; i++) {
        const v = o + (span() / ticks) * i;
        axis.appendChild(el('span', 'tick', s.axis === 'km' ? `${v.toFixed(dec)} km` : fmtClock(v)));
      }
    };
    drawLanes();

    // section select (the Lucy drag): drag across the charts for a shaded band on every lane; release commits
    // the section (the lanes zoom to it), a plain click clears. Averages are weighted by each bucket's seconds.
    let dragFrom = null, dragY = 0, drew = false, selection = null, tapIdx = null;
    const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
    const idxAt = (fx) => { const x = org() + fx * span(); for (let i = win[0]; i <= win[1]; i++) if (xs[i] >= x) return i; return win[1]; };
    const xOf = (i) => (xs[i] - org()) / span();
    const idxAtClient = (clientX) => { const rect = body.getBoundingClientRect(); return idxAt(clamp01((clientX - rect.left) / rect.width)); };
    const hideScrub = () => { tip.style.display = 'none'; cursor.style.display = 'none'; dots.innerHTML = ''; };
    const showSelection = () => {
      if (!selection) { band.style.display = 'none'; panel.style.display = 'none'; resetBtn.hidden = true; return; }
      const [i0, i1] = selection;
      const zoomed = win[0] === i0 && win[1] === i1;
      resetBtn.hidden = !zoomed;
      // committed: the charts are the section, no docked panel; the control at the chips' end clears it
      if (zoomed) { band.style.display = 'none'; panel.style.display = 'none'; return; }
      band.style.display = 'block';
      band.style.left = `${xOf(i0) * 100}%`;
      band.style.width = `${(xOf(i1) - xOf(i0)) * 100}%`;
      const t = sectionTotals(s, i0, i1), w = TEXT, sec = w.section, rows = [];
      if (t.distKm != null && t.distKm > 0) rows.push([w.distance, `${t.distKm.toFixed(1)} km`]);
      rows.push([w.time, `${fmtClock(t.t0)} – ${fmtClock(t.t1)}`]);
      rows.push([sec.duration, fmtClock(t.t1 - t.t0)]);
      if (t.gain != null) rows.push([sec.gain, `${whole(Math.round(t.gain))} m`]);
      if (t.loss != null) rows.push([sec.loss, `${whole(Math.round(t.loss))} m`]);
      if (t.grade != null) rows.push([sec.grade, w.pct(t.grade.toFixed(1))]);
      if (t.power != null) rows.push([sec.power, `${whole(Math.round(t.power))} W`]);
      if (t.speed != null) rows.push([sec.speed, `${t.speed.toFixed(1)} km/h`]);
      if (t.hr != null) rows.push([sec.hr, `${whole(Math.round(t.hr))} bpm`]);
      if (t.cad != null) rows.push([sec.cadence, `${whole(Math.round(t.cad))} rpm`]);
      panel.innerHTML = `<div class="tiprows">${rows.map(([k, v]) => `<span class="tl">${esc(k)}</span><span class="tv">${esc(v)}</span>`).join('')}</div>`;
      panel.style.display = 'block';
      panel.style.visibility = 'hidden';
      // beside the band while brushing
      const bodyW = body.offsetWidth, pw = panel.offsetWidth, left = band.offsetLeft;
      let x = band.offsetLeft + band.offsetWidth, radius = '0 8px 8px 0';
      panel.style.borderLeftWidth = '0'; panel.style.borderRightWidth = '1px';
      if (x + pw > bodyW) { x = Math.max(0, left - pw); radius = '8px 0 0 8px'; panel.style.borderLeftWidth = '1px'; panel.style.borderRightWidth = '0'; }
      panel.style.borderRadius = radius;
      panel.style.left = `${body.offsetLeft + x}px`;
      const ph = panel.offsetHeight, bh = body.offsetHeight;
      // the floating panel's top edge never rises above the band's (2px, like the cursor line)
      const y = Math.min(Math.max(dragY - ph - 8, 2), Math.max(2, bh - ph));
      panel.style.top = `${body.offsetTop + y}px`;
      panel.style.visibility = '';
    };
    const clear = () => { selection = null; if (!full()) { win = [0, last]; drawLanes(); } showSelection(); };
    const commit = () => { if (!selection) { clear(); return; } win = selection; drawLanes(); hideScrub(); showSelection(); };
    resetBtn.addEventListener('click', () => clear());
    body.addEventListener('mousedown', (ev) => {
      const rect = body.getBoundingClientRect();
      dragFrom = clamp01((ev.clientX - rect.left) / rect.width);
      drew = false;
      ev.preventDefault();
    });
    winHandlers = {
      up: () => { if (dragFrom == null) return; dragFrom = null; if (drew && selection) commit(); else clear(); },
      move: (ev) => {
        if (dragFrom == null) return;
        const rect = body.getBoundingClientRect();
        const fx = clamp01((ev.clientX - rect.left) / rect.width);
        dragY = Math.min(Math.max(ev.clientY - rect.top, 0), body.offsetHeight);
        const f0 = Math.min(dragFrom, fx), f1 = Math.max(dragFrom, fx);
        selection = null;
        if (f1 - f0 > 0.01) {
          const i0 = idxAt(f0), i1 = Math.min(win[1], Math.max(idxAt(f1), i0 + 1));
          if (i1 > i0) { selection = [i0, i1]; drew = true; }
        }
        hideScrub();
        showSelection();
      },
    };
    window.addEventListener('mouseup', winHandlers.up);
    window.addEventListener('mousemove', winHandlers.move);

    // one scrub renderer for every input: mouse hover, touch hold-drag, tap
    const scrubIdx = (idx, clientY) => {
      const rect = body.getBoundingClientRect();
      const snapped = xOf(idx);
      cursor.style.display = 'block';
      cursor.style.left = `${snapped * 100}%`;
      if (selection) { dots.innerHTML = ''; return; } // the panel owns the stage while a section is selected
      const cx = snapped * rect.width;
      let dotHtml = '';
      for (const m of metas) {
        const v = m.chan[idx];
        if (v == null) continue;
        const top = m.plot.offsetTop + m.yOf(v);
        dotHtml += `<div class="fdot" style="left:${(cx - 4).toFixed(1)}px;top:${(top - 4).toFixed(1)}px;background:${m.color}"></div>`;
      }
      dots.innerHTML = dotHtml;
      const w = TEXT, rows = [];
      if (s.axis === 'km') rows.push(`<span class="tl">${esc(w.distance)}</span><span class="tv">${xs[idx].toFixed(1)} km</span>`);
      rows.push(`<span class="tl">${esc(w.time)}</span><span class="tv">${fmtClock(s.t_s[idx])} h</span>`);
      const altV = s.alt_m ? s.alt_m[idx] : null;
      if (altV != null) rows.push(`<span class="tl">${esc(w.elevation)}</span><span class="tv">${esc(whole(altV))} m</span>`);
      for (const ch of CHANNELS) {
        const v = s[ch.key] ? s[ch.key][idx] : null;
        if (v != null) rows.push(`<span class="tl">${esc(ch.key === 'hr_bpm' ? w.hrShort : ch.label)}</span><span class="tv">${fixed(v, ch.dec)} ${ch.unit}</span>`);
      }
      tip.innerHTML = rows.join('');
      tip.style.display = 'grid';
      tip.style.visibility = 'hidden';
      const bodyW = rect.width, bh = body.offsetHeight, gx = snapped * bodyW, tw = tip.offsetWidth, th = tip.offsetHeight;
      let x = gx + 1, radius = '0 8px 8px 0';
      if (x + tw > bodyW) { x = gx - tw - 1; radius = '8px 0 0 8px'; }
      if (x < 0) { x = 4; radius = '8px'; }
      const my = Math.min(Math.max(clientY - rect.top, 0), bh);
      const y = Math.min(Math.max(my - th - 8, 2), Math.max(2, bh - th));
      tip.style.borderRadius = radius;
      tip.style.left = `${body.offsetLeft + x}px`;
      tip.style.top = `${body.offsetTop + y}px`;
      tip.style.visibility = '';
    };
    const scrubAt = (clientX, clientY) => { if (dragFrom != null) return; scrubIdx(idxAtClient(clientX), clientY); };
    body.addEventListener('mousemove', (ev) => scrubAt(ev.clientX, ev.clientY));

    // touch: a quick swipe stays a scroll (touch-action: pan-y); holding 250 ms arms the scrub, and the page
    // holds still until the finger lifts. A clean tap is a one-shot scrub. Selecting on touch is tap-tap: the
    // first clean tap parks the cursor, a second one at least 2 buckets away commits the section between
    // them; a clean tap while a section exists clears it.
    const HOLD_MS = 250, HOLD_SLOP_PX = 10;
    let holdTimer = null, scrubPointer = null, downAt = [0, 0], lastTouch = [0, 0], movedPastSlop = false;
    body.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse') return;
      ev.preventDefault(); // no compatibility mouse events: the drag-select mousedown must not fire for a touch
      downAt = [ev.clientX, ev.clientY]; lastTouch = downAt; movedPastSlop = false;
      const id = ev.pointerId;
      holdTimer = setTimeout(() => {
        holdTimer = null; tapIdx = null; scrubPointer = id;
        try { body.setPointerCapture(id); } catch { /* the touch ended before the hold fired */ }
        scrubAt(lastTouch[0], lastTouch[1]);
      }, HOLD_MS);
    });
    body.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'mouse') return;
      lastTouch = [ev.clientX, ev.clientY];
      if (scrubPointer === ev.pointerId) { scrubAt(ev.clientX, ev.clientY); return; }
      if (holdTimer != null && Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > HOLD_SLOP_PX) { movedPastSlop = true; clearTimeout(holdTimer); holdTimer = null; } // a scroll, not a scrub
    });
    const endTouch = (ev) => {
      if (ev.pointerType === 'mouse') return;
      if (movedPastSlop || ev.type !== 'pointerup') tapIdx = null; // a scroll or a cancel un-parks
      if (holdTimer != null) {
        clearTimeout(holdTimer); holdTimer = null;
        if (!movedPastSlop && ev.type === 'pointerup') {
          if (selection) { clear(); tapIdx = null; }
          else {
            const idx = idxAtClient(ev.clientX);
            if (tapIdx != null && Math.abs(idx - tapIdx) >= 2) { selection = [Math.min(idx, tapIdx), Math.max(idx, tapIdx)]; tapIdx = null; commit(); }
            else { tapIdx = idx; scrubAt(ev.clientX, ev.clientY); }
          }
        }
      }
      if (scrubPointer === ev.pointerId) { scrubPointer = null; try { body.releasePointerCapture(ev.pointerId); } catch { /* released with the touch */ } }
    };
    body.addEventListener('pointerup', endTouch);
    body.addEventListener('pointercancel', endTouch);
    body.addEventListener('touchmove', (ev) => { if (scrubPointer != null) ev.preventDefault(); }, { passive: false });
    body.addEventListener('mouseleave', hideScrub);
  }

  // ---------- the card's styles (widget.ts STYLE and lucyUi.ts LUCY_CSS), under .zv-ride ----------
  const CSS = `
  .zv-ride { position: relative; --elev-fade-top: 0.3; --elev-fade-bottom: 0.6; }
  .zv-ride, .zv-ride *, .zv-ride *::before, .zv-ride *::after { box-sizing: border-box; }
  :root.dark .zv-ride { --elev-fade-top: 0.6; --elev-fade-bottom: 0.9; }
  .zv-ride .elev-trace { mix-blend-mode: multiply; }
  :root.dark .zv-ride .elev-trace { mix-blend-mode: normal; }
  .zv-ride .rc-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 32px; margin-bottom: 12px; }
  .zv-ride .chips { display: flex; gap: 6px; flex-wrap: wrap; }
  .zv-ride .chip { display: inline-flex; align-items: center; gap: 6px; padding: 3px 8px; color: var(--fg-secondary); font-size: 12px; line-height: 16px; font-weight: 500; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .zv-ride .chip:first-child { padding-left: 0; }
  .zv-ride .meta-ic { width: 16px; height: 16px; flex: 0 0 16px; }
  .zv-ride .map-reset { flex: none; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; box-sizing: border-box; background: var(--bg-elevated-1); border: 1px solid var(--border-medium-elevated); border-radius: 8px; box-shadow: var(--shadow-s-hard); color: var(--fg-primary); cursor: pointer; font-family: inherit; }
  .zv-ride .map-reset[hidden] { display: none; }
  .zv-ride .map-reset svg { width: 16px; height: 16px; display: block; }
  .zv-ride .map-reset:hover { background: var(--bg-elevated-2); }
  .zv-ride .map-reset:focus-visible { outline: none; box-shadow: var(--shadow-s-hard), 0 0 0 2px var(--pulse-20); }
  .zv-ride .charts { position: relative; display: flex; flex-direction: column; gap: 10px; cursor: crosshair; user-select: none; -webkit-user-select: none; touch-action: pan-y; }
  .zv-ride .lane-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 10px; line-height: 14px; font-weight: 400; color: var(--alpha-contrast-40); }
  .zv-ride .lane-stats { font-variant-numeric: tabular-nums; }
  .zv-ride .plot svg { display: block; width: 100%; }
  .zv-ride .xline { fill: var(--bg-card-2); pointer-events: none; }
  .zv-ride .axis { display: flex; justify-content: space-between; padding-top: 4px; font-size: 10px; line-height: 14px; color: var(--fg-quaternary); font-variant-numeric: tabular-nums; }
  .zv-ride .tip { position: absolute; grid-template-columns: max-content max-content; column-gap: 16px; row-gap: 2px; min-width: 146px; box-sizing: border-box; background: var(--bg-elevated-1); border: 1px solid var(--border-medium-elevated); box-shadow: var(--shadow-l); border-radius: 8px; padding: 3px 9px; pointer-events: none; z-index: 5; }
  .zv-ride .tiprows { display: grid; grid-template-columns: max-content max-content; column-gap: 16px; row-gap: 2px; }
  .zv-ride .tl { font-size: 12px; line-height: 16px; color: var(--fg-secondary); white-space: nowrap; }
  .zv-ride .tv { font-size: 12px; line-height: 16px; font-weight: 500; color: var(--fg-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .zv-ride .cursorbar { position: absolute; top: 2px; bottom: 0; width: 1px; background: var(--pulse); opacity: 0.85; pointer-events: none; z-index: 3; }
  .zv-ride .dots { position: absolute; inset: 0; pointer-events: none; z-index: 6; }
  .zv-ride .fdot { position: absolute; width: 8px; height: 8px; border-radius: 3px; border: 2px solid var(--bg-surface); filter: drop-shadow(0 1px 1px rgba(17,16,20,0.16)) drop-shadow(0 1px 4px rgba(17,16,20,0.16)); }
  .zv-ride .band { position: absolute; top: 2px; bottom: 0; background: color-mix(in srgb, var(--pulse) 6%, transparent); border-left: 1px solid var(--pulse); border-right: 1px solid var(--pulse); pointer-events: none; z-index: 2; }
  .zv-ride .panel { position: absolute; width: 188px; box-sizing: border-box; background: var(--bg-elevated-1); border: 1px solid var(--border-medium-elevated); box-shadow: var(--shadow-l); border-radius: 8px; padding: 7px 9px; pointer-events: none; z-index: 6; }
  .zv-ride .note { font-size: 12px; line-height: 16px; color: var(--fg-tertiary); padding: 8px 0; }
  @media (hover: none) and (pointer: coarse) {
    .zv-ride .lane-head, .zv-ride .axis { font-size: 12px; line-height: 16px; color: var(--fg-tertiary); }
    .zv-ride .map-reset { width: 44px; height: 44px; border-radius: 22px; }
    .zv-ride .map-reset svg { width: 20px; height: 20px; }
  }`;
  function style() {
    if (document.getElementById('zv-ride-css')) return;
    const st = document.createElement('style');
    st.id = 'zv-ride-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  return { mount, series, sectionTotals, timeWeightedMean, CHANNELS };
})();
