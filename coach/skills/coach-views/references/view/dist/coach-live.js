// The coach's view, live: it reads the coach's riders from Lucy through the viewer's own Zeven connector,
// fills window.ZEVEN_DATA in the shape view.js reads (the datasets of data.js), then starts the view. Opened
// outside Claude (a file in a browser, the designer's viewer) it starts on the demo squad in data.js.
//
// What it calls, all read only: Coach_Workspace (the roster and what each rider shares), Coach_Board (this
// week, rider by rider), then per rider who shares training one Archive query (RIDER_SQL: plan outcomes,
// hours and fitness by week, nights, the last ride) and Rider_Calendar (this week's sessions with their
// minutes, planned hours, current fitness), and per rider Rider_Thread (the coach's notebook). Nothing here
// writes to Lucy.
(() => {
  "use strict";
  const PAGES = ["library-data.js", "library.js", "squad.js"];
  const FINDER = "Coach_Board"; // the Zeven connector is found by a tool only it has, whatever the viewer named it
  const CACHE = { staleTime: 60 * 1000, gcTime: 7 * 24 * 3600 * 1000 };
  const PARALLEL = 6; // calls in flight at once
  const PENDING = new Set(["approval_required", "consent_required", "consent_pending"]);
  const CONNECT = new Set(["needs_reauth", "server_not_connected", "selection_required", "server_not_found"]);

  // One statement per rider (Archive takes one SELECT): every row says what it is in `k`.
  //   plan   a Monday-to-Sunday week of planned sessions up to today by Lucy's verdict
  //   hours  hours and sessions per week, every sport (sport_weeks)
  //   ld     d is the month, t its daily arrays and a marks all-sport load.
  //          e/f seed the old calculation. Unpack like the individual view below.
  //   night  each of the last 14 nights with the rider's own 28-night HRV band (mean ± 1 SD)
  //   last   the newest activity: its title, hours and average power
  //   cover  the share of the last 28 days' hours that carry load (powered rides), and those hours
  const RIDER_SQL = "WITH w AS (SELECT CAST(date_trunc('week', current_date) AS DATE) AS w0), " +
    "ldruns AS (SELECT a.date, coalesce(a.moving_s, rl.duration_recorded_s) AS secs, rl.gap_avg_mps AS gap, rl.cs_at_activity_mps AS cs FROM activities a LEFT JOIN run_load rl ON rl.activity_id = a.id WHERE a.sport LIKE '%run%' AND a.date >= current_date - 420 AND a.date <= current_date QUALIFY row_number() OVER (PARTITION BY a.date, a.start_time ORDER BY rl.gap_avg_mps IS NULL, a.id) = 1), " +
    "ldr AS (SELECT date, sum(CASE WHEN gap > 0 AND cs > 0 THEN secs / 3600.0 * power(least(greatest(gap / cs, 0.3), 1.3), 2) * 100 END) AS run_tss, sum(CASE WHEN gap > 0 AND cs > 0 THEN secs / 3600.0 END) AS run_h FROM ldruns GROUP BY 1), " +
    "ldb AS (SELECT date, tss, ctl, atl FROM pmc WHERE date >= current_date - 420 AND date <= current_date AND (tss > 0 OR contains(typeof((SELECT p FROM pmc p LIMIT 1)), 'load_pace'))), lds AS (SELECT ctl, atl FROM pmc WHERE date = current_date - 421) " +
    "SELECT 'plan' AS k, CAST(CAST(date_trunc('week', planned_date) AS DATE) AS VARCHAR) AS d, NULL AS t, CAST(count(*) AS DOUBLE) AS a, CAST(count(*) FILTER (WHERE verdict = 'executed_as_structured') AS DOUBLE) AS b, CAST(count(*) FILTER (WHERE verdict = 'trained_on_planned_day') AS DOUBLE) AS c, CAST(count(*) FILTER (WHERE verdict = 'pending') AS DOUBLE) AS e, CAST(count(*) FILTER (WHERE verdict = 'awaiting_data') AS DOUBLE) AS f, CAST(count(*) FILTER (WHERE verdict = 'not_sent') AS DOUBLE) AS g, CAST(count(*) FILTER (WHERE verdict = 'missed') AS DOUBLE) AS h FROM plan_compliance, w WHERE planned_date >= w0 - 77 AND planned_date <= current_date GROUP BY 2 " +
    "UNION ALL SELECT 'hours', CAST(CAST(date_trunc('week', make_date(iso_year, 1, 4)) AS DATE) + (iso_week - 1) * 7 AS VARCHAR), NULL, round(sum(hours), 2), CAST(sum(sessions) AS DOUBLE), NULL, NULL, NULL, NULL, NULL FROM sport_weeks, w WHERE CAST(date_trunc('week', make_date(iso_year, 1, 4)) AS DATE) + (iso_week - 1) * 7 >= w0 - 77 GROUP BY 2 " +
    "UNION ALL SELECT 'ld', strftime(coalesce(ldr.date, ldb.date), '%Y-%m'), CAST(to_json(list(CASE WHEN ldr.date IS NULL THEN [day(coalesce(ldr.date, ldb.date)), CAST(round(ldb.tss * 10) AS INTEGER), CAST(round(ldb.ctl * 10) AS INTEGER), CAST(round(ldb.atl * 10) AS INTEGER)] ELSE [day(coalesce(ldr.date, ldb.date)), CAST(round(ldb.tss * 10) AS INTEGER), CAST(round(ldb.ctl * 10) AS INTEGER), CAST(round(ldb.atl * 10) AS INTEGER), CAST(round(ldr.run_tss * 10) AS INTEGER), CAST(round(ldr.run_h * 100) AS INTEGER)] END ORDER BY coalesce(ldr.date, ldb.date))) AS VARCHAR), CASE WHEN contains(typeof((SELECT p FROM pmc p LIMIT 1)), 'load_pace') THEN 1 ELSE 0 END, NULL, NULL, (SELECT round(ctl, 2) FROM lds), (SELECT round(atl, 2) FROM lds), NULL, NULL FROM ldr FULL JOIN ldb ON ldb.date = ldr.date GROUP BY 2 " +
    "UNION ALL SELECT 'night', CAST(date AS VARCHAR), NULL, round(asleep_h, 2), round(hrv_rmssd_ms), round(hrv_mean_28n - hrv_sd_28n), round(hrv_mean_28n + hrv_sd_28n), CAST(window_nights AS DOUBLE), round(rhr_bpm), round(hrv_z, 2) FROM wellness_baseline WHERE date > current_date - 14 " +
    "UNION ALL SELECT * FROM (SELECT 'last', CAST(date AS VARCHAR), coalesce(NULLIF(trim(title), ''), sport), round(coalesce(moving_s, duration_s) / 3600.0, 2), round(avg_power_w), NULL, NULL, NULL, NULL, NULL FROM activities ORDER BY date DESC, start_time DESC NULLS LAST LIMIT 1) " +
    "UNION ALL SELECT 'cover', CAST(current_date AS VARCHAR), NULL, round(coalesce(sum(CASE WHEN l.tss IS NOT NULL THEN coalesce(a.moving_s, a.duration_s) END), 0) / nullif(sum(coalesce(a.moving_s, a.duration_s)), 0), 2), round(sum(coalesce(a.moving_s, a.duration_s)) / 3600.0, 1), NULL, NULL, NULL, NULL, NULL FROM activities a LEFT JOIN load l ON l.activity_id = a.id WHERE a.date > current_date - 28 AND a.source <> 'athlete_reported' " +
    "ORDER BY 1, 2";

  // ---------- small helpers ----------
  const $ = (id) => document.getElementById(id);
  const load = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error(`could not load ${src}`)); document.body.append(s); });
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const day = (s) => new Date(String(s).slice(0, 10) + "T12:00:00");
  const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const monday = (s) => { const d = day(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
  const between = (a, b) => Math.round((day(b) - day(a)) / 864e5);
  const hm = (h) => { if (h == null) return null; const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
  const num = (v) => (v == null || v === "" ? null : Number.isFinite(+v) ? +v : null);
  const sum = (xs) => xs.reduce((s, x) => s + (num(x) || 0), 0);

  // What Lucy answers is data. Her answers mark a rider's words as untrusted for a model that reads them; the
  // page shows every word as text only, so the marks come off and the words stay as they were written.
  const UNTRUSTED = /^\s*<untrusted_[a-z_]+>\s*([\s\S]*?)\s*<\/untrusted_[a-z_]+>\s*$/;
  const clean = (v) => {
    if (typeof v === "string") { const m = v.match(UNTRUSTED); return (m ? m[1] : v).trim(); }
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [clean(k), clean(x)]));
    return v;
  };
  const parse = (t) => { if (typeof t !== "string") return t; try { return JSON.parse(t); } catch { return t; } };
  // a call's answer as one object: the payload, or the first text block that parses
  const answerOf = (result) => {
    let a = result && result.payload !== undefined ? result.payload : result && result.structuredContent !== undefined ? result.structuredContent : undefined;
    if (a && typeof a === "object" && !Array.isArray(a) && Object.keys(a).length === 1 && "result" in a) a = a.result;
    a = parse(a);
    if ((a == null || typeof a !== "object") && result && Array.isArray(result.content)) {
      for (const b of result.content) if (b && b.type === "text") { const p = parse(b.text); if (p && typeof p === "object") { a = p; break; } }
    }
    if (a === undefined) a = result;
    return clean(a);
  };
  // the part of an answer that holds `key`, wherever Lucy put it
  const find = (a, key) => { for (const o of [a, a && a.data, a && a.result]) if (o && typeof o === "object" && o[key] !== undefined) return o; return null; };
  // an Archive answer as rows of objects
  const table = (a) => {
    if (a && a.error) throw new Error(typeof a.error === "string" ? a.error : a.error.message || "Lucy reported an error");
    const t = find(a, "rows");
    if (!t) return [];
    if (!Array.isArray(t.columns)) return t.rows.filter((r) => r && typeof r === "object");
    return t.rows.map((r) => Object.fromEntries(t.columns.map((c, i) => [c, r[i]])));
  };

  // ---------- the connector ----------
  let mcp = null, server = null;
  const call = (tool, request) => mcp.callTool(server, tool, { request }, { cache: CACHE }).then(answerOf);
  // calls in flight at once are few: a squad of thirty asks in waves
  const pool = async (jobs) => {
    const out = new Array(jobs.length);
    let next = 0;
    const work = async () => { while (next < jobs.length) { const i = next++; try { out[i] = await jobs[i](); } catch (e) { out[i] = { error: e }; } } };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, jobs.length) }, work));
    return out;
  };

  // ---------- one rider, from the answers ----------
  const VERDICT_LABEL = { executed_as_structured: "Done", trained_on_planned_day: "Trained that day", missed: "Missed", pending: "Today", awaiting_data: "Waiting for the file", not_sent: "Never sent to a device", unplanned: "Not in the plan", cancelled: "Cancelled" };
  const SPORT = (s) => { const k = String(s || "").toLowerCase(); return /run/.test(k) ? "Run" : /ride|cycl|bik/.test(k) ? "Ride" : /swim/.test(k) ? "Swim" : /strength|gym|weight/.test(k) ? "Strength" : k ? k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, " ") : "Activity"; };

  function rider(member, board, rows, cal, thread, today) {
    const id = member.id, shares = member.shares || [], w0 = monday(today);
    // A missing training grant or a missing board entry says nothing about the plan.
    const trainingStatus = !shares.includes("training") ? "Training not shared" : !board.training ? "Training unavailable" : null;
    if (trainingStatus) {
      rows = [];
      cal = null;
      board = { ...board, training: null };
    }
    const of = (k) => rows.filter((r) => r.k === k);
    // On modern archives the run estimate is used only for planning.
    // A row per month keeps all 421 days under the Archive row limit.
    const unscale = (n, scale = 10) => n == null ? null : n / scale;
    const ldRows = of("ld").flatMap((month) => JSON.parse(month.t).map(([day, tss, ctl, atl, run, hours]) => ({
      d: month.d + "-" + String(day).padStart(2, "0"), t: +month.a === 1 ? "total" : null,
      a: unscale(tss), b: unscale(run), c: unscale(hours, 100),
      e: month.e, f: month.f, g: unscale(ctl), h: unscale(atl),
    })));
    const ld = new Map(ldRows.map((r) => [r.d, r])), seed = ldRows.find((r) => r.e != null) || {};
    const series = [];
    { let C = num(seed.e) || 0, A = num(seed.f) || 0;
      for (let d = plus(today, -420); d <= today; d = plus(d, 1)) {
        const r = ld.get(d) || {}, integrated = r.t === "total", run = num(r.b) || 0;
        const tss = (num(r.a) || 0) + (integrated ? 0 : run);
        C = integrated && r.g != null ? num(r.g) : C + (tss - C) / 42;
        A = integrated && r.h != null ? num(r.h) : A + (tss - A) / 7;
        series.push({ date: d, ctl: C, atl: A, tss, run, runh: num(r.c) || 0 });
      } }
    const hasLoad = series.some((x) => x.tss > 0 || x.ctl > 0);
    const fit = hasLoad ? series.filter((x) => x.date > plus(today, -43)).map((x) => ({ rider_id: id, date: x.date, ctl: Math.round(x.ctl * 10) / 10 })) : [];
    // a planned run's load before it is run: its minutes at the rider's usual rTSS an hour (the median of 90 days)
    const rates = series.filter((x) => x.date > plus(today, -90) && x.run > 0 && x.runh > 0).map((x) => x.run / x.runh).sort((p, q) => p - q), rate = rates.length >= 3 ? rates[Math.floor(rates.length / 2)] : null;
    const nights = of("night").map((r) => {
      const hrv = num(r.b), lo = num(r.c), hi = num(r.e);
      return { rider_id: id, date: r.d, asleep_h: num(r.a), hrv, band_lo: lo, band_hi: hi, band_nights: num(r.f), rhr_bpm: num(r.g), hrv_z: num(r.h),
        vs_normal: hrv == null || lo == null || hi == null ? null : hrv < lo ? "below" : hrv > hi ? "above" : "inside" };
    });
    const plan = of("plan").map((r) => {
      const b = num(r.b) || 0, c = num(r.c) || 0, h = num(r.h) || 0;
      return { rider_id: id, week: r.d, planned: num(r.a) || 0, as_structured: b, trained_that_day: c, pending: num(r.e) || 0, awaiting_data: num(r.f) || 0, not_sent: num(r.g) || 0, missed: h, done_pct: b + c + h ? Math.round((100 * (b + c)) / (b + c + h)) : null };
    });

    // the calendar's weeks: what was planned, what was due to date, what was done
    const calWeeks = new Map(((cal && cal.weeks) || []).map((w) => [w.week_start, w]));
    const hours = of("hours").map((r) => {
      const cw = calWeeks.get(r.d), ph = cw && cw.planned && cw.planned.sessions ? cw.planned.minutes / 60 : null;
      return { rider_id: id, week: r.d, hours: num(r.a), hours_txt: hm(num(r.a)), planned_h: ph, planned_txt: hm(ph), sessions: num(r.b) };
    });
    for (const [wk, cw] of calWeeks) if (wk <= w0 && !hours.some((h) => h.week === wk) && cw.planned && cw.planned.sessions) hours.push({ rider_id: id, week: wk, hours: 0, hours_txt: "0:00", planned_h: cw.planned.minutes / 60, planned_txt: hm(cw.planned.minutes / 60), sessions: 0 });

    // this week's sessions: the plan's with their verdict and minutes, the cancelled, and what answered none
    const inWeek = (d) => d >= w0 && d <= plus(w0, 6);
    const sessions = [
      ...((cal && cal.sessions) || []).filter((s) => inWeek(s.date)).map((s) => ({
        rider_id: id, date: s.date, name: s.name, sport_label: SPORT(s.sport), is_key_session: !!s.key, planned_txt: hm(num(s.minutes) == null ? null : s.minutes / 60),
        // Lucy says pending for every day not yet passed: today's session is today, a later one is still to come
        verdict: s.verdict === "pending" && s.date > today ? null : s.verdict || null, label: s.verdict === "pending" && s.date > today ? null : VERDICT_LABEL[s.verdict] || null, done_txt: s.answered_by && s.answered_by.moving_min != null ? hm(s.answered_by.moving_min / 60) : null,
        activity_id: (s.answered_by && s.answered_by.activity_id) || null, minutes: num(s.minutes), est_tss: num(s.est_tss),
      })),
      ...((cal && cal.cancelled) || []).filter((s) => inWeek(s.date)).map((s) => ({ rider_id: id, date: s.date, name: s.name, sport_label: "", is_key_session: false, planned_txt: null, verdict: "cancelled", label: "Cancelled", done_txt: null, activity_id: null })),
      ...((cal && cal.activities_off_plan) || []).filter((a) => inWeek(a.date)).map((a) => ({ rider_id: id, date: a.date, name: a.title, sport_label: SPORT(a.sport), is_key_session: false, planned_txt: null, verdict: "unplanned", label: "Not in the plan", done_txt: a.moving_min != null ? hm(a.moving_min / 60) : null, activity_id: a.activity_id || null })),
    ].sort((p, q) => p.date.localeCompare(q.date));

    const tw = calWeeks.get(w0) || null;
    const plannedWeek = tw && tw.planned && tw.planned.sessions ? tw.planned.minutes / 60 : null;
    const plannedToDate = plannedWeek == null ? null : (tw.due ? tw.due.minutes : 0) / 60;
    const doneH = tw ? sum((tw.done || []).map((d) => d.minutes)) / 60 : sum(((board.training || {}).rides || []).filter((r) => inWeek(r.date)).map((r) => r.moving_min)) / 60;
    // this week's load, done and planned (a ride's planned TSS is the plan's; a run's is its minutes at the usual rTSS)
    const planLoad = (x) => (x.est_tss != null ? { v: x.est_tss, est: false } : x.sport_label === "Run" && x.minutes && rate ? { v: (x.minutes / 60) * rate, est: true } : null);
    const live = sessions.filter((x) => x.verdict !== "cancelled" && x.verdict !== "unplanned");
    const lw = live.map(planLoad).filter(Boolean), ltd = live.filter((x) => x.date <= today).map(planLoad).filter(Boolean);
    const loadDone = hasLoad ? Math.round(sum(series.filter((x) => x.date >= w0).map((x) => x.tss))) : null;
    const loadWeek = lw.length ? Math.round(sum(lw.map((q) => q.v))) : null, loadToDate = ltd.length ? Math.round(sum(ltd.map((q) => q.v))) : 0, loadEst = lw.some((q) => q.est);
    const lastDay = series[series.length - 1], agoDay = series.find((x) => x.date === plus(today, -42));
    const ctlNow = hasLoad ? Math.round(lastDay.ctl) : null, tsbNow = hasLoad ? Math.round(lastDay.ctl) - Math.round(lastDay.atl) : null;
    const ago = hasLoad && agoDay ? { ctl: Math.round(agoDay.ctl * 10) / 10 } : null;
    const last = nights.slice().sort((p, q) => p.date.localeCompare(q.date)).pop() || null;
    const lastRow = of("last")[0] || null, boardLast = (board.training || {}).last_ride || null;
    const lastDate = (boardLast && boardLast.date) || (lastRow && lastRow.d) || null;
    const race = (board.training || {}).next_race || (cal && cal.goal && cal.goal.event_date >= today ? { name: cal.goal.title, date: cal.goal.event_date, priority: cal.goal.priority } : null);
    const raceDate = race && (race.date || race.event_date);
    const planUntil = (board.training || {}).plan_runs_to ? board.training.plan_runs_to.date : null;
    // A null thread list means sharing is off. Never fall back to an older board in that case.
    const threadData = find(thread, "told_lucy");
    const shared = threadData ? threadData.told_lucy : thread == null ? board.told_lucy : null;
    const told = shares.includes("memory") && Array.isArray(shared) ? shared.filter(Boolean) : [];

    const row = {
      rider_id: id, name: member.name || "Athlete", squad: (member.labels || [])[0] || null, has_power: hasLoad, shares_sleep: shares.includes("sleep") || shares.includes("sleep_health"),
      training_status: trainingStatus, done_h: trainingStatus ? null : Math.round(doneH * 100) / 100, done_txt: trainingStatus ? null : hm(doneH), planned_h_to_date: plannedToDate, planned_to_date_txt: hm(plannedToDate), planned_h_week: plannedWeek, planned_week_txt: hm(plannedWeek),
      load_done: loadDone, load_planned_to_date: loadToDate, load_planned_week: loadWeek, load_est: loadEst, load_pct: loadWeek ? Math.round((100 * (loadDone || 0)) / loadWeek) : null,
      key_missed: sessions.filter((x) => x.verdict === "missed" && x.is_key_session).length, tsb_now: tsbNow,
      missed: sessions.filter((s) => s.verdict === "missed").length, waiting: sessions.filter((s) => s.verdict === "awaiting_data").length,
      ctl_now: ctlNow, ctl_6w_ago: ago ? ago.ctl : null, ctl_change_6w: ctlNow != null && ago ? Math.round((ctlNow - ago.ctl) * 10) / 10 : null,
      hrv: last ? last.hrv : null, band_lo: last ? last.band_lo : null, band_hi: last ? last.band_hi : null, hrv_z: last ? last.hrv_z : null, vs_normal: last ? last.vs_normal : null,
      band_nights: last ? last.band_nights : null, asleep_h: last ? last.asleep_h : null, nights_below_7: nights.filter((n) => n.date >= w0 && n.asleep_h != null && n.asleep_h < 7).length,
      last_ride_id: null, last_ride_title: (boardLast && boardLast.title) || (lastRow && lastRow.t) || null, last_ride_sport: null, last_ride_date: lastDate,
      last_ride_txt: lastRow && lastRow.d === lastDate ? hm(num(lastRow.a)) : null, last_ride_w: lastRow && lastRow.d === lastDate ? num(lastRow.b) : null,
      days_since_ride: lastDate ? between(lastDate, today) : null,
      plan_until: planUntil, plan_days_left: planUntil ? between(today, planUntil) : null,
      race_name: race ? race.name || race.title || null : null, race_date: raceDate || null, race_priority: race ? race.priority || null : null, days_to_race: raceDate ? between(today, raceDate) : null,
      today,
      load_cover: of("cover").length ? num(of("cover")[0].a) : null, hours_28d: of("cover").length ? num(of("cover")[0].b) : null,
    };
    const noteText = (n) => (typeof n === "string" ? n : n.words || n.text || n.note || n.body || "");
    const noteDay = (n) => String((n && (n.local || n.noted_at || n.date || n.at || n.created_at || n.updated_at)) || today).slice(0, 10);
    const toldAll = told.map((n) => ({ rider_id: id, noted_at: noteDay(n), text: noteText(n) })).filter((n) => n.text);
    row.notes_7d = toldAll.filter((n) => n.noted_at >= plus(today, -7)).length;
    const book = ((find(thread, "notebook") || {}).notebook || []).filter((n) => !n.closed && n.status !== "closed").map((n) => ({ rider_id: id, noted_at: noteDay(n), kind: n.kind || n.audience || "private", text: noteText(n) })).filter((n) => n.text);
    return { member: { rider_id: id, name: member.name || "Athlete", squad: row.squad, has_power: hasLoad, shares_sleep: row.shares_sleep, with_lucy_since: null, plan_changes: !!member.plan_changes }, row, plan, hours, fit, nights, sessions, told: toldAll, book };
  }

  // ---------- what the page says while it reads, or when it can't ----------
  function status(title, line, button) {
    const box = $("cv-status"), words = box.querySelector(".lucy-empty > div");
    words.replaceChildren();
    const t = document.createElement("div"), l = document.createElement("div");
    t.textContent = title; l.textContent = line; words.append(t, l);
    if (button) { const b = document.createElement("button"); b.type = "button"; b.className = "lucy-button"; b.textContent = button.label; b.addEventListener("click", button.onPress, { once: true }); const holder = document.createElement("div"); holder.append(b); words.append(holder); }
    box.hidden = false;
  }
  const open = async () => { $("cv-status").hidden = true; $("page").hidden = false; for (const p of PAGES) await load(p); };

  async function boot() {
    // a page that brings its own squad (a preview, the designer's set) shows that one and asks Lucy nothing
    if (window.ZEVEN_DATA) return open();
    // outside Claude: the demo squad where the page carries one (the designer's set), else the one thing to do
    if (!window.claude || typeof window.claude.use !== "function") {
      try { await load("data.js"); await load("notebook.js"); } catch { return status("Open this page in Claude", "Signed in to Claude, the page reads your riders from Lucy."); }
      return open();
    }
    status("Reading your riders", "Lucy is reading each rider's week.");
    try { mcp = await window.claude.use("mcp"); } catch { mcp = null; }
    if (!mcp) return status("Open this page in Claude", "Signed in to Claude, the page reads your riders from Lucy.");
    try {
      const { servers } = await mcp.listTools();
      const s = (servers || []).find((x) => x && x.kind !== "artifact" && (x.tools || []).some((t) => t && t.name === FINDER));
      server = s ? s.server : null;
      // the Library reads a TrainingPeaks calendar through the same Lucy, read only (Up_Next)
      if (server) window.CoachLucy = { call: (tool, request) => call(tool, request) };
    } catch { server = null; }
    if (!server) return status("Lucy isn't connected here", "Connect Zeven in Claude's Settings, Connectors, with your coach account, then open this page again.");

    let ws, board;
    try {
      [ws, board] = await Promise.all([call("Coach_Workspace", { kind: "workspace", input: {} }), call("Coach_Board", { kind: "workspace", input: {} })]);
    } catch (e) {
      const code = e && e.code;
      if (PENDING.has(code)) return status("Lucy needs your OK", "The page reads your riders' data from Lucy. It only reads; nothing changes.", { label: "Allow Lucy", onPress: boot });
      if (CONNECT.has(code)) return status("Lucy isn't connected here", "Connect Zeven in Claude's Settings, Connectors, with your coach account, then open this page again.");
      return status("Lucy didn't answer", String((e && e.message) || e).slice(0, 200), { label: "Try Again", onPress: boot });
    }
    const roster = ((find(ws, "riders") || {}).riders || []).filter((r) => r && r.id);
    const today = (find(board, "today") || {}).today || iso(new Date());
    if (!roster.length) return status("No riders yet", "Invite riders in Account, Coaching on the Zeven website. Each one shows here once they accept.");
    const onBoard = new Map((((find(board, "riders") || {}).riders) || []).map((r) => [r.id, r]));

    status("Reading your riders", `Lucy is reading ${roster.length} ${roster.length === 1 ? "rider" : "riders"}.`);
    const per = roster.map((m) => {
      const training = (m.shares || []).includes("training");
      const who = { kind: "athlete", id: m.id };
      return [
        () => (training ? call("Archive", { ...who, input: { sql: RIDER_SQL } }).then(table) : []),
        () => (training ? call("Rider_Calendar", { ...who, input: {} }) : null),
        () => call("Rider_Thread", { ...who, input: {} }),
      ];
    });
    const answers = await pool(per.flat());
    const ok = (x) => (x && x.error ? null : x);
    const done = roster.map((m, i) => rider(m, onBoard.get(m.id) || {}, ok(answers[3 * i]) || [], ok(answers[3 * i + 1]), answers[3 * i + 2], today));

    const set = (title, description, columns, rows) => ({ title, description, columns, rows });
    window.ZEVEN_DATA = {
      today,
      datasets: {
        riders: set("Your riders", "Every rider in your coaching space, with their squad and what they share.", ["rider_id", "name", "squad", "has_power", "shares_sleep", "with_lucy_since", "plan_changes"], done.map((d) => d.member)),
        board: set("This week, athlete by athlete", "One row per athlete: hours and load (rides and runs) against the plan, fitness and form, last night, the last session, the plan's reach and the next race.", [], done.map((d) => d.row)),
        compliance_weeks: set("Plan outcomes per week, 12 weeks", "Planned sessions up to today by Lucy's outcome.", [], done.flatMap((d) => d.plan)),
        weeks: set("Hours per week, done and planned", "Hours per week, every sport, and the hours the plan held where Lucy's calendar gives them.", [], done.flatMap((d) => d.hours)),
        fitness: set("Fitness (CTL), six weeks", "Daily fitness from training load across sports.", [], done.flatMap((d) => d.fit)),
        sleep: set("Nights against their own normal", "HRV, sleep and resting HR for the last 14 nights, with the rider's own 28-night band.", [], done.flatMap((d) => d.nights)),
        this_week: set("This week's sessions", "Each rider's sessions this week with Lucy's outcome, and what answered no session.", [], done.flatMap((d) => d.sessions)),
        notes: set("Shared notes", "What a rider told Lucy and shares with their coach, newest first.", [], done.flatMap((d) => d.told).sort((p, q) => q.noted_at.localeCompare(p.noted_at))),
        notebook: set("Your notebook", "Your notes on each rider: private, instructions their Lucy follows, and what they told you.", [], done.flatMap((d) => d.book)),
      },
    };
    await open();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else setTimeout(boot);
})();
