// One activity, opened from the Calendar (or from any page that opens one): what was planned against what was
// done, the analysis chart (every channel in its lane or all in one, over time or distance, laps under it, a drag
// to read any stretch and zoom to it), the laps, the time in zones and, on a ride with power, the force profile.
// A ride reads in watts, with W′ balance; a run reads in pace and grade-adjusted pace, with D′ balance. The
// page's own charts of the activity (power curve, decoupling, kilometre by kilometre…) follow below.
// The same file serves the rider's own page and their coach's view of it (the coach's build rewords "your").
// Reads only: four reads of the one activity (Archive, Activity_Replay), asked when it is opened.
(() => {
  "use strict";
  for (const id of ["act_sum", "act_detail", "act_laps", "act_zones"]) dash.loader(id, { description: "Turns Lucy's table into rows.", fn: ZV.table });
  const SETS = ["act_sum", "act_detail", "act_laps", "act_zones"];

  // ---------- numbers ----------
  const num = (v) => (v == null || v === "" || !Number.isFinite(+v) ? null : +v);
  const DASH = "–";
  const clock = (s) => { if (s == null) return DASH; s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`; };
  const pace = (secPerKm) => { if (secPerKm == null || !Number.isFinite(secPerKm) || secPerKm <= 0 || secPerKm > 3600) return DASH; const s = Math.round(secPerKm); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const short = (s) => { if (s == null) return DASH; s = Math.round(s); return s < 3600 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : clock(s); };
  const paceOf = (kmh) => (kmh && kmh > 0.5 ? 3600 / kmh : null);
  const nf = (d) => new Intl.NumberFormat("en-GB", { maximumFractionDigits: d, minimumFractionDigits: d });
  const fmt = (v, d = 0) => (v == null || !Number.isFinite(v) ? DASH : nf(d).format(v));
  const fam = (sport) => { const k = String(sport || "").toLowerCase(); return /run/.test(k) ? "run" : /ride|cycl|bik/.test(k) ? "ride" : "other"; };
  const wsum = (a, w, i0, i1) => { let s = 0, n = 0; for (let i = i0; i <= i1; i++) { const v = a ? a[i] : null; if (v == null) continue; const k = w[i] || 0; s += v * k; n += k; } return n ? s / n : null; };
  const amax = (a, i0, i1) => { if (!a) return null; let m = null; for (let i = i0; i <= i1; i++) if (a[i] != null && (m == null || a[i] > m)) m = a[i]; return m; };
  const amin = (a, i0, i1) => { if (!a) return null; let m = null; for (let i = i0; i <= i1; i++) if (a[i] != null && (m == null || a[i] < m)) m = a[i]; return m; };
  const quant = (a, q) => { const v = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return v.length ? v[Math.min(v.length - 1, Math.max(0, Math.round(q * (v.length - 1))))] : null; };

  // ---------- the series: the activity_detail row, unpacked ----------
  function series(row, sport) {
    if (!row) return null;
    const list = (v) => { if (typeof v === "string") { try { v = JSON.parse(v); } catch { v = null; } } return Array.isArray(v) ? v.map(num) : null; };
    const t = list(row.t_s);
    if (!t || t.length < 2 || t.some((x) => x == null)) return null;
    const n = num(row.n) || 0, has = (c) => n > 0 && (num(c) || 0) / n > 0.05;
    const col = (k, c) => { const a = has(c) ? list(row[k]) : null; return a && a.length === t.length && a.some((v) => v != null && v !== 0) ? a : null; };
    let sec = list(row.sec);
    if (!sec || sec.length !== t.length) sec = t.map((x, i) => (i ? x - t[i - 1] : x));
    let km = null;
    if (has(row.c_km)) { const raw = list(row.km) || []; let last = 0; km = t.map((_, i) => { const v = raw[i]; if (v != null && v >= last) last = v; return last; }); if (!(km[km.length - 1] >= 0.1)) km = null; }
    const f = fam(sport);
    let cad = col("cadence", row.c_cad);
    // a run's cadence comes per leg from most watches: steps a minute are twice that
    if (cad && f === "run") { const med = quant(cad.filter((x) => x > 20), 0.5); if (med != null && med < 120) cad = cad.map((x) => (x == null ? null : x * 2)); }
    const S = { n: t.length, t, sec, km, alt: col("alt_m", row.c_alt), pw: col("power_w", row.c_pw), pmax: null, hr: col("hr_bpm", row.c_hr), sp: col("speed_kmh", row.c_sp), gap: null, cad, sport: f };
    if (S.pw) { const p = list(row.power_max_w); S.pmax = p && p.length === t.length ? p : null; }
    if (S.sp) { const g = list(row.gap_kmh); S.gap = f === "run" && g && g.length === t.length ? g : null; }
    // the grade of each stretch, from altitude over distance, smoothed over five stretches
    if (S.alt && S.km) {
      const g = t.map((_, i) => { const a = Math.max(0, i - 2), b = Math.min(t.length - 1, i + 2), d = (S.km[b] - S.km[a]) * 1000; return d > 5 && S.alt[a] != null && S.alt[b] != null ? ((S.alt[b] - S.alt[a]) / d) * 100 : null; });
      S.grade = g;
    }
    S.pace = S.sp ? S.sp.map((v) => (v != null && v >= 2 ? 3600 / v : null)) : null;
    S.gapPace = S.gap ? S.gap.map((v, i) => (v != null && S.sp[i] != null && S.sp[i] >= 2 && v >= 2 ? 3600 / v : null)) : null;
    return S;
  }

  // ---------- W′ / D′ balance: the differential model (Skiba): spent above CP, back below it as the gap allows ----------
  function balance(S, model) {
    if (!model) return null;
    const { cp, cap } = model, src = model.of === "power" ? S.pw : S.gap || S.sp;
    if (!src || !(cp > 0) || !(cap > 0)) return null;
    let bal = cap;
    return src.map((v, i) => {
      const dt = S.sec[i] || 0, p = v == null ? 0 : model.of === "power" ? v : v / 3.6;
      if (p > cp) bal -= (p - cp) * dt; else bal += (cp - p) * dt * ((cap - bal) / cap);
      // a balance under nothing is the model outrun (a CP or W′ set too low, or a very hard stretch): it rests at empty
      bal = Math.max(0, Math.min(cap, bal));
      return model.of === "power" ? bal / 1000 : bal;
    });
  }

  // ---------- a stretch's numbers (bins i0..i1) ----------
  function stretch(S, i0, i1, ctx) {
    const t0 = i0 > 0 ? S.t[i0 - 1] : 0, t1 = S.t[i1], secs = t1 - t0;
    const rec = S.sec.slice(i0, i1 + 1).reduce((a, b) => a + (b || 0), 0);
    const dist = S.km ? S.km[i1] - (i0 > 0 ? S.km[i0 - 1] : 0) : null;
    let gain = null, loss = null;
    if (S.alt) { gain = 0; loss = 0; for (let i = Math.max(i0, 1); i <= i1; i++) { const a = S.alt[i], b = S.alt[i - 1]; if (a == null || b == null) continue; if (a > b) gain += a - b; else loss += b - a; } }
    const out = { t0, t1, secs, rec, dist, gain, loss };
    out.hr = wsum(S.hr, S.sec, i0, i1); out.hrMax = amax(S.hr, i0, i1);
    out.cad = S.cad ? wsum(S.cad.map((c) => (c != null && c > 5 ? c : null)), S.sec, i0, i1) : null;
    out.kmh = dist != null && secs > 0 ? dist / (secs / 3600) : wsum(S.sp, S.sec, i0, i1);
    out.kmhMax = amax(S.sp, i0, i1);
    out.vam = gain != null && secs > 60 ? gain / (secs / 3600) : null;
    if (S.pw) {
      out.pw = wsum(S.pw, S.sec, i0, i1); out.pmax = amax(S.pmax || S.pw, i0, i1);
      // normalized power: a 30-second rolling mean over the stretches, to the fourth power and back
      const med = quant(S.sec.slice(i0, i1 + 1), 0.5) || 1, k = Math.max(1, Math.round(30 / med));
      let acc = 0, n = 0, q = [], s4 = 0, c4 = 0;
      for (let i = i0; i <= i1; i++) { const v = S.pw[i] == null ? 0 : S.pw[i]; q.push(v); acc += v; if (q.length > k) acc -= q.shift(); if (q.length === k || i === i1) { const m = acc / q.length; s4 += m ** 4; c4++; } n++; }
      out.np = c4 ? (s4 / c4) ** 0.25 : null;
      out.kj = S.pw.slice(i0, i1 + 1).reduce((a, v, j) => a + (v || 0) * (S.sec[i0 + j] || 0), 0) / 1000;
      if (ctx.ftp && out.np) { out.if = out.np / ctx.ftp; out.tss = ((rec * out.np * out.if) / (ctx.ftp * 3600)) * 100; }
      out.vi = out.np && out.pw ? out.np / out.pw : null;
    }
    if (S.gap) out.gap = wsum(S.gap, S.sec, i0, i1);
    // efficiency and its drift: output per beat, the first half of the stretch against the second
    const outp = S.sport === "run" ? S.gap || S.sp : S.pw;
    if (outp && S.hr && i1 - i0 >= 6) {
      let half = rec / 2, run = 0, m = i0;
      for (let i = i0; i <= i1; i++) { run += S.sec[i] || 0; if (run >= half) { m = i; break; } }
      const ef = (a, b) => { const o = wsum(outp, S.sec, a, b), h = wsum(S.hr, S.sec, a, b); return o && h ? o / h : null; };
      const e1 = ef(i0, m), e2 = ef(m + 1, i1);
      out.drift = e1 && e2 ? ((e1 - e2) / e1) * 100 : null;
      const o = S.sport === "run" ? wsum(outp, S.sec, i0, i1) * (1000 / 60) : out.np || out.pw;
      out.ef = o && out.hr ? o / out.hr : null;
    }
    if (ctx.bal) { out.balLow = amin(ctx.bal, i0, i1); }
    return out;
  }

  // ---------- the stretch as facts ----------
  function facts(st, ctx, whole) {
    const run = ctx.sport === "run", f = [];
    const add = (label, value, sub) => { if (value != null && value !== DASH) f.push([label, value, sub]); };
    const moving = whole && num(ctx.sum.moving_s) ? num(ctx.sum.moving_s) : st.secs, elapsed = whole ? num(ctx.sum.elapsed_s) || st.secs : null;
    add(whole ? "Moving Time" : "Time", clock(moving), elapsed && Math.abs(elapsed - moving) > 30 ? `${clock(elapsed)} elapsed` : null);
    if (st.dist != null) add("Distance", `${fmt(st.dist, 2)} km`);
    if (st.gain != null) add("Climb", `${fmt(whole && ctx.sum.ascent_m != null ? ctx.sum.ascent_m : st.gain)} m`, st.loss != null ? `${fmt(whole && ctx.sum.descent_m != null ? ctx.sum.descent_m : st.loss)} m down` : null);
    if (run) {
      add("Pace", st.kmh ? `${pace(paceOf(st.kmh))} /km` : null, st.kmhMax ? `best ${pace(paceOf(st.kmhMax))} /km` : null);
      add("Grade-Adjusted", st.gap ? `${pace(paceOf(st.gap))} /km` : null, ctx.cs ? `CS ${pace(1000 / ctx.cs)} /km` : null);
    } else if (st.kmh) add("Speed", `${fmt(st.kmh, 1)} km/h`, st.kmhMax ? `max ${fmt(st.kmhMax, 1)}` : null);
    if (st.pw != null) {
      add("Average Power", `${fmt(st.pw)} W`, st.pmax ? `max ${fmt(whole && ctx.sum.max_w ? ctx.sum.max_w : st.pmax)} W` : null);
      add("Normalized", st.np ? `${fmt(whole && ctx.sum.np_w ? ctx.sum.np_w : st.np)} W` : null, st.vi ? `VI ${fmt(whole && ctx.sum.vi ? ctx.sum.vi : st.vi, 2)}` : null);
      if (st.if != null) add("Intensity", fmt(whole && ctx.sum.if_ ? ctx.sum.if_ : st.if, 2), ctx.ftp ? `FTP ${ctx.ftp} W` : null);
      if (st.tss != null) add("TSS", fmt(whole && ctx.sum.tss != null ? ctx.sum.tss : st.tss), whole && ctx.sum.load_method && /^provider/.test(ctx.sum.load_method) ? "your platform's" : null);
      add("Work", `${fmt(whole && ctx.sum.work_kj ? ctx.sum.work_kj : st.kj)} kJ`, whole && ctx.sum.kj_above_ftp != null ? `${fmt(ctx.sum.kj_above_ftp)} kJ above FTP` : null);
    }
    add("Heart Rate", st.hr ? `${fmt(st.hr)} bpm` : null, st.hrMax ? `max ${fmt(whole && ctx.sum.max_hr ? ctx.sum.max_hr : st.hrMax)}` : null);
    if (st.cad) add("Cadence", `${fmt(st.cad)} ${run ? "spm" : "rpm"}`);
    if (st.drift != null) add(run ? "Pa:HR Drift" : "Pw:HR Drift", `${st.drift >= 0 ? "" : "−"}${fmt(Math.abs(st.drift), 1)} %`, st.ef ? `EF ${fmt(st.ef, 2)}` : null);
    if (st.vam != null && st.gain > 50) add("VAM", `${fmt(st.vam)} m/h`);
    if (st.balLow != null && ctx.model) add(ctx.model.of === "power" ? "W′ Low" : "D′ Low", st.balLow <= 0 ? "Spent" : ctx.model.of === "power" ? `${fmt(st.balLow, 1)} kJ` : `${fmt(st.balLow)} m`, `of ${ctx.model.of === "power" ? fmt(ctx.model.cap / 1000, 1) + " kJ" : fmt(ctx.model.cap) + " m"}`);
    if (whole) {
      if (ctx.sum.matches) add("Matches", fmt(ctx.sum.matches), "30 s or more above FTP");
      if (ctx.sum.left_pct != null) add("Balance", `${fmt(ctx.sum.left_pct)} / ${fmt(100 - ctx.sum.left_pct)}`, "left / right");
      if (ctx.sum.avg_temp != null) add("Temperature", `${fmt(ctx.sum.avg_temp)} °C`, ctx.sum.max_temp != null ? `max ${fmt(ctx.sum.max_temp)} °C, on the device` : "on the device");
      if (ctx.sum.kcal) add("Energy", `${fmt(ctx.sum.kcal)} kcal`);
    }
    return f;
  }

  // ---------- which channels show: the viewer's pick, kept per sport across the activities opened ----------
  function channelPicks(ctx, avail) {
    const V = View, store = (V.state.actChannels = V.state.actChannels || {}), k = ctx.sport;
    if (!store[k]) { try { const raw = localStorage.getItem(`lucy-channels-${k}`); if (raw) store[k] = JSON.parse(raw); } catch {} }
    const keys = store[k] || avail.filter((c) => c.on).map((c) => c.key);
    return new Set(keys);
  }
  function savePicks(ctx, set) { const V = View; (V.state.actChannels = V.state.actChannels || {})[ctx.sport] = [...set]; try { localStorage.setItem(`lucy-channels-${ctx.sport}`, JSON.stringify([...set])); } catch {} }
  function resetPicks(ctx) { const V = View; if (V.state.actChannels) delete V.state.actChannels[ctx.sport]; try { localStorage.removeItem(`lucy-channels-${ctx.sport}`); } catch {} }

  // ---------- smoothing: a centred mean over so many seconds, weighted by each stretch's seconds ----------
  function smooth(vals, S, secs) {
    if (!vals || !secs) return vals;
    const out = new Array(vals.length).fill(null), half = secs / 2, t = S.t;
    let a = 0, b = -1, sum = 0, w = 0;
    for (let i = 0; i < vals.length; i++) {
      while (b + 1 < vals.length && t[b + 1] <= t[i] + half) { b++; const v = vals[b], k = S.sec[b] || 0; if (v != null) { sum += v * k; w += k; } }
      while (a < i && t[a] < t[i] - half) { const v = vals[a], k = S.sec[a] || 0; if (v != null) { sum -= v * k; w -= k; } a++; }
      out[i] = vals[i] == null || w <= 0 ? null : sum / w;
    }
    return out;
  }
  // a rolling ratio over a window: output per beat (aerobic efficiency) needs both sums, not a ratio of means
  function rollingRatio(top, bottom, S, secs, scale = 1) {
    if (!top || !bottom) return null;
    const out = new Array(top.length).fill(null), t = S.t;
    let a = 0, b = -1, st = 0, sb = 0, w = 0;
    const take = (j, sign) => { const x = top[j], y = bottom[j], k = S.sec[j] || 0; if (x != null && y != null && y > 0) { st += sign * x * k; sb += sign * y * k; w += sign * k; } };
    for (let i = 0; i < top.length; i++) {
      while (b + 1 < top.length && t[b + 1] <= t[i] + secs / 2) take(++b, 1);
      while (a < i && t[a] < t[i] - secs / 2) take(a++, -1);
      out[i] = w > secs * 0.5 && sb > 0 ? (st / sb) * scale : null;
    }
    return out;
  }

  // ---------- every channel an activity can draw: what the device recorded, then what is worked out of it ----------
  // Each says where it comes from, so what is measured and what is derived never mix.
  const CRANK = 0.1725; // m: the crank length the pedal force and pedal speed assume, where the file names none
  function channelsOf(S, ctx) {
    const run = S.sport === "run", ride = S.sport === "ride", C = [];
    const add = (c) => C.push({ h: 52, dec: 0, ...c });
    add({ key: "alt", group: "rec", name: "Elevation", unit: "m", vals: S.alt, color: "var(--pulse)", elev: true, h: 88, on: true, note: "Coloured by the grade under it", why: "No altitude recorded" });
    if (run) add({ key: "pace", group: "rec", name: "Pace", unit: "/km", vals: S.pace, also: S.gapPace, alsoName: "Grade-adjusted", color: "var(--c-lavander)", h: 72, invert: true, fmt: (v) => pace(v), clip: [0.03, 0.97], on: true, smooth: true, note: "With grade-adjusted pace, dashed", why: "No speed recorded" });
    add({ key: "pw", group: "rec", name: "Power", unit: "W", vals: S.pw, peaks: S.pmax, color: "var(--c-sky)", h: 72, ref: ctx.ftp ? { v: ctx.ftp, label: `FTP ${ctx.ftp} W` } : null, on: !run || !!S.pw, smooth: true, note: ctx.ftp ? `Peaks faint; FTP ${ctx.ftp} W dashed` : "Peaks faint", why: "No power recorded" });
    add({ key: "hr", group: "rec", name: "Heart Rate", unit: "bpm", vals: S.hr, color: "var(--c-sage)", h: 60, on: true, smooth: true, note: "Beats a minute", why: "No heart rate recorded" });
    add({ key: "cad", group: "rec", name: "Cadence", unit: run ? "spm" : "rpm", vals: S.cad, color: "var(--c-rise)", clip: [0.02, 1], on: true, smooth: true, note: run ? "Steps a minute" : "Pedal turns a minute", why: "No cadence recorded" });
    add({ key: "sp", group: "rec", name: "Speed", unit: "km/h", vals: S.sp, color: "var(--c-lavander)", dec: 1, on: !run, smooth: true, note: "As the device measured it", why: "No speed recorded" });
    // worked out
    add({ key: "bal", group: "calc", name: ctx.model && ctx.model.of === "speed" ? "D′ Balance" : "W′ Balance", unit: ctx.model && ctx.model.of === "speed" ? "m" : "kJ", vals: ctx.bal, color: "var(--c-rush)", area: true,
      lo: 0, hi: ctx.model ? (ctx.model.of === "power" ? ctx.model.cap / 1000 : ctx.model.cap) : null, dec: ctx.model && ctx.model.of === "power" ? 1 : 0, on: true,
      note: ctx.model && ctx.model.of === "speed" ? "The run's reserve above Critical Speed" : "The anaerobic battery: the reserve above CP", why: run ? "Needs your Critical Speed and D′" : "Needs power and a CP model" });
    const grade = S.grade ? S.grade.map((g) => (g == null ? null : Math.max(-30, Math.min(40, g)))) : null;
    add({ key: "grade", group: "calc", name: "Grade", unit: "%", vals: grade, color: "var(--c-clay)", dec: 1, mid: 0, on: false, note: "From altitude over distance", why: "Needs altitude and distance" });
    let vam = null;
    if (S.alt) { const climb = S.alt.map((a, i) => (i && a != null && S.alt[i - 1] != null && S.sec[i] > 0 ? ((a - S.alt[i - 1]) / S.sec[i]) * 3600 : null)); vam = smooth(climb, S, 120); }
    add({ key: "vam", group: "calc", name: "Vertical Speed", unit: "m/h", vals: vam, color: "var(--c-cypress)", mid: 0, on: false, note: "Metres climbed an hour, over 2 minutes", why: "Needs altitude" });
    const torque = ride && S.pw && S.cad ? S.pw.map((p, i) => { const c = S.cad[i]; return p != null && c != null && c > 10 ? (p * 60) / (2 * Math.PI * c) : null; }) : null;
    add({ key: "tq", group: "calc", name: "Torque", unit: "N·m", vals: torque, color: "var(--c-warm)", dec: 1, clip: [0, 0.995], on: false, smooth: true, note: "Power over pedal speed", why: ride ? "Needs power and cadence" : "For rides with power" });
    const force = torque ? torque.map((q) => (q == null ? null : q / CRANK)) : null;
    add({ key: "aepf", group: "calc", name: "Pedal Force", unit: "N", vals: force, color: "color-mix(in srgb, var(--c-warm) 55%, var(--fg-primary))", clip: [0, 0.995], on: false, smooth: true, note: "Average effective force on the pedal, 172.5 mm cranks", why: ride ? "Needs power and cadence" : "For rides with power" });
    const outp = run ? (S.gap || S.sp) : S.pw, ae = rollingRatio(outp, S.hr, S, 300, run ? 1000 / 60 : 1);
    add({ key: "ae", group: "calc", name: "Aerobic Efficiency", unit: run ? "m/min per beat" : "W per beat", vals: ae, color: "var(--c-lime)", dec: 2, clip: [0.02, 0.98], on: false, note: run ? "Grade-adjusted metres a minute per beat, over 5 minutes" : "Watts per beat, over 5 minutes", why: run ? "Needs speed and heart rate" : "Needs power and heart rate" });
    for (const c of C) c.avail = !!(c.vals && c.vals.some((v) => v != null));
    return C;
  }

  // the grade's colour, as the activity card paints the road: blue down, pale flat, orange to red up
  const RAMP = [[-12, [47, 113, 255]], [-6, [124, 165, 249]], [-2, [190, 208, 240]], [0, [222, 226, 214]], [2, [246, 220, 160]], [5, [250, 178, 90]], [8, [242, 120, 64]], [12, [214, 58, 48]]];
  const gradeColor = (g) => { if (g == null) return "rgb(222,226,214)"; if (g <= RAMP[0][0]) return `rgb(${RAMP[0][1]})`; for (let k = 1; k < RAMP.length; k++) if (g <= RAMP[k][0]) { const [a, ca] = RAMP[k - 1], [b, cb] = RAMP[k], f = (g - a) / (b - a); return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * f)).join(",")})`; } return `rgb(${RAMP[RAMP.length - 1][1]})`; };

  // ---------- the analysis chart ----------
  const NS = "http://www.w3.org/2000/svg";
  const sv = (name, attrs, parent) => { const n = document.createElementNS(NS, name); for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]); if (parent) parent.append(n); return n; };
  let gid = 0;

  function chart(box, S, ctx) {
    const V = View, h = V.h, st = ctx.view;
    const all = channelsOf(S, ctx).filter((c) => c.avail);
    const picks = channelPicks(ctx, all);
    const sm = st.smooth != null ? st.smooth : st.mode === "overlay" ? 30 : 0;
    const lanes = all.filter((c) => picks.has(c.key)).map((c) => (c.smooth && sm ? { ...c, vals: smooth(c.vals, S, sm), also: c.also ? smooth(c.also, S, sm) : null, peaks: null } : c));
    const axisKm = st.axis === "km" && S.km;
    const X = axisKm ? S.km : S.t;
    const last = S.n - 1;
    const win = st.zoom ? [Math.max(0, st.zoom[0]), Math.min(last, st.zoom[1])] : [0, last];
    const x0 = win[0] > 0 ? X[win[0] - 1] : 0, x1 = X[win[1]], span = Math.max(1e-9, x1 - x0);
    const xp = (i) => ((X[i] - x0) / span) * 1000;
    const visible = lanes.slice();

    // the toolbar: how the lanes stand, what the axis counts, which channels show
    const tabs = (label, items, on, pick) => h("div", { class: "lucy-tabs", role: "tablist", "aria-label": label }, items.map(([k, name]) => h("button", { class: "lucy-tab", role: "tab", type: "button", "aria-selected": String(on === k), onclick: () => pick(k) }, name)));
    // a change of layout, axis, channels or zoom changes every scale: the chart is drawn anew in its card
    const redraw = () => { const d = document.querySelector(".ca-chan-sheet"); if (d) { d.remove(); } chart(box, S, ctx); };
    const menuBtn = h("button", { type: "button", class: "lucy-select ca-chan-btn", "aria-haspopup": "true", "aria-expanded": String(!!st.menu), onclick: (e) => { e.stopPropagation(); st.menu = !st.menu; openMenu(); } }, V.icon("ChartLineUp"), h("span", {}, "Channels"), h("b", { class: "ca-chan-count" }, String(lanes.length)), V.icon("CaretDown"));
    const chanBox = h("div", { class: "ca-chan" }, menuBtn);
    const bar = h("div", { class: "ca-bar" },
      tabs("Layout", [["stack", "Stacked"], ["overlay", "Overlay"]], st.mode, (k) => { st.mode = k; redraw(); }),
      S.km ? tabs("Axis", [["t", "Time"], ["km", "Distance"]], axisKm ? "km" : "t", (k) => { st.axis = k; redraw(); }) : null,
      h("div", { class: "ca-smooth" }, h("span", {}, "Smoothing"), tabs("Smoothing", [["0", "Off"], ["30", "30 s"], ["120", "2 min"]], String(sm), (k) => { st.smooth = +k; redraw(); })),
      chanBox);
    // the channels, in a menu that stays open while they are picked: recorded first, then worked out
    function openMenu() {
      const old = document.querySelector(".ca-chan-sheet"); if (old) old.remove();
      for (const m of chanBox.querySelectorAll(".ca-menu")) m.remove();
      menuBtn.setAttribute("aria-expanded", String(!!st.menu));
      if (!st.menu) return;
      const row = (c) => {
        const input = h("input", { type: "checkbox", checked: picks.has(c.key) ? true : null, disabled: c.avail ? null : true, onchange: () => { if (picks.has(c.key)) picks.delete(c.key); else picks.add(c.key); savePicks(ctx, picks); redraw(); } });
        if (picks.has(c.key)) input.checked = true;
        return h("label", { class: "ca-menu-row" + (c.avail ? "" : " is-off") }, h("span", { class: "lucy-check is-s" }, input, V.icon("Check")), h("i", { "--series": c.color }), h("span", { class: "ca-menu-name" }, h("b", {}, c.name), h("small", {}, c.avail ? c.note : c.why)));
      };
      const every = channelsOf(S, ctx);
      const body = [h("div", { class: "ca-menu-group" }, "Recorded"), ...every.filter((c) => c.group === "rec").map(row), h("div", { class: "ca-menu-group" }, "Worked Out"), ...every.filter((c) => c.group === "calc").map(row),
        h("div", { class: "ca-menu-foot" }, h("button", { type: "button", class: "lucy-button is-s is-quiet", onclick: () => { resetPicks(ctx); redraw(); } }, "Back to the Usual"), h("button", { type: "button", class: "lucy-button is-s", onclick: () => { st.menu = false; openMenu(); } }, "Done"))];
      if (matchMedia("(max-width: 767px)").matches) {
        const dlg = h("dialog", { class: "lucy-dialog ca-chan-sheet", "aria-label": "Channels" }, h("header", {}, h("h2", {}, "Channels"), h("button", { type: "button", class: "lucy-close", "aria-label": "Close" }, V.icon("X", "m"))), h("div", {}, h("div", { class: "ca-menu is-sheet" }, ...body)));
        dlg.addEventListener("close", () => { st.menu = false; dlg.remove(); menuBtn.setAttribute("aria-expanded", "false"); });
        document.body.append(dlg); lucyPart.dialog(dlg);
      } else {
        const m = h("div", { class: "lucy-menu ca-menu", role: "group", "aria-label": "Channels", onclick: (e) => e.stopPropagation() }, ...body);
        chanBox.append(m);
        const off = (e) => {
          if (!document.contains(chanBox)) { document.removeEventListener("pointerdown", off); return; } // the chart was drawn anew: its own menu listens now
          if (!chanBox.contains(e.target)) { st.menu = false; m.remove(); menuBtn.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", off); }
        };
        setTimeout(() => document.addEventListener("pointerdown", off), 0);
      }
    }

    const panel = h("div", { class: "ca-panel" });
    const plot = h("div", { class: "ca-plot" + (st.mode === "overlay" ? " is-overlay" : "") });
    const edgeA = h("span", { class: "ca-edge is-a", title: "Move this edge" }), edgeB = h("span", { class: "ca-edge is-b", title: "Move this edge" });
    const band = h("div", { class: "ca-band", hidden: true }, edgeA, edgeB), pill = h("div", { class: "ca-pill-live", hidden: true }), cursor = h("div", { class: "ca-cursor", hidden: true }), tip = h("div", { class: "ca-tip", hidden: true }), dots = h("div", { class: "ca-dots" });
    const hit = h("div", { class: "ca-hit" });
    const axis = h("div", { class: "ca-axis" });
    const lapStrip = h("div", { class: "ca-laps" });

    // a lane: its head (name, the window's average and highest), its plot and its scale
    const yScale = (l) => {
      const vs = l.vals.slice(win[0], win[1] + 1).concat(l.also ? l.also.slice(win[0], win[1] + 1) : []);
      const c = l.clip || [0, 1];
      let lo = l.lo != null ? l.lo : quant(vs, c[0]), hi = l.hi != null ? l.hi : quant(vs, c[1]);
      if (lo == null || hi == null) return null;
      if (l.peaks && st.mode !== "overlay") hi = Math.max(hi, quant(l.peaks.slice(win[0], win[1] + 1), 0.995) || hi);
      if (l.ref && l.ref.v > hi * 0.98) hi = l.ref.v * 1.08;
      if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
      const pad = (hi - lo) * 0.06;
      if (l.lo == null) lo -= pad;
      if (l.hi == null) hi += pad;
      if (l.key === "pw" || l.key === "cad") lo = 0;
      return { lo, hi, y: (v, H) => { const f = (Math.min(Math.max(v, lo), hi) - lo) / (hi - lo); return l.invert ? f * H : H - f * H; } };
    };
    const pathOf = (vals, sc, H) => { let d = "", pen = false; for (let i = win[0]; i <= win[1]; i++) { const v = vals[i]; if (v == null) { pen = false; continue; } d += `${pen ? "L" : "M"}${xp(i).toFixed(1)},${sc.y(v, H).toFixed(1)}`; pen = true; } return d; };
    const areaOf = (vals, sc, H, base) => { let d = "", open = false, lastX = 0; for (let i = win[0]; i <= win[1]; i++) { const v = vals[i], x = xp(i).toFixed(1); if (v == null) { if (open) { d += `L${lastX},${base}Z`; open = false; } continue; } if (!open) { d += `M${x},${base}L${x},${sc.y(v, H).toFixed(1)}`; open = true; } else d += `L${x},${sc.y(v, H).toFixed(1)}`; lastX = x; } if (open) d += `L${lastX},${base}Z`; return d; };
    // a lane's head, as the activity card writes it: its name and unit, then the window's highest and average
    const headOf = (l) => {
      const f = (v) => (l.fmt ? l.fmt(v) : fmt(v, l.dec || 0));
      const avg = wsum(l.vals, S.sec, win[0], win[1]);
      const stat = l.key === "bal" ? `${f(amin(l.vals, win[0], win[1]))} low` : l.invert ? `${f(amin(l.vals, win[0], win[1]))} best · ${f(avg)} avg.` : `${f(amax(l.peaks || l.vals, win[0], win[1]))} max · ${f(avg)} avg.`;
      return h("div", { class: "ca-lane-head" }, h("span", {}, `${l.name} (${l.unit})`, l.also ? h("em", {}, ` · dashed: ${l.alsoName.toLowerCase()}`) : null), h("span", {}, stat));
    };
    // the fills: a colour that fades into the card, as the activity card paints them
    const fade = (svg, color, a, b) => { const id = `ca-f${++gid}`, g = sv("linearGradient", { id, x1: 0, x2: 0, y1: 0, y2: 1 }, sv("defs", {}, svg)); sv("stop", { offset: 0, style: `stop-color:${color};stop-opacity:${a}` }, g); sv("stop", { offset: 1, style: `stop-color:${color};stop-opacity:${b}` }, g); return `url(#${id})`; };
    const stacked = () => {
      for (const l of visible) {
        const sc = yScale(l); if (!sc) continue;
        const H = l.h, lane = h("div", { class: "ca-lane", "data-key": l.key }), wrap = h("div", { class: "ca-svg", style: `height:${H}px` });
        const svg = sv("svg", { viewBox: `0 0 1000 ${H}`, preserveAspectRatio: "none", "aria-hidden": "true" });
        if (l.elev) {
          const id = `ca-g${++gid}`, grad = sv("linearGradient", { id, x1: 0, x2: 1, y1: 0, y2: 0 }, sv("defs", {}, svg));
          const step = Math.max(1, Math.ceil((win[1] - win[0]) / 240));
          for (let i = win[0]; i <= win[1]; i += step) sv("stop", { offset: (xp(i) / 1000).toFixed(4), "stop-color": gradeColor(S.grade ? S.grade[i] : null) }, grad);
          const d = areaOf(l.vals, sc, H, H);
          sv("path", { d, fill: `url(#${id})` }, svg);
          sv("path", { d, fill: fade(svg, "var(--bg-surface)", "var(--ca-elev-top, 0.3)", "var(--ca-elev-foot, 0.6)") }, svg);
          sv("path", { d: pathOf(l.vals, sc, H), class: "ca-line is-trace" }, svg);
        } else {
          if (!l.invert && l.mid == null) { const d = areaOf(l.vals, sc, H, H); sv("path", { d, fill: l.color }, svg); sv("path", { d, fill: fade(svg, "var(--bg-surface)", 0.8, 1) }, svg); }
          if (l.peaks) sv("path", { d: pathOf(l.peaks, sc, H), class: "ca-line is-faint", stroke: l.color }, svg);
          if (l.ref) { const y = sc.y(l.ref.v, H).toFixed(1); sv("line", { x1: 0, x2: 1000, y1: y, y2: y, class: "ca-ref" }, svg); }
          if (l.mid != null && sc.lo < l.mid && sc.hi > l.mid) { const y = sc.y(l.mid, H).toFixed(1); sv("line", { x1: 0, x2: 1000, y1: y, y2: y, class: "ca-ref is-zero" }, svg); }
          if (l.also) sv("path", { d: pathOf(l.also, sc, H), class: "ca-line is-dashed" }, svg);
          sv("path", { d: pathOf(l.vals, sc, H), class: "ca-line", stroke: l.color }, svg);
        }
        wrap.append(svg);
        if (l.ref) wrap.append(h("span", { class: "ca-y is-ref", style: `top:${(sc.y(l.ref.v, H) / H) * 100}%` }, l.ref.label));
        lane.append(headOf(l), wrap);
        plot.append(lane);
        l.sc = sc; l.H = H; l.wrap = wrap;
      }
    };
    const overlay = () => {
      const H = 240, wrap = h("div", { class: "ca-svg", style: `height:${H}px` }), svg = sv("svg", { viewBox: `0 0 1000 ${H}`, preserveAspectRatio: "none", "aria-hidden": "true" });
      for (const l of visible) {
        const sc = yScale(l); if (!sc) continue;
        if (l.elev) { const d = areaOf(l.vals, sc, H, H); sv("path", { d, style: "fill:var(--fg-primary);fill-opacity:0.06" }, svg); sv("path", { d: pathOf(l.vals, sc, H), class: "ca-line is-trace" }, svg); }
        else sv("path", { d: pathOf(l.vals, sc, H), class: "ca-line", stroke: l.color }, svg);
        l.sc = sc; l.H = H; l.wrap = wrap;
      }
      wrap.append(svg);
      plot.append(h("div", { class: "ca-lane" }, h("div", { class: "ca-legend" }, visible.map((l) => h("span", { "--series": l.color, class: l.elev ? "is-area" : "" }, h("i"), l.name)), h("small", {}, "each on its own scale")), wrap));
    };

    // the axis and the laps under it
    const drawAxis = () => {
      axis.replaceChildren();
      for (let k = 0; k <= 5; k++) { const v = x0 + (span / 5) * k; axis.append(h("span", { style: `left:${k * 20}%` }, axisKm ? `${fmt(v, span < 10 ? 1 : 0)} km` : clock(v))); }
      lapStrip.replaceChildren();
      const laps = ctx.laps || [];
      if (laps.length < 2) { lapStrip.hidden = true; return; }
      // a lap's clock in the axis's measure: between the stretches' ends, the distance is read along the line
      const xOfT = (t) => { if (!axisKm) return t; let i = S.t.findIndex((x) => x >= t); if (i < 0) return S.km[last]; const ta = i ? S.t[i - 1] : 0, ka = i ? S.km[i - 1] : 0; return ka + (S.km[i] - ka) * ((t - ta) / Math.max(1e-9, S.t[i] - ta)); };
      for (const p of laps) {
        const a = xOfT(p.start_s), b = xOfT(p.start_s + p.secs), l = ((a - x0) / span) * 100, w = ((b - a) / span) * 100;
        if (l + w <= 0 || l >= 100) continue;
        const z = p.zone ? +String(p.zone).replace(/\D/g, "") : null;
        lapStrip.append(h("button", { type: "button", class: "ca-lap" + (p.is_work ? " is-work" : ""), "--series": z ? ZONE7[Math.min(z, 7) - 1] : "var(--border-medium-base)", style: `left:${Math.max(0, l)}%;width:${Math.min(100 - Math.max(0, l), w + Math.min(0, l))}%`, title: `Lap ${p.i + 1} · ${clock(p.secs)}${p.zone ? " · " + p.zone : ""}`, onclick: () => selectTime(p.start_s, p.start_s + p.secs) }, w > 2.2 ? String(p.i + 1) : ""));
      }
    };

    // the stats panel: the whole activity, or the stretch picked
    const drawPanel = () => {
      const sel = st.sel, whole = !sel && !st.zoom, [i0, i1] = sel || win, s = stretch(S, i0, i1, ctx);
      const title = sel ? `Selection · ${axisKm && S.km ? `${fmt(i0 > 0 ? S.km[i0 - 1] : 0, 2)}–${fmt(S.km[i1], 2)} km` : `${clock(s.t0)} → ${clock(s.t1)}`}` : st.zoom ? "Zoomed Stretch" : ctx.sport === "run" ? "Whole Run" : ctx.sport === "ride" ? "Whole Ride" : "Whole Activity";
      const buttons = [];
      if (sel) buttons.push(h("button", { type: "button", class: "lucy-button is-s", onclick: () => { st.zoom = sel; st.sel = null; st.lap = null; redraw(); } }, "Zoom In"), h("button", { type: "button", class: "lucy-button is-s is-quiet", onclick: () => { st.sel = null; st.lap = null; drawPanel(); drawBand(); } }, "Clear"));
      else if (st.zoom) buttons.push(h("button", { type: "button", class: "lucy-button is-s", onclick: () => { st.zoom = null; redraw(); } }, "Whole Activity"));
      panel.replaceChildren(h("div", { class: "ca-panel-head" }, h("b", {}, title), h("span", { class: "ca-panel-hint" }, sel || st.zoom ? "" : "Drag across the chart, or pick a lap, to read a stretch"), h("div", { class: "ca-panel-buttons" }, buttons)),
        h("div", { class: "ca-facts" }, facts(s, ctx, whole).map(([label, value, sub]) => h("div", { class: "ca-fact" }, h("span", {}, label), h("b", {}, value), sub ? h("small", {}, sub) : null))));
    };
    // the stretch's numbers in a few words, read live while it is dragged
    const brief = (i0, i1) => {
      const t0 = i0 > 0 ? S.t[i0 - 1] : 0, dur = S.t[i1] - t0, d = S.km ? S.km[i1] - (i0 > 0 ? S.km[i0 - 1] : 0) : null;
      const bits = [clock(dur).replace(/^0:/, "")];
      if (d != null && d > 0.005) bits.push(`${fmt(d, 2)} km`);
      if (ctx.sport === "run" && d > 0.02) bits.push(`${pace(dur / d)} /km`);
      else if (S.pw) { const w = wsum(S.pw, S.sec, i0, i1); if (w != null) bits.push(`${fmt(w)} W`); }
      else if (S.hr) { const b = wsum(S.hr, S.sec, i0, i1); if (b != null) bits.push(`${fmt(b)} bpm`); }
      return bits.join(" · ");
    };
    const drawBand = () => {
      const sel = st.sel;
      if (!sel || sel[1] < win[0] || sel[0] > win[1]) { band.hidden = true; pill.hidden = true; return; }
      const a = Math.max(sel[0], win[0]), b = Math.min(sel[1], win[1]), l = ((a > 0 ? X[a - 1] : 0) - x0) / span, r = (X[b] - x0) / span;
      band.hidden = false; band.style.left = `${Math.max(0, l) * 100}%`; band.style.width = `${(r - Math.max(0, l)) * 100}%`;
      pill.hidden = false; pill.textContent = brief(sel[0], sel[1]);
      const W = plot.clientWidth || 1, pw = pill.offsetWidth || 120, mid = ((Math.max(0, l) + r) / 2) * W;
      pill.style.left = `${Math.min(Math.max(mid - pw / 2, 0), Math.max(0, W - pw))}px`;
    };
    const selectTime = (ta, tb) => {
      let i0 = S.t.findIndex((t) => t > ta); if (i0 < 0) return;
      let i1 = S.t.findIndex((t) => t >= tb); if (i1 < 0) i1 = last;
      if (i1 < i0) i1 = i0;
      st.sel = [i0, i1];
      if (st.zoom && (i0 < win[0] || i1 > win[1])) { st.zoom = null; redraw(); return; }
      drawPanel(); drawBand();
    };

    // pointing: the values under the pointer in every lane; a drag picks a stretch; a click lets it go
    const idxAt = (clientX) => { const r = hit.getBoundingClientRect(), f = Math.min(Math.max((clientX - r.left) / r.width, 0), 1), x = x0 + f * span; let lo = win[0], hi = win[1]; while (lo < hi) { const m = (lo + hi) >> 1; if (X[m] < x) lo = m + 1; else hi = m; } return lo; };
    const show = (i, clientX) => {
      const r = hit.getBoundingClientRect(), pr = plot.getBoundingClientRect(), f = (X[i] - x0) / span;
      cursor.hidden = false; cursor.style.left = `${f * 100}%`;
      const rows = [["Time", clock(S.t[i])]];
      if (S.km) rows.push(["Distance", `${fmt(S.km[i], 2)} km`]);
      dots.replaceChildren();
      for (const l of visible) {
        const v = l.vals[i]; if (v == null) continue;
        rows.push([l.name, l.fmt ? `${l.fmt(v)} ${l.unit}` : `${fmt(v, l.dec || 0)} ${l.unit}`]);
        if (l.also && l.also[i] != null) rows.push([l.alsoName, `${l.fmt(l.also[i])} ${l.unit}`]);
        if (l.elev && S.grade && S.grade[i] != null) rows.push(["Grade", `${fmt(S.grade[i], 1)} %`]);
        if (l.sc && l.wrap) { const wr = l.wrap.getBoundingClientRect(), y = wr.top - pr.top + l.sc.y(Math.min(Math.max(v, l.sc.lo), l.sc.hi), l.H); dots.append(h("i", { class: "ca-dot", style: `left:${f * 100}%;top:${y}px`, "--series": l.elev ? "var(--fg-secondary)" : l.color })); }
      }
      tip.replaceChildren(...rows.flatMap(([k, v]) => [h("span", {}, k), h("b", {}, v)]));
      tip.hidden = !!drag;
      const left = clientX - r.left, flip = left > r.width * 0.6;
      tip.style.left = flip ? "" : `${left + 16}px`; tip.style.right = flip ? `${r.width - left + 16}px` : "";
    };
    const hide = () => { cursor.hidden = true; tip.hidden = true; dots.replaceChildren(); };
    // a drag across the chart picks a stretch; its numbers ride above it while it moves. An edge of the stretch
    // is then moved on its own, to the second, and a plain click lets the stretch go
    let drag = null;
    hit.addEventListener("pointerdown", (e) => { if (e.button) return; drag = { kind: "new", x: e.clientX, i: idxAt(e.clientX), moved: false }; hit.setPointerCapture(e.pointerId); });
    for (const [el, edge] of [[edgeA, 0], [edgeB, 1]]) {
      el.addEventListener("pointerdown", (e) => { if (e.button || !st.sel) return; e.stopPropagation(); drag = { kind: "edge", edge, moved: true }; el.setPointerCapture(e.pointerId); hide(); });
      el.addEventListener("pointermove", (e) => {
        if (!drag || drag.kind !== "edge") return;
        const i = idxAt(e.clientX), sel = st.sel.slice();
        sel[drag.edge] = i;
        if (sel[0] > sel[1]) { sel.reverse(); drag.edge = 1 - drag.edge; }
        if (sel[1] - sel[0] >= 1) { st.sel = sel; drawBand(); }
      });
      el.addEventListener("pointerup", () => { if (drag && drag.kind === "edge") { drag = null; st.lap = null; drawPanel(); } });
    }
    hit.addEventListener("pointermove", (e) => {
      const i = idxAt(e.clientX);
      if (drag && drag.kind === "new" && Math.abs(e.clientX - drag.x) > 3) { drag.moved = true; st.sel = [Math.min(drag.i, i), Math.max(drag.i, i)]; drawBand(); }
      show(i, e.clientX);
    });
    hit.addEventListener("pointerup", () => {
      if (!drag || drag.kind !== "new") return;
      const moved = drag.moved; drag = null;
      if (moved && st.sel && st.sel[1] - st.sel[0] >= 1) { st.lap = null; drawPanel(); }
      else if (!moved && st.sel) { st.sel = null; st.lap = null; drawPanel(); drawBand(); }
    });
    hit.addEventListener("pointerleave", () => { if (!drag) hide(); });
    hit.addEventListener("pointercancel", () => { drag = null; hide(); });

    function draw() {
      plot.replaceChildren();
      if (!visible.length) plot.append(h("div", { class: "ca-none" }, "Pick a channel in Channels to draw it."));
      else if (st.mode === "overlay") overlay(); else stacked();
      plot.append(cursor, hit, band, pill, dots, tip);
      drawAxis(); drawPanel(); drawBand();
    }
    box.replaceChildren(bar, panel, plot, axis, lapStrip);
    draw();
    if (st.menu) openMenu();
    ctx.api = { selectTime, clear: () => { st.sel = null; drawPanel(); drawBand(); } };
    return ctx.api;
  }

  const ZONE7 = ["var(--c-sky)", "var(--c-cypress)", "var(--c-lime)", "var(--c-rise)", "var(--c-warm)", "var(--c-rush)", "var(--c-lavander)"];
  const ZONE5 = ["var(--c-sky)", "var(--c-cypress)", "var(--c-rise)", "var(--c-warm)", "var(--c-rush)"];

  // ---------- force and pedal speed (quadrant analysis): how the watts were made ----------
  // Each stretch as average effective pedal force against circumferential pedal velocity, split at FTP and a
  // cadence: I hard and fast, II hard and slow (climbing, a big gear), III easy and slow, IV easy and fast.
  function forceCard(S, ctx) {
    const V = View, h = V.h;
    if (!S.pw || !S.cad) return null;
    const ftp = ctx.ftp; if (!ftp) return null;
    const RPM = 85, cpv0 = (RPM * CRANK * 2 * Math.PI) / 60, f0 = (ftp * 60) / (RPM * 2 * Math.PI * CRANK);
    const pts = [];
    for (let i = 0; i < S.n; i++) { const p = S.pw[i], c = S.cad[i]; if (p == null || c == null || c < 20 || p <= 0) continue; pts.push({ v: (c * CRANK * 2 * Math.PI) / 60, f: (p * 60) / (c * 2 * Math.PI * CRANK), s: S.sec[i] || 0 }); }
    if (pts.length < 20) return null;
    const vMax = Math.max(cpv0 * 1.5, quant(pts.map((q) => q.v), 0.995) * 1.05), fMax = Math.max(f0 * 1.6, quant(pts.map((q) => q.f), 0.995) * 1.05);
    const Q = [["I", "Hard and Fast", "var(--c-rush)", "Sprints, surges, attacks"], ["II", "Hard and Slow", "var(--c-warm)", "Climbing, a big gear, low cadence"], ["III", "Easy and Slow", "var(--c-sky)", "Recovery, easy pedalling"], ["IV", "Easy and Fast", "var(--c-cypress)", "Spinning, a high cadence"]];
    const qOf = (q) => (q.f >= f0 ? (q.v >= cpv0 ? 0 : 1) : q.v >= cpv0 ? 3 : 2), time = [0, 0, 0, 0];
    for (const q of pts) time[qOf(q)] += q.s;
    const tot = time.reduce((a, b) => a + b, 0) || 1;
    const W = 600, H = 372, L = 44, B = 30, T = 28, x = (v) => L + (v / vMax) * (W - L - 8), y = (f) => H - B - (f / fMax) * (H - B - T);
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "ca-force-svg", role: "img", "aria-label": "Pedal force against pedal speed" });
    for (let k = 1; k <= 4; k++) { const fv = (fMax / 4) * k, yy = y(fv); sv("line", { x1: L, x2: W - 8, y1: yy, y2: yy, class: "ca-grid" }, svg); sv("text", { x: L - 6, y: yy + 4, class: "ca-force-tick", "text-anchor": "end" }, svg).textContent = Math.round(fv); }
    for (let k = 0; k <= 4; k++) { const vv = (vMax / 4) * k; sv("text", { x: x(vv), y: H - B + 16, class: "ca-force-tick", "text-anchor": k === 0 ? "start" : k === 4 ? "end" : "middle" }, svg).textContent = vv.toFixed(1); }
    sv("text", { x: L, y: 12, class: "ca-force-axis" }, svg).textContent = "Pedal force (N)";
    sv("text", { x: W - 8, y: H - 2, class: "ca-force-axis", "text-anchor": "end" }, svg).textContent = "Pedal speed (m/s)";
    // the line of equal power at FTP: every force and speed whose product is the threshold
    let d = ""; for (let k = 0; k <= 60; k++) { const vv = (vMax * (k + 1)) / 61, ff = ftp / vv; if (ff > fMax) continue; d += `${d ? "L" : "M"}${x(vv).toFixed(1)},${y(ff).toFixed(1)}`; }
    sv("path", { d, class: "ca-ref" }, svg);
    // a small rounded square a stretch, the design's scatter mark (as Heart Rate against Power draws it)
    for (const q of pts) sv("rect", { x: (x(Math.min(q.v, vMax)) - 2.2).toFixed(1), y: (y(Math.min(q.f, fMax)) - 2.2).toFixed(1), width: 4.4, height: 4.4, rx: 1.1, fill: Q[qOf(q)][2], "fill-opacity": 0.7 }, svg);
    sv("line", { x1: x(cpv0), x2: x(cpv0), y1: T, y2: H - B, class: "ca-ref is-zero" }, svg);
    sv("line", { x1: L, x2: W - 8, y1: y(f0), y2: y(f0), class: "ca-ref is-zero" }, svg);
    const tiles = h("div", { class: "ca-quads" }, [1, 0, 2, 3].map((k) => h("div", { class: "ca-quad", "--series": Q[k][2] }, h("span", {}, h("i"), `${Q[k][0]} · ${Q[k][1]}`), h("b", {}, `${Math.round((time[k] / tot) * 100)} %`), h("small", {}, `${short(time[k])} · ${Q[k][3]}`))));
    return V.section("Force and Pedal Speed", `Split at FTP ${ftp} W and ${RPM} rpm`, h("div", { class: "lucy-card ca-force" }, h("div", { class: "ca-force-chart" }, svg), tiles));
  }

  // ---------- time in zones ----------
  function zonesCard(rows, kind, ctx) {
    const V = View, h = V.h, z = rows.filter((r) => r.kind === kind && num(r.seconds) > 0);
    if (!z.length) return null;
    const total = z.reduce((a, r) => a + num(r.seconds), 0), basis = num((z[0] || {}).basis);
    let names, ranges, colors, title, end;
    if (kind === "power") {
      names = ["Recovery", "Endurance", "Tempo", "Threshold", "VO2 Max", "Anaerobic", "Neuromuscular"];
      const ftp = ctx.ftp, cut = [0, 0.56, 0.76, 0.91, 1.06, 1.21, 1.51];
      ranges = names.map((_, i) => (ftp ? (i === 6 ? `${Math.round(cut[6] * ftp)}+ W` : i === 0 ? `under ${Math.round(cut[1] * ftp)} W` : `${Math.round(cut[i] * ftp)}–${Math.round(cut[i + 1] * ftp) - 1} W`) : ""));
      colors = ZONE7; title = "Power"; end = ftp ? `Against FTP ${ftp} W` : null;
    } else if (kind === "hr") {
      names = ["Recovery", "Endurance", "Tempo", "Threshold", "Maximal"];
      const cut = [0, 0.6, 0.7, 0.8, 0.9];
      ranges = names.map((_, i) => (basis ? (i === 4 ? `${Math.round(cut[4] * basis)}+ bpm` : i === 0 ? `under ${Math.round(cut[1] * basis)} bpm` : `${Math.round(cut[i] * basis)}–${Math.round(cut[i + 1] * basis) - 1} bpm`) : ""));
      colors = ZONE5; title = "Heart Rate"; end = basis ? `Against your highest, ${basis} bpm` : null;
    } else {
      names = ["Easy", "Steady", "Tempo", "Threshold", "Above CS"];
      const cut = [0, 0.78, 0.88, 0.95, 1.02], p = (f) => pace(3600 / (basis * f));
      ranges = names.map((_, i) => (basis ? (i === 4 ? `faster than ${p(cut[4])}` : i === 0 ? `slower than ${p(cut[1])}` : `${p(cut[i])}–${p(cut[i + 1])}`) : ""));
      colors = ZONE5; title = "Grade-Adjusted Pace"; end = basis ? `Against CS ${pace(3600 / basis)} /km` : null;
    }
    const list = h("div", { class: "lucy-card ca-zones" }, names.map((name, i) => {
      const r = z.find((q) => +q.zone === i + 1), s = r ? num(r.seconds) : 0, share = total ? s / total : 0;
      return h("div", { class: "ca-zone" + (s ? "" : " is-empty") },
        h("span", { class: "ca-zone-name" }, h("b", {}, `Z${i + 1} ${name}`), h("small", {}, ranges[i])),
        h("div", { class: "lucy-progress", role: "progressbar", "aria-valuenow": Math.round(share * 100), "aria-valuemin": "0", "aria-valuemax": "100", "--value": `${share * 100}%`, "--series": colors[i] }),
        h("span", { class: "ca-zone-time" }, h("b", {}, s ? short(s) : DASH), h("small", {}, s ? `${Math.round(share * 100)} %` : "")));
    }));
    return V.section(title, end, list);
  }

  // ---------- planned against done ----------
  function planCard(sum, cal, ctx) {
    const V = View, h = V.h;
    const name = (cal && cal.name) || sum.plan_name;
    if (!name) return V.section("Planned and Done", null, h("div", { class: "lucy-list" }, V.row({ title: "Not on the Plan", sub: "Done on its own: no planned session asked for it that day." })));
    const L = typeof Logic !== "undefined" ? Logic : null;
    // the time planned: the Calendar's, else the session's steps or its name; the load planned: the plan's TSS,
    // else a run's minutes at your usual rTSS an hour (an estimate, "≈")
    const minutes = cal && num(cal.minutes) != null ? num(cal.minutes) : L && L.planMinutes && sum.plan_date ? L.planMinutes({ date: sum.plan_date, name }) : null;
    const pl = L && L.planLoad ? L.planLoad(sum.sport, minutes, num(sum.plan_tss) != null ? num(sum.plan_tss) : cal ? num(cal.est_tss) : null) : null, tssPlan = pl ? pl.v : null;
    const doneMin = num(sum.moving_s) != null ? num(sum.moving_s) / 60 : null, doneTss = num(sum.tss) != null ? num(sum.tss) : num(sum.rtss), runLoad = num(sum.tss) == null && num(sum.rtss) != null;
    const verdict = sum.plan_verdict || (cal && cal.verdict); // Lucy's compliance now, before the Calendar's word of when it was read
    const VERDICT = { executed_as_structured: ["Done as Structured", "is-cypress"], trained_on_planned_day: ["Trained That Day", "is-sky"], missed: ["Missed", "is-rush"], awaiting_data: ["Waiting for the File", "is-muted"], not_sent: ["Never Sent", "is-muted"], pending: ["Not Judged Yet", "is-muted"] };
    const [vName, vTone] = VERDICT[verdict] || [verdict ? String(verdict).replace(/_/g, " ") : null, "is-muted"];
    const cmp = (label, planned, done, show, about) => {
      const share = planned && done != null ? done / planned : null;
      const tone = share == null ? "var(--border-medium-base)" : share >= 0.8 && share <= 1.2 ? "var(--c-cypress)" : share >= 0.5 && share <= 1.5 ? "var(--c-rise)" : "var(--c-warm)";
      return h("div", { class: "ca-cmp" }, h("span", {}, label), h("b", {}, done != null ? show(done) : DASH), h("small", {}, planned ? `of ${about ? "about " : ""}${show(planned)}` : "no target"),
        planned ? h("div", { class: "lucy-progress", role: "progressbar", "aria-valuenow": Math.round(Math.min(150, (share || 0) * 100)), "aria-valuemin": "0", "aria-valuemax": "150", "--value": `${Math.min(100, (share || 0) * 100)}%`, "--series": tone }) : h("div"),
        h("small", { class: "ca-cmp-share" }, share != null ? `${Math.round(share * 100)} %` : ""));
    };
    const hm = (m) => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, "0")}`;
    const planned = h("div", { class: "ca-plan" },
      h("div", { class: "ca-plan-name" }, h("b", {}, name), (cal && cal.key) || sum.plan_key ? h("span", { class: "lucy-chip is-lavander" }, "Key") : null, vName ? h("span", { class: `lucy-chip ${vTone}` }, vName) : null),
      sum.plan_purpose ? h("p", { class: "lucy-text" }, sum.plan_purpose) : null,
      sum.plan_description ? h("p", { class: "lucy-text ca-quiet" }, sum.plan_description) : null,
      sum.plan_block || sum.plan_week ? h("small", { class: "ca-quiet" }, [sum.plan_block ? String(sum.plan_block).replace(/^./, (c) => c.toUpperCase()) : null, sum.plan_week].filter(Boolean).join(" · ")) : null);
    const sig = sum.plan_signature, exe = sum.plan_executed || sum.executed;
    const done = h("div", { class: "ca-cmps" },
      cmp("Time", minutes, doneMin, hm),
      cmp(runLoad || (pl && pl.est) ? "rTSS" : "TSS", tssPlan, doneTss, (v) => fmt(v), !!(pl && pl.est)),
      sig || exe ? h("div", { class: "ca-cmp is-structure" }, h("span", {}, "Structure"), h("b", {}, exe ? String(exe) : ctx.S && ctx.S.pw ? "None found" : "Not read"), h("small", {}, sig ? `planned ${sig}` : ""),
        h("div"), h("small", { class: "ca-cmp-share" }, sum.plan_match === true ? "✓ matches" : sum.plan_match === false ? "differs" : "")) : null,
      sig && !exe && !(ctx.S && ctx.S.pw) ? h("small", { class: "ca-quiet ca-cmp-note" }, "Lucy reads a structure from the laps of a session with power; the laps below show how this one went.") : null);
    return V.section("Planned and Done", null, h("div", { class: "lucy-card ca-plan-card" }, planned, done));
  }

  // ---------- the laps ----------
  function lapsTable(laps, ctx, onPick) {
    const V = View, h = V.h, run = ctx.sport === "run", ride = ctx.sport === "ride";
    if (!laps || laps.length < 2) return null;
    const cols = [
      { key: "lap", head: "Lap", kind: "name", value: (r) => `Lap ${r.i + 1}` },
      { key: "start", head: "Start", kind: "number", value: (r) => r.start_s, text: (r) => clock(r.start_s) },
      { key: "time", head: "Time", kind: "number", value: (r) => r.secs, text: (r) => short(r.secs) },
      { key: "dist", head: "Distance", unit: "km", kind: "number", value: (r) => (r.m != null ? r.m / 1000 : null), text: (r) => fmt(r.m / 1000, 2) },
    ];
    if (run) cols.push(
      { key: "pace", head: "Pace", unit: "/km", kind: "number", value: (r) => paceOf(r.kmh), text: (r) => pace(paceOf(r.kmh)) },
      { key: "gap", head: "GAP", unit: "/km", kind: "number", value: (r) => paceOf(r.gap_kmh), text: (r) => pace(paceOf(r.gap_kmh)) });
    if (ctx.S && ctx.S.pw) cols.push(
      { key: "avg_w", head: "Avg", unit: "W", kind: "number", value: (r) => r.avg_w },
      { key: "np_w", head: "NP", unit: "W", kind: "number", value: (r) => r.np_w },
      { key: "max_w", head: "Max", unit: "W", kind: "number", value: (r) => r.max_w });
    if (ride && laps.some((r) => r.zone)) cols.push({ key: "zone", head: "Zone", kind: "chip", value: (r) => (r.zone ? `${r.zone}${r.pct_ftp != null ? " · " + r.pct_ftp + " %" : ""}` : null), tone: (r) => (r.is_work ? "rise" : "quiet") });
    cols.push(
      { key: "hr", head: "HR", unit: "bpm", kind: "number", value: (r) => r.avg_hr, tip: (r) => [["Highest", r.max_hr != null ? `${r.max_hr} bpm` : DASH]] },
      { key: "cad", head: "Cadence", unit: run ? "spm" : "rpm", kind: "number", value: (r) => (r.cad == null ? null : run && r.cad < 120 ? r.cad * 2 : r.cad) });
    if (!run) cols.push({ key: "kmh", head: "Speed", unit: "km/h", kind: "number", value: (r) => r.kmh, text: (r) => fmt(r.kmh, 1) });
    cols.push({ key: "gain", head: "Climb", unit: "m", kind: "number", value: (r) => r.gain, tip: (r) => [["Descent", r.loss != null ? `${r.loss} m` : DASH]] });
    const box = h("div");
    V.after(() => lucyPart.table(box, { rows: laps, columns: cols, order: { key: "start" }, steady: "act-laps", select: { max: 1, picked: (r) => ctx.picked === r.i, onPick: (rows) => onPick(rows[0] || null) } }));
    return V.section("Laps", `${laps.length} Laps${laps.some((r) => r.is_work) ? ` · ${laps.filter((r) => r.is_work).length} Work` : ""}`, h("div", { class: "lucy-card lucy-table-card" }, box));
  }

  // ---------- an opened activity: the analysis, at the head of the activity page ----------
  // el: the activity page, drawn by pages.js; a: { id }; cal: the session the Calendar paired with it, if any
  function decorate(el, a, cal) {
    const V = View, h = V.h, id = a.id;
    dash.setParams({ act: id });
    const states = SETS.map((k) => dash.data(k)), ready = (k) => { const s = dash.__state(k); return s && s.status === "ok"; }; // asking for each read starts it
    const rowsOf = (k) => (ready(k) && Array.isArray(dash.data(k).data) ? dash.data(k).data : []);
    const mineRows = (k) => rowsOf(k).filter((r) => String(r.act || r.id) === id);
    const sum = mineRows("act_sum")[0] || null;

    // what the analysis takes the place of: the page's own profile, zones and plan
    const GONE = new Set(["What It Was For", "Planned and Done", "Ride Profile", "Run Profile", "Profile", "Time in Zones"]);
    for (const sec of [...el.querySelectorAll(".sec")]) {
      const t = (sec.querySelector(":scope > .lucy-section > h2") || {}).textContent;
      if (!GONE.has(t)) continue;
      const pair = sec.parentElement && sec.parentElement.classList.contains("lucy-pair") ? sec.parentElement : null;
      sec.remove();
      if (pair && pair.children.length === 1) pair.replaceWith(pair.firstElementChild); else if (pair && !pair.children.length) pair.remove();
    }
    // after the month of activities (the read stands between them), else under the summary
    const top = (x) => { while (x && x.parentElement && x.parentElement !== el) x = x.parentElement; return x; };
    const anchor = top([...el.querySelectorAll(".sec")].find((x) => x.querySelector(".ride-cal-card"))) || [...el.querySelectorAll(":scope > .lucy-chapter")][0] || el.querySelector(":scope > .lucy-stat-cards");
    const mine = h("div", { class: "ca-mine" });
    if (anchor) anchor.after(mine); else el.append(mine);

    // each part draws as soon as its own read is here; one that is slow or failed says so in its place
    const WHAT = { act_sum: "its totals and its plan", act_detail: "its samples", act_laps: "its laps", act_zones: "its zones" };
    const waiting = (keys, title) => {
      const bad = keys.map((k) => [k, dash.__state(k)]).find(([, st]) => st && st.status === "error");
      if (bad) return V.empty(`${title} Didn't Come`, `Lucy didn't answer for ${WHAT[bad[0]]}: ${String(bad[1].message || "no answer").slice(0, 160)}`);
      const left = keys.filter((k) => !(ready(k) && (k === "act_laps" || k === "act_zones" ? rowsOf(k).every((r) => String(r.act) === id) : mineRows(k).length)));
      return h("div", { class: "lucy-card ca-wait" }, h("div", { class: "lucy-empty" }, h("div", {}, h("div", {}, `Reading ${left.map((k) => WHAT[k]).join(", ")}…`), h("div", {}, title))));
    };
    // its parts stand on the page itself, each as a section of its own (the page's chapters go before them)
    const unwrap = () => mine.replaceWith(...mine.childNodes);
    if (!sum) { mine.append(V.section("Planned and Done", null, waiting(["act_sum"], "Planned and Done")), V.section("Analysis", null, waiting(["act_sum", "act_detail"], "The Analysis"))); unwrap(); return; }

    const sport = fam(sum.sport);
    const detailHere = ready("act_detail") && mineRows("act_detail").length > 0;
    const S = detailHere ? series(mineRows("act_detail")[0], sport) : null;
    const cp = typeof Logic !== "undefined" && Logic.cpHead ? Logic.cpHead() : null;
    const ftp = num(sum.ftp) || (cp && cp.ftp) || null;
    const model = sport === "ride" && cp && cp.cp > 0 && cp.wp > 0 ? { of: "power", cp: cp.cp, cap: cp.wp * 1000, basis: `CP ${Math.round(cp.cp)} W · W′ ${fmt(cp.wp, 1)} kJ, your current model` }
      : sport === "run" && num(sum.cs_mps) && num(sum.dprime_m) ? { of: "speed", cp: num(sum.cs_mps), cap: num(sum.dprime_m), basis: `CS ${pace(1000 / num(sum.cs_mps))} /km · D′ ${num(sum.dprime_m)} m on the day` } : null;
    const lapsHere = ready("act_laps") && rowsOf("act_laps").every((r) => String(r.act) === id);
    const laps = lapsHere ? rowsOf("act_laps").map((r) => ({ ...r, i: num(r.i), start_s: num(r.start_s), secs: num(r.secs), m: num(r.m), avg_w: num(r.avg_w), np_w: num(r.np_w), max_w: num(r.max_w), avg_hr: num(r.avg_hr), max_hr: num(r.max_hr), cad: num(r.cad), kmh: num(r.kmh), gap_kmh: num(r.gap_kmh), gain: num(r.gain), loss: num(r.loss), pct_ftp: num(r.pct_ftp), is_work: r.is_work === true || r.is_work === "true" })) : [];
    const view = (V.state.actView = V.state.actView && V.state.actView.id === id ? V.state.actView : { id, axis: sport !== "other" ? "km" : "t", mode: "stack", hide: {}, sel: null, zoom: null, lap: null });
    const ctx = { sum, sport, ftp, model, cs: num(sum.cs_mps), laps, view, S };
    ctx.bal = S ? balance(S, model) : null;

    mine.append(planCard(sum, cal, ctx));

    // the analysis
    const card = h("div", { class: "lucy-card ca-card" });
    if (S) chart(card, S, ctx);
    else if (detailHere) card.append(h("div", { class: "lucy-empty" }, h("div", {}, h("div", {}, "No Samples to Draw"), h("div", {}, "This activity carries its totals, not its recording."))));
    mine.append(V.section("Analysis", model ? model.basis : null, S || detailHere ? card : waiting(["act_detail"], "The Analysis")));

    if (lapsHere) {
      const lt = lapsTable(laps, { ...ctx, picked: view.lap }, (r) => {
        view.lap = r ? r.i : null;
        if (!ctx.api) return;
        if (!r) { ctx.api.clear(); return; }
        ctx.api.selectTime(r.start_s, r.start_s + r.secs);
        const top = card.getBoundingClientRect().top;
        if (top < 0 || top > innerHeight * 0.6) card.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      if (lt) mine.append(lt);
    } else mine.append(V.section("Laps", null, waiting(["act_laps"], "The Laps")));

    if (ready("act_zones") && rowsOf("act_zones").every((r) => String(r.act) === id)) {
      const zr = rowsOf("act_zones");
      const first = sport === "run" ? zonesCard(zr, "pace", ctx) : zonesCard(zr, "power", ctx), second = zonesCard(zr, "hr", ctx);
      if (first && second) mine.append(V.h("div", { class: "lucy-pair" }, first, second)); else if (first || second) mine.append(first || second);
    } else mine.append(V.section("Time in Zones", null, waiting(["act_zones"], "Time in Zones")));
    if (S && sport === "ride") { const fc = forceCard(S, ctx); if (fc) mine.append(fc); }
    unwrap();
  }

  // the answers of the activity opened draw the page again when they come
  let sig = "";
  dash.onData(() => {
    if (typeof View === "undefined" || !View.state.act || View.state.page !== "cal") return;
    const p = dash.params(), next = [p.act, ...SETS.map((k) => { const s = dash.__state(k); return `${s.status}:${(s.data || []).length}`; })].join("|");
    if (next !== sig) { sig = next; View.redraw(); }
  });

  window.Act = { decorate, series, stretch, balance };
})();
