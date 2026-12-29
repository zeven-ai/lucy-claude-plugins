// The view's logic, taken from the plugin (references/view/dist/core.js and the page scripts): how each page's
// figures are worked out from the datasets. Nothing here draws. Every calculation keeps Lucy's honesty rules:
// a missing value stays null (shown as a dash), bands rest on at least 10 nights, load counts powered rides
// only, planned TSS is an estimate, food energy is a range, and awaiting_data or not_sent is never "missed".
const Logic = (() => {
  const D = window.LUCY_DATA;
  const LANG = "en-GB";

  // ---------- days ----------
  const day = (v) => (v == null ? null : new Date(String(v).slice(0, 10) + "T00:00:00Z"));
  const iso = (d) => d.toISOString().slice(0, 10);
  const add = (s, n) => iso(new Date(day(s).getTime() + n * 864e5));
  const between = (a, b) => Math.round((day(b) - day(a)) / 864e5);
  const monday = (s) => add(s, -((day(s).getUTCDay() + 6) % 7));
  const TODAY = D.today, NOW = D.now;
  const fmt = (o) => { const f = new Intl.DateTimeFormat(LANG, { timeZone: "UTC", ...o }); return (s) => (s ? f.format(day(s)) : ""); };
  const md = fmt({ day: "numeric", month: "short" }), wd = fmt({ weekday: "short" }), wdl = fmt({ weekday: "long", day: "numeric", month: "long" }), wdm = fmt({ weekday: "short", day: "numeric", month: "short" }), mdy = fmt({ day: "numeric", month: "long", year: "numeric" }), mon = fmt({ month: "short" });

  // ---------- numbers ----------
  const nf = new Intl.NumberFormat(LANG, { maximumFractionDigits: 1 });
  const num = (v) => (v == null || v === "" ? "–" : nf.format(+v));
  const hm = (h) => { if (h == null) return "–"; const m = Math.round(+h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
  const signed = (v) => (v == null ? "–" : v > 0 ? `+${nf.format(v)}` : v < 0 ? `−${nf.format(-v)}` : "0");
  const pct = (v, t) => (t > 0 ? Math.round((100 * v) / t) : 0);
  const clock = (m) => { const t = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
  const sum = (a, f = (x) => x) => a.reduce((x, r) => x + (+f(r) || 0), 0);
  const mean = (a) => (a.length ? sum(a) / a.length : null);
  const median = (a) => { const s = [...a].sort((p, q) => p - q); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
  const sd = (a) => { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(sum(a, (v) => (v - m) ** 2) / (a.length - 1)); };

  // ---------- datasets ----------
  const rows = (id) => (D[id] && D[id].rows) || [];
  const rideRows = (id, ride) => (D[id] && D[id].byRide && D[id].byRide[ride]) || [];
  const dataset = (id) => D[id];

  // ---------- what a row is ----------
  const fam = (s) => { s = String(s ?? "").toLowerCase(); return /run/.test(s) ? "run" : /ride|cycl|bik/.test(s) ? "ride" : "other"; };
  const SPORT = { ride: "Ride", cycling: "Ride", run: "Run", running: "Run", strength: "Strength", walk: "Walk", hike: "Hike", other: "Activity" };
  const sport = (s) => SPORT[String(s ?? "").toLowerCase()] ?? "Activity";
  const title = (r) => { const t = String(r.title ?? "").trim(); return t || sport(r.sport); };
  const link = (id) => `https://app.zeven.ai/account?section=activity&activity=${id}`;
  // local minutes of a UTC stamp (the rider's clock is UTC+1 in December)
  const localMin = (stamp) => { const m = /T(\d\d):(\d\d)/.exec(String(stamp ?? "")); return m ? (+m[1] * 60 + +m[2] + 60) % 1440 : null; };
  const stampMin = (v) => { const m = /[ T](\d{1,2}):(\d{2})/.exec(String(v ?? "")); return m ? +m[1] * 60 + +m[2] : null; };

  // ---------- the plan ----------
  // a session's length from its name ("Long Gravel · 4h", "Strength 45'")
  const pdur = (name) => { const t = String(name ?? ""), h = /(\d{1,2})\s*h\s*(\d{2})?/i.exec(t); if (h) return +h[1] + (h[2] ? +h[2] / 60 : 0); const m = /(\d{2,3})\s*['’′]/.exec(t); return m ? +m[1] / 60 : null; };
  const short = (name) => String(name ?? "").split(/ · |\s\d{2}'/)[0].trim();
  // the kind of a session in a word or two, for a day's tile (about twelve characters)
  const KIND = [[/tempo/i, "Tempo"], [/sweet spot/i, "Sweet Spot"], [/vo2/i, "VO2"], [/test/i, "FTP Test"], [/long/i, "Long Ride"], [/recovery/i, "Recovery"], [/strength/i, "Strength"], [/endurance/i, "Endurance"]];
  const kind = (name) => { const k = KIND.find(([re]) => re.test(String(name ?? ""))); return k ? k[1] : short(name).split(" ").slice(0, 2).join(" ").slice(0, 12); };
  const VERDICT = { pending: ["", "Planned"], executed_as_structured: ["good", "Done"], trained_on_planned_day: ["good", "Trained"], awaiting_data: ["", "Waiting for File"], not_sent: ["", "Never Sent"], missed: ["stop", "Missed"] };
  const verdict = (v) => VERDICT[v] || ["", "Planned"];
  const done = (v) => v === "executed_as_structured" || v === "trained_on_planned_day";
  const inWeek = (r, wk) => { const d = String(r.date).slice(0, 10); return d >= wk && d < add(wk, 7); };
  // a session's steps (with repeats) as a flat list of blocks
  const flatSteps = (steps) => {
    const out = [];
    const one = (s, extra) => { if (!s || !(+s.minutes > 0)) return; const lo = s.power_pct_low ?? null, hi = s.power_pct_high ?? lo; out.push({ min: +s.minutes, lo, hi, mid: lo != null ? (+lo + +hi) / 2 : null, kind: s.kind, notes: s.notes ?? null, ...extra }); };
    for (const s of Array.isArray(steps) ? steps : []) {
      if (s && s.repeat) for (let i = 0; i < +s.repeat; i++) { one(s.work, { rep: `${i + 1} of ${s.repeat}`, part: "work" }); one(s.rest, { rep: `${i + 1} of ${s.repeat}`, part: "easy" }); }
      else one(s);
    }
    let t = 0;
    for (const b of out) { b.t0 = t; t += b.min; }
    return out;
  };
  // zones by %FTP, as the plugin's plan.js has them (six of the plan's steps)
  const planZone = (p) => (p == null ? null : p < 56 ? 1 : p < 76 ? 2 : p < 91 ? 3 : p < 106 ? 4 : p < 121 ? 5 : 6);
  const PLAN_ZONES = ["", "Recovery", "Endurance", "Tempo", "Threshold", "VO2 Max", "Anaerobic"];
  const upnext = () => rows("upnext");
  const upnextOn = (date) => upnext().filter((r) => r.date === date);

  // ---------- Today ----------
  const lastNight = () => rows("nights")[0] || null;
  const todayPlan = () => { const t = rows("plan").filter((r) => r.date === TODAY); if (t.length) return t.map((r) => ({ ...r, when: "today" })); const n = rows("plan").find((r) => r.date > TODAY); return n ? [{ ...n, when: "next" }] : []; };
  const formNow = () => {
    const pmc = rows("pmc"); if (!pmc.length) return null;
    const at = (n) => pmc.find((r) => r.date === add(pmc[0].date, -n)), r = pmc[0], w = at(7), m = at(28);
    return { date: r.date, ctl: r.ctl, atl: r.atl, tsb: r.tsb, tsb_7d: w ? r.tsb - w.tsb : null, ctl_28d: m ? r.ctl - m.ctl : null };
  };
  const next = () => rows("plan").filter((r) => r.date > TODAY && !done(r.verdict)).slice(0, 5);
  const goal = () => { const c = rows("checkin")[0]; return c && c.goal ? c : null; };

  // a night against the rider's own nights: what the Today and Sleep pages show of one night
  function nightMeasures(n) {
    if (!n) return [];
    const nights = rows("nights"), prior = nights.filter((q) => q.date < n.date && q.date >= add(n.date, -28)), band = +n.n28 >= 10;
    const week = nights.filter((q) => q.date <= n.date && q.date > add(n.date, -7));
    const tot = (+n.deep_s || 0) + (+n.rem_s || 0) + (+n.light_s || 0) + (+n.awake_s || 0);
    // the average of the 7 nights to this one, and the usual of the 28 before it (10 nights at least)
    const of = (list, f) => { const v = list.map(f).filter((x) => x != null && !Number.isNaN(x)); return v; };
    const avg7 = (f) => { const v = of(week, f); return v.length ? mean(v) : null; }, usual = (f) => { const v = of(prior, f); return v.length >= 10 ? mean(v) : null; };
    const asl = of(prior, (q) => (q.asleep_h > 0 ? +q.asleep_h : null)), aslBand = asl.length >= 10 ? [mean(asl) - sd(asl), mean(asl) + sd(asl)] : null;
    const stage = (k, label) => { const f = (q) => (q[`${k}_s`] != null ? +q[`${k}_s`] / 3600 : null), v = f(n), u = usual(f); return { key: k, label, value: v, text: v == null ? null : hm(v), unit: "h", mean: u, usual: u == null ? null : `${hm(u)} h`, share: v == null ? null : `${pct(v * 3600, tot)} %`, avg7: avg7(f), fmt: hm }; };
    // a measure against its usual range: mean ± spread of the 28 nights before, from 10 nights on, as the
    // bands of HRV and resting heart rate are worked out
    const plain = (key, label, unit, fmt, bad) => { const f = (q) => (q[key] == null ? null : +q[key]), v = of(prior, f), ok = v.length >= 10, lo = ok ? mean(v) - sd(v) : null, hi = ok ? mean(v) + sd(v) : null;
      return { key, label, value: n[key], text: n[key] == null ? null : fmt(n[key]), unit, range: ok ? [lo, hi] : null, bad, mean: ok ? mean(v) : null, usual: ok ? `${fmt(lo)}–${fmt(hi)}${unit ? " " + unit : ""}` : null, nights: v.length, avg7: avg7(f), fmt }; };
    const r0 = (v) => String(Math.round(v));
    return [
      { key: "asleep", label: "Asleep", value: n.asleep_h, text: n.asleep_h == null ? null : hm(n.asleep_h), unit: "h", range: aslBand, bad: "below", mean: aslBand ? mean(asl) : null, usual: aslBand ? `${hm(aslBand[0])}–${hm(aslBand[1])} h` : null, nights: asl.length, avg7: avg7((q) => +q.asleep_h || null), fmt: hm },
      { key: "hrv", label: "HRV", value: n.hrv, text: n.hrv == null ? null : String(n.hrv), unit: "ms", range: band && n.hrv_mean != null ? [n.hrv_mean - n.hrv_sd, n.hrv_mean + n.hrv_sd] : null, bad: "below", mean: band ? n.hrv_mean : null, usual: band && n.hrv_mean != null ? `${Math.round(n.hrv_mean - n.hrv_sd)}–${Math.round(n.hrv_mean + n.hrv_sd)} ms` : null, nights: n.n28, avg7: avg7((q) => q.hrv), fmt: r0 },
      { key: "rhr", label: "Resting HR", value: n.rhr, text: n.rhr == null ? null : String(n.rhr), unit: "bpm", range: band && n.rhr_mean != null ? [n.rhr_mean - n.rhr_sd, n.rhr_mean + n.rhr_sd] : null, bad: "above", mean: band ? n.rhr_mean : null, usual: band && n.rhr_mean != null ? `${Math.round(n.rhr_mean - n.rhr_sd)}–${Math.round(n.rhr_mean + n.rhr_sd)} bpm` : null, nights: n.n28, avg7: avg7((q) => q.rhr), fmt: r0 },
      stage("deep", "Deep"), stage("rem", "REM"), stage("light", "Light"), stage("awake", "Awake"),
      plain("spo2", "Oxygen", "%", num, "below"), plain("breaths", "Breathing", "/min", num, null), plain("score", "Watch Score", "", r0, "below"),
    ];
  }
  // where a value stands against its band: "low", "high" or null
  const offBand = (m) => (m.range && m.value != null ? (m.value < m.range[0] ? "low" : m.value > m.range[1] ? "high" : null) : null);

  // ---------- Week ----------
  const weekly = (acts) => { const m = new Map(); for (const r of acts) { const k = monday(r.date), o = m.get(k) || { ride: 0, run: 0, other: 0 }; o[fam(r.sport)] += +r.hours || 0; m.set(k, o); } return m; };
  const WEEK_LO = add(monday(TODAY), -63), WEEK_HI = add(monday(TODAY), 42);
  function weekPick(wk) {
    const acts = rows("acts"), plan = rows("plan"), inw = (r) => inWeek(r, wk);
    const a = acts.filter((r) => inw(r) && +r.hours >= 0.25), pl = plan.filter(inw), b = pl.find((r) => r.block);
    const d = sum(acts.filter(inw), (r) => r.hours), ph = sum(pl, (r) => pdur(r.name) || 0), ok = pl.filter((r) => done(r.verdict)).length;
    const o = weekly(acts).get(wk) || { ride: 0, run: 0, other: 0 }, planned = { ride: 0, run: 0, other: 0 };
    for (const r of pl) planned[fam(r.sport)] += pdur(r.name) || 0;
    return { week: wk, label: wk === monday(TODAY) ? "This Week" : `${md(wk)} – ${md(add(wk, 6))}`, block: b ? b.block : null, intent: b ? b.week_intent : null,
      done: d, planned: ph, sessions: a.length, plan_done: ok, plan_n: pl.length, tss: sum(a, (r) => r.tss) || null,
      bySport: [["ride", "Ride"], ["run", "Run"], ["other", "Other"]].map(([k, label]) => ({ sport: k, label, hours: o[k], planned: planned[k] })) };
  }
  // one day's tile on the strip, as the plugin's dayCell works it out
  function dayCell(d) {
    const acts = rows("acts").filter((r) => r.date === d), ps = rows("plan").filter((r) => r.date === d);
    const o = { ride: 0, run: 0, other: 0 }; for (const r of acts) o[fam(r.sport)] += +r.hours || 0;
    const t = o.ride + o.run + o.other, p = ps.find((r) => r.is_key) || ps[0], plh = sum(ps, (r) => pdur(r.name) || 0), past = d < TODAY;
    const main = acts.filter((r) => +r.hours >= 0.25).sort((x, y) => y.hours - x.hours)[0];
    return { d, hours: o, total: t, planned: plh, sessions: ps, acts, missed: ps.some((r) => r.verdict === "missed"),
      value: t ? `${hm(t)} h` : plh && !past ? `${hm(plh)} h` : "–", label: p ? kind(p.name) : main ? sport(main.sport) : past ? "Rest" : "No Plan", rest: !p && !t, muted: !p && !t && !past };
  }
  const zoneBands = () => {
    const from = add(monday(TODAY), -21), o = { easy: 0, mod: 0, hard: 0 };
    for (const r of rows("zones")) if (r.week >= from) o[+r.zone <= 2 ? "easy" : +r.zone <= 4 ? "mod" : "hard"] += +r.hours || 0;
    const t = o.easy + o.mod + o.hard;
    return [["easy", "Easy", "Z1–2"], ["mod", "Moderate", "Z3–4"], ["hard", "Hard", "Z5–7"]].map(([k, label, zones]) => ({ band: k, label, zones, hours: o[k], share: pct(o[k], t) }));
  };

  // ---------- Ride ----------
  // the rides that can be opened: every ride of the last year with a recording (ride_list), else the recent activities
  const rides = () => (rows("ride_list").length ? rows("ride_list") : rows("acts")).filter((r) => (r.has_rec === true || r.has_rec === "true") && (rows("ride_list").length || fam(r.sport) === "ride") && dataset("ride").byRide[r.id]).slice(0, 500);
  function rideT(id) {
    const z = rideRows("ride", id), r = z[0]; if (!r) return null;
    return { ...r, title: title(r), hours: (() => { const [h, m] = String(r.time).split(":").map(Number); return h + m / 60; })() };
  }
  const ZONE_NAMES = ["Recovery", "Endurance", "Tempo", "Threshold", "VO2 Max", "Anaerobic", "Sprint"];
  const rideZones = (id) => { const z = rideRows("ride", id).filter((r) => r.zone != null && +r.seconds > 0), t = sum(z, (r) => r.seconds); return t ? ZONE_NAMES.map((n, i) => { const s = +(z.find((r) => +r.zone === i + 1) || {}).seconds || 0; return { zone: i + 1, label: `Z${i + 1} ${n}`, hours: s / 3600, share: pct(s, t) }; }) : []; };
  const rideDec = (id) => {
    const ok = rideRows("ride_profile", id).filter((r) => +r.power_w > 0 && +r.hr_bpm > 0); if (ok.length < 20) return null;
    const half = Math.floor(ok.length / 2), ef = (a) => sum(a, (r) => r.power_w) / sum(a, (r) => r.hr_bpm), e1 = ef(ok.slice(0, half)), e2 = ef(ok.slice(half));
    return { ef1: e1, ef2: e2, drift: ((e1 - e2) / e1) * 100, half };
  };

  // ---------- Fuel ----------
  const isComplete = (r) => r.complete === true || r.complete === "true";
  const foodAvg = () => {
    const f = rows("food"), c = f.filter(isComplete), avg = (k) => (c.length ? Math.round(mean(c.map((r) => +r[k] || 0))) : null);
    const cg = avg("carb_g"), pg = avg("protein_g"), fg = avg("fat_g"), e = (cg || 0) * 4 + (pg || 0) * 4 + (fg || 0) * 9;
    return { kcal: avg("kcal_mid"), kcal_low: avg("kcal_low"), kcal_high: avg("kcal_high"), carb_g: cg, protein_g: pg, fat_g: fg, carb_pct: pct((cg || 0) * 4, e), protein_pct: pct((pg || 0) * 4, e), fat_pct: pct((fg || 0) * 9, e), days_complete: c.length, days_logged: f.length };
  };
  const SLOTS = { colazione: "Breakfast", pranzo: "Lunch", spuntino: "Snack", cena: "Dinner", during_workout: "On the Bike" };
  const nextLong = (f = "ride") => { const r = rows("plan").filter((p) => p.date >= TODAY && fam(p.sport) === f && (pdur(p.name) || 0) >= (f === "run" ? 1 : 1.5) && p.date > TODAY).sort((a, b) => a.date.localeCompare(b.date))[0]; return r ? { ...r, hours: pdur(r.name) } : null; };
  const gph = (r) => (r.carb_g != null && +r.hours > 0 ? Math.round(+r.carb_g / +r.hours) : null);

  // ---------- Sleep ----------
  const nightsAsc = () => rows("nights").slice().sort((a, b) => a.date.localeCompare(b.date));
  const sleepHead = () => {
    const w = rows("nights").slice(0, 14), toEve = (v) => { const m = stampMin(v); return m == null ? null : m >= 720 ? m - 1080 : m + 360; };
    const bed = w.map((r) => toEve(r.bed)).filter((v) => v != null), wake = w.map((r) => toEve(r.wake)).filter((v) => v != null);
    const back = (v) => clock(v + 1080);
    return { n: rows("nights").length, bed: bed.length ? back(mean(bed)) : null, wake: wake.length ? back(mean(wake)) : null, bed_sd: bed.length > 2 ? Math.round(sd(bed)) : null, wake_sd: wake.length > 2 ? Math.round(sd(wake)) : null, asleep: w.length ? mean(w.map((r) => +r.asleep_h || 0)) : null };
  };
  const STAGES = [["deep", "Deep"], ["rem", "REM"], ["light", "Light"], ["awake", "Awake"]];
  const sleepMix = () => { const w = rows("nights").slice(0, 7), h = Object.fromEntries(STAGES.map(([k]) => [k, mean(w.map((r) => (r[`${k}_s`] != null ? r[`${k}_s`] / 3600 : 0))) || 0])), t = sum(Object.values(h)); return STAGES.map(([k, l]) => ({ stage: k, label: l, hours: h[k], share: pct(h[k], t) })); };
  const z = (v, m, s, n) => (v == null || m == null || !(+s > 0) || +n < 10 ? null : (+v - +m) / +s);

  // ---------- Form: Critical Power ----------
  const cpHead = () => {
    const fit = rows("cp_fit"), r = fit[0]; if (!r) return null;
    const hour = fit.find((q) => +q.duration_s === 3600);
    return { cp: +r.cp, wp: +r.wp_kj, se_cp: r.se_cp_w, se_wp: r.se_wp_kj, good: r.fit === "good", why: r.fit === "good" ? "Good Fit" : { rides: "Under 10 Rides", range: "Out of Range", wprime: "W′ Not Pinned" }[r.why] || "Weak Fit",
      rides: r.nride, n: r.fit_n, age: r.effort_age_d, newest: r.newest_effort, ftp: r.ftp_now, hour: hour && hour.res_w != null ? +hour.res_w : null, hour_w: hour ? +hour.power_w : null, cp_inv: r.cp_inv, wp_inv: r.wp_inv_kj };
  };
  const whyWeak = (r) => (r.fit === "good" ? "Good fit" : { rides: "Weak: under 10 rides with power", range: "Weak: outside what I keep", wprime: "Weak: W′ not pinned" }[r.why] || "Weak");

  // ---------- load across sports ----------
  // Use daily archive totals when available. live.js combines rides and runs on legacy archives.
  const loadAll = () => rows("load_all"); // ascending, every day to today: date, tss, ride_tss, run_tss, ctl, atl, tsb
  const loadOn = (d) => { const a = loadAll(); if (!a.length) return null; if (!a.byDate) Object.defineProperty(a, "byDate", { value: new Map(a.map((r) => [r.date, r])) }); return a.byDate.get(String(d).slice(0, 10)) || null; };
  const loadMeta = () => rows("load_meta")[0] || {};
  // your usual rTSS an hour of running, the median of the last 90 days: what a planned run counts before it is run
  const runRate = () => (+loadMeta().run_rate > 0 ? +loadMeta().run_rate : null);
  // a session's minutes: its steps where the plan holds them, else its name ("Easy run 45'")
  const planMinutes = (r) => { const u = upnextOn(String(r.date).slice(0, 10)).find((x) => x.name === r.name), m = u ? sum(flatSteps(u.steps), (b) => b.min) : 0; if (m > 0) return m; const h = pdur(r.name); return h ? h * 60 : null; };
  // a session's load: the plan's own estimate (TSS, where it has power targets), else a run's minutes at your usual rTSS an hour
  const planLoad = (sportName, minutes, est) => (est != null && est !== "" && Number.isFinite(+est) ? { v: +est, est: false } : fam(sportName) === "run" && minutes > 0 && runRate() ? { v: Math.round((minutes / 60) * runRate()), est: true } : null);

  return { D, LANG, TODAY, NOW, day, iso, add, between, monday, md, wd, wdl, wdm, mdy, mon, num, hm, signed, pct, clock, sum, mean, median, sd, rows, rideRows, dataset,
    fam, sport, title, link, localMin, stampMin, pdur, short, kind, verdict, done, inWeek, flatSteps, planZone, PLAN_ZONES, upnext, upnextOn,
    lastNight, todayPlan, formNow, next, goal, nightMeasures, offBand, weekly, WEEK_LO, WEEK_HI, weekPick, dayCell, zoneBands,
    rides, rideT, rideZones, rideDec, isComplete, foodAvg, SLOTS, nextLong, gph, nightsAsc, sleepHead, STAGES, sleepMix, z, cpHead, whyWeak, ZONE_NAMES, loadAll, loadOn, loadMeta, runRate, planMinutes, planLoad };
})();
