// The Calendar: your weeks as a training platform shows them, a week to a row, Monday to Sunday and the week
// summed up at its end. Every planned session stands beside what was done for it, its card coloured by how close
// the work came to the plan; what no session asked for stands as it was done. Each day carries the night's resting
// heart rate and HRV; each week its fitness, fatigue and form, and hours, load, distance, climb and work against
// the plan. Load is one across sports: a ride's TSS, a run's estimated TSS (rTSS, Logic.planLoad and live.js).
// An activity opens in place, with its analysis (act.js) and the page's own charts of it (pages.js).
// The same file serves the rider's own page and their coach's view of it:
//   - the rider's: their plan from the Archive (cal_plan: the plan, Lucy's verdicts, what answered each session)
//   - a coach's: the rider's calendar from Rider_Calendar (cal_a, cal_b: also each session's minutes, who set it,
//     why one was cancelled, the races)
// and in both, two Archive reads (the activities, the nights) for the weeks shown. Reads only.
(() => {
  "use strict";
  const COACH = window.COACH || null;

  // ---------- days, as the calendar counts them (dates are days, never instants) ----------
  const iso = (d) => d.toISOString().slice(0, 10);
  const at = (s) => new Date(String(s).slice(0, 10) + "T00:00:00Z");
  const plus = (s, n) => { const d = at(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const monday = (s) => plus(s, -((at(s).getUTCDay() + 6) % 7));
  const monthEnd = (mon) => { const [y, m] = mon.split("-").map(Number); return iso(new Date(Date.UTC(y, m, 0))); };
  const stepMonth = (mon, n) => { const [y, m] = mon.split("-").map(Number); return iso(new Date(Date.UTC(y, m - 1 + n, 1))).slice(0, 7); };
  const monthName = (mon) => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(at(mon + "-01"));
  const dayName = (s, style = "short") => new Intl.DateTimeFormat("en-GB", { weekday: style, timeZone: "UTC" }).format(at(s));
  const dm = (s) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(at(s));
  const longDay = (s) => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(at(s));

  // ---------- numbers, as a coach reads them ----------
  const num = (v) => (v == null || v === "" || !Number.isFinite(+v) ? null : +v);
  const hms = (secs) => { if (secs == null) return null; const s = Math.round(secs), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`; };
  const hm = (mins) => { if (mins == null) return null; const m = Math.round(mins); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
  const whole = (v) => (v == null ? null : new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(v));
  const one = (v) => (v == null ? null : new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 }).format(v));
  const signed = (v) => (v == null ? null : `${v > 0 ? "+" : v < 0 ? "−" : ""}${whole(Math.abs(v))}`);
  const fam = (sport) => { const k = String(sport || "").toLowerCase(); return /run/.test(k) ? "run" : /ride|cycl|bik/.test(k) ? "ride" : "other"; };
  const SPORT_NAME = { ride: "Ride", run: "Run", other: "Other" };
  const DASH = "–";

  // ---------- a coach's view: the rider's calendar (Rider_Calendar), its parts as rows, each with what it is in k ----------
  const holding = (key, ...xs) => { for (let a of xs) { if (typeof a === "string") { try { a = JSON.parse(a); } catch { continue; } } for (const o of [a, a && a.data, a && a.result]) if (o && typeof o === "object" && o[key] !== undefined) return o; } return null; };
  function fromCalendar({ answer, items }) {
    const o = holding("sessions", answer, ...(Array.isArray(items) ? items : []));
    if (!o) throw new Error("Lucy answered without the rider's calendar");
    const rows = [];
    for (const s of o.sessions || []) rows.push({ k: "s", id: s.id || null, date: s.date, sport: s.sport, name: s.name, key: !!s.key, by_coach: !!s.by_coach, minutes: num(s.minutes), est_tss: num(s.est_tss), verdict: s.verdict || null, status: s.status || null,
      act: (s.answered_by && s.answered_by.activity_id) || null, act_min: s.answered_by ? num(s.answered_by.moving_min) : null, act_tss: s.answered_by ? num(s.answered_by.tss) : null });
    for (const c of o.cancelled || []) rows.push({ k: "x", date: c.date, name: c.name, reason: c.reason && c.reason.kind ? String(c.reason.kind) : null });
    for (const e of o.events || []) rows.push({ k: "e", date: e.date || e.event_date, name: e.name || e.title || "Race", priority: e.priority || null });
    for (const w of o.weeks || []) rows.push({ k: "w", date: w.week_start, block: w.block || null, planned_min: w.planned ? num(w.planned.minutes) : null, planned_tss: w.planned ? num(w.planned.est_tss) : null, ctl: w.load ? num(w.load.ctl) : null, tsb: w.load ? num(w.load.tsb) : null });
    if (o.goal && o.goal.event_date) rows.push({ k: "g", date: o.goal.event_date, name: o.goal.title || "Goal", priority: o.goal.priority || null });
    return { columns: ["k", "date", "name"], rows, truncated: false };
  }
  dash.loader("cal_a", { description: "Turns the rider's calendar into rows: sessions, cancelled ones, races, weeks.", fn: fromCalendar });
  dash.loader("cal_b", { description: "Turns the rider's calendar into rows: sessions, cancelled ones, races, weeks.", fn: fromCalendar });
  dash.loader("cal_plan", { description: "Turns Lucy's table into rows.", fn: ZV.table });
  dash.loader("cal_acts", { description: "Turns Lucy's table into rows.", fn: ZV.table });
  dash.loader("cal_days", { description: "Turns Lucy's table into rows.", fn: ZV.table });

  // the Calendar draws again when its answers arrive (the rider page redraws for its own datasets only)
  const SETS = COACH ? ["cal_a", "cal_b", "cal_acts", "cal_days"] : ["cal_plan", "cal_acts", "cal_days"];
  let sig = "";
  dash.onData(() => {
    if (typeof View === "undefined" || View.state.page !== "cal" || View.state.act) return;
    const p = dash.params(), next = [p.cala, p.calz, ...SETS.map((id) => { const s = dash.__state(id); return `${s.status}:${(s.data || []).length}`; })].join("|");
    if (next !== sig) { sig = next; View.redraw(); }
  });
  const rowsOf = (s) => (s && s.status === "ok" && Array.isArray(s.data) ? s.data : []);

  // ---------- how close the work came to the plan: the card's colour ----------
  // Lucy's verdicts first (missed, not known yet), then the time done against the time planned:
  // 80–120 % Cypress, 50–150 % Rise, beyond Warm. Missed is Rush; what is still ahead carries no colour.
  function tone(s, a, today) {
    if (s.verdict === "missed") return { cls: "is-missed", series: "var(--c-rush)", say: "Missed" };
    if (s.verdict === "awaiting_data") return { cls: "is-wait", series: null, say: "Waiting for the file" };
    if (s.verdict === "not_sent") return { cls: "is-wait", series: null, say: "Never sent to a device" };
    const doneMin = a ? num(a.secs) / 60 : s.act_min;
    if (a || s.verdict === "executed_as_structured" || s.verdict === "trained_on_planned_day") {
      const ratio = s.minutes && doneMin != null ? doneMin / s.minutes : null, share = ratio == null ? "" : `, ${Math.round(ratio * 100)} % of the time planned`;
      const what = s.verdict === "executed_as_structured" ? "Done as structured" : "Trained that day";
      if (ratio == null || (ratio >= 0.8 && ratio <= 1.2)) return { cls: "is-done", series: "var(--c-cypress)", say: what + share };
      if (ratio >= 0.5 && ratio <= 1.5) return { cls: "is-part", series: "var(--c-rise)", say: what + share };
      return { cls: "is-off", series: "var(--c-warm)", say: what + share };
    }
    if (s.date < today) return { cls: "is-wait", series: null, say: "Not judged yet" };
    return { cls: "is-plan", series: null, say: s.date === today ? "Today" : "To come" };
  }

  // ---------- a card: one session, one activity, a race ----------
  function card({ title, sport, key, figs, plan, t, onOpen, struck, icon }) {
    const h = View.h, f = fam(sport);
    const top = h("span", { class: "cal-card-top" }, icon === null ? null : View.icon(icon || View.SPORT_ICON[f] || "Barbell"), h("b", {}, title || SPORT_NAME[f]));
    // figures and the plan as pieces that wrap whole; a key session says so first, where the plan is
    const bits = (list) => list.filter(Boolean).map((x) => h("span", typeof x === "string" && !/\d/.test(x) ? { class: "is-words" } : {}, x));
    const planBits = bits([key ? h("em", { class: "cal-key" }, "Key") : null, ...(plan ? String(plan).split(" · ") : [])]);
    const b = h(onOpen ? "button" : "div", { class: `cal-card ${t ? t.cls : "is-free"}${struck ? " is-struck" : ""}`, "--series": t && t.series ? t.series : "var(--border-medium-base)", "--sport": View.SPORT[f], title: t && t.say ? t.say : null, ...(onOpen ? { type: "button", onclick: onOpen } : {}) },
      top, figs ? h("span", { class: "cal-card-figs" }, ...bits(String(figs).split(" · "))) : null, planBits.length ? h("span", { class: "cal-card-plan" }, ...planBits) : null);
    return b;
  }
  // the load of what was done: each activity's own (a ride's TSS, a run's estimated rTSS), else the one Lucy
  // credited its session with; none known → null
  const loadOfAct = (a) => (num(a.tss) != null ? num(a.tss) : num(a.rtss));
  function tssOf(acts, sessions) {
    let sum = 0, known = false;
    for (const a of acts) {
      const own = loadOfAct(a), s = own == null ? sessions.find((x) => x.a === a && x.act_tss != null) : null, v = own != null ? own : s ? s.act_tss : null;
      if (v != null) { sum += v; known = true; }
    }
    return known ? sum : null;
  }
  const figsOf = (a) => [hms(num(a.secs)), num(a.km) != null ? `${one(num(a.km))} km` : null, num(a.tss) != null ? `${whole(num(a.tss))} TSS` : num(a.rtss) != null ? `${whole(num(a.rtss))} rTSS` : null].filter(Boolean).join(" · ");
  // a session's load: the plan's own TSS, else a run's minutes at the usual rTSS an hour ("≈", it is an estimate)
  const loadOfPlan = (s) => (typeof Logic !== "undefined" && Logic.planLoad ? Logic.planLoad(s.sport, s.minutes, s.est_tss) : s.est_tss != null ? { v: s.est_tss, est: false } : null);
  const loadWords = (s) => { const q = loadOfPlan(s); return q ? `${q.est ? "≈" : ""}${whole(q.v)} ${q.est ? "rTSS" : "TSS"}` : null; };
  const planOf = (s, prefix) => { const p = [hm(s.minutes), loadWords(s)].filter(Boolean).join(" · "); return p ? (prefix ? `${prefix} ${p}` : p) : null; };

  // ---------- a dialog: a planned session, or an activity without a recording ----------
  function dialog(title, body) {
    const h = View.h;
    const dlg = h("dialog", { class: "lucy-dialog", "aria-label": title }, h("header", {}, h("h2", {}, title), h("button", { type: "button", class: "lucy-close", "aria-label": "Close" }, View.icon("X", "m"))), h("div", {}, body));
    dlg.addEventListener("close", () => dlg.remove());
    document.body.append(dlg); lucyPart.dialog(dlg);
  }
  const fact = (label, value) => (value == null || value === "" ? null : View.h("div", { class: "cal-fact" }, View.h("span", {}, label), View.h("b", {}, String(value))));
  function openSession(s, a, t) {
    const h = View.h, L = Logic, p = L.rows("plan").find((q) => q.date === s.date && q.name === s.name) || {};
    dialog(s.name, h("div", { class: "cal-dialog" },
      h("div", { class: "cal-facts" }, [fact("Day", longDay(s.date)), fact("Sport", SPORT_NAME[fam(s.sport)]), fact("Planned", hm(s.minutes) ? `${hm(s.minutes)} h` : null), fact(loadOfPlan(s) && loadOfPlan(s).est ? "Planned Load, About" : "Planned TSS", loadWords(s)),
        fact("Kind", s.key ? "Key session" : null), COACH ? fact("Set by", s.by_coach ? "You" : "Lucy") : null, fact("Outcome", t && t.say ? t.say : null), fact("Block", p.block || s.block ? String(p.block || s.block).replace(/^./, (c) => c.toUpperCase()) : null)].filter(Boolean)),
      p.purpose || s.purpose ? h("p", { class: "lucy-text" }, p.purpose || s.purpose) : null,
      p.description || s.description ? h("p", { class: "lucy-text cal-quiet" }, p.description || s.description) : null,
      a ? h("button", { type: "button", class: "lucy-button", onclick: (e) => { e.target.closest("dialog").close(); openActivity(a, s); } }, "Open the Activity") : null));
  }
  function openActivity(a, session) {
    View.state.actPlan = session ? { act: a.id, name: session.name, sport: session.sport, key: session.key, minutes: session.minutes, est_tss: session.est_tss, verdict: session.verdict, date: session.date } : null;
    const rec = a.has_rec === true || a.has_rec === "true";
    if (rec && Logic.rides().some((r) => r.id === a.id)) { View.state.act = a.id; View.state.ride = a.id; View.redraw(); window.scrollTo(0, 0); return; }
    const h = View.h;
    dialog(a.title || SPORT_NAME[fam(a.sport)], h("div", { class: "cal-dialog" }, h("div", { class: "cal-facts" }, [fact("Day", longDay(a.date)), fact("Moving Time", hms(num(a.secs))), fact("Distance", num(a.km) != null ? `${one(num(a.km))} km` : null),
      fact("Climb", num(a.ascent_m) != null ? `${whole(num(a.ascent_m))} m` : null), fact("TSS", whole(num(a.tss))), fact("IF", num(a.if_) != null ? num(a.if_).toFixed(2) : null), fact("NP", num(a.np_w) != null ? `${whole(num(a.np_w))} W` : null),
      fact("Work", num(a.work_kj) != null ? `${whole(num(a.work_kj))} kJ` : null), fact("Average Power", num(a.avg_w) != null ? `${whole(num(a.avg_w))} W` : null), fact("Average Heart Rate", num(a.hr) != null ? `${whole(num(a.hr))} bpm` : null),
      fact("Average Cadence", num(a.cad) != null ? `${whole(num(a.cad))} rpm` : null)].filter(Boolean)),
      h("p", { class: "lucy-text cal-quiet" }, rec ? "Its recording is older than the twelve months the analysis reaches." : "This activity carries no recording, so there is no analysis to open.")));
  }

  // ---------- the activity's own numbers, by its sport: a ride's load and watts, a run's pace ----------
  function summary(a) {
    const f = fam(a.sport), secs = num(a.secs), km = num(a.km), up = num(a.ascent_m), tss = num(a.tss), np = num(a.np_w), avg = num(a.avg_w), kj = num(a.work_kj), hr = num(a.hr), IF = num(a.if_);
    const pace = f === "run" && km && secs ? secs / km : null, mmss = (x) => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, "0")}`;
    const cards = [[hms(secs), null, "Moving Time"]];
    if (km != null) cards.push([one(km), "km", "Distance"]);
    if (up != null) cards.push([whole(up), "m", "Climb"]);
    if (pace) cards.push([mmss(pace), "/km", "Average Pace"]);
    if (tss != null) cards.push([whole(tss), "TSS", IF != null ? `Load · IF ${IF.toFixed(2)}` : "Load"]);
    else if (num(a.rtss) != null) cards.push([whole(num(a.rtss)), "rTSS", num(a.gap_s) ? `Load, Estimated · GAP ${mmss(num(a.gap_s))}` : "Load, Estimated"]);
    if (np != null) cards.push([whole(np), "W", avg != null ? `NP · ${whole(avg)} W Average` : "NP"]);
    else if (avg != null) cards.push([whole(avg), "W", "Average Power"]);
    if (kj != null) cards.push([whole(kj), "kJ", "Work"]);
    if (hr != null) cards.push([whole(hr), "bpm", "Average Heart Rate"]);
    return cards.slice(0, 6);
  }

  // ---------- the activity, opened in place: its analysis and the page's own charts of it (pages.js) ----------
  // The way back leads where it came from: the Calendar, or the page that opened it (a best on Form, a run on Today)
  function activity(el) {
    const V = View, id = V.state.act, from = V.state.from && V.state.from !== "cal" ? V.state.from : null;
    const close = () => { V.state.act = null; V.state.actPlan = null; document.body.classList.remove("is-act"); };
    const NAMES = { today: "Today", form: "Form", goal: "Goal", sleep: "Night", fuel: "Nutrition" };
    const back = from && NAMES[from] ? { page: from, label: NAMES[from], go: () => { close(); V.go(from); } } : { page: "cal", label: "Calendar", go: () => { close(); V.redraw(); window.scrollTo(0, 0); } };
    el.classList.add("cal-act");
    document.body.classList.add("is-act");
    V.renderer("ride")(el, back);
    // the activity page tops its analysis with the month's numbers; here the activity's own stand there
    const listed = (V.state.calActs || []).find((x) => x.id === id), t = !listed && Logic.rideT ? Logic.rideT(id) : null;
    const a = listed || (t ? { ...t, secs: t.hours * 3600, hr: t.avg_hr } : null), monthStats = el.querySelector(":scope > .lucy-stat-cards");
    if (a && monthStats) monthStats.replaceWith(V.stats(summary(a)));
  }

  // ---------- the Calendar ----------
  function calendar(el) {
    const V = View, h = V.h, T = Logic.TODAY;
    el.classList.remove("cal-act");
    if (V.state.act) return activity(el);
    document.body.classList.remove("is-act");
    const st = (V.state.cal = V.state.cal || { mon: T.slice(0, 7) });
    const first = monday(st.mon + "-01"), last = plus(monday(monthEnd(st.mon)), 6), nWeeks = Math.round((at(last) - at(first)) / 864e5 + 1) / 7;
    dash.setParams({ cala: first, calb: plus(first, 35), calz: last });
    const inWin = (d) => d >= first && d <= last;
    // the plan: a coach's from Rider_Calendar, the rider's own from the Archive (with the goal as its race)
    let PLAN, calRows;
    if (COACH) {
      const A = dash.data("cal_a"), B = nWeeks > 5 ? dash.data("cal_b") : null;
      PLAN = [A, B]; calRows = [...rowsOf(A), ...rowsOf(B)].filter((r) => inWin(r.date));
    } else {
      const P = dash.data("cal_plan"), g = Logic.goal(), race = g && g.days != null ? plus(T, g.days) : null;
      PLAN = [P];
      calRows = rowsOf(P).filter((r) => inWin(r.date)).map((r) => r.k === "x" ? { k: "x", date: r.date, name: r.name, reason: null }
        : { k: "s", id: r.id, date: r.date, sport: r.sport, name: r.name, key: r.key === true || r.key === "true", minutes: Logic.planMinutes(r), est_tss: num(r.est_tss), verdict: r.verdict || null, status: r.status || null, act: r.act || null, act_min: null, act_tss: null, block: r.block || null, purpose: r.purpose || null, description: r.description || null });
      if (race && inWin(race)) calRows.push({ k: "g", date: race, name: g.goal, priority: null });
    }
    const ACT = dash.data("cal_acts"), DAYS = dash.data("cal_days");
    const acts = rowsOf(ACT).filter((a) => inWin(a.date)), days = new Map(rowsOf(DAYS).map((r) => [r.date, r]));
    V.state.calActs = acts;
    const reading = [...PLAN, ACT, DAYS].some((s) => s && s.status === "loading") || !days.has(first);
    const failed = [...PLAN, ACT, DAYS].find((s) => s && s.status === "error");
    // fitness, fatigue and form on a day: one load over rides and runs (live.js); a coach's calendar carries its own for a week
    const loadOn = (d) => (Logic.loadOn ? Logic.loadOn(d) : null);

    // pair every session with the activity that answered it, else one of its sport that day
    // (copies: the answers' rows are kept between draws, and a pairing belongs to this draw alone)
    const sessions = calRows.filter((r) => r.k === "s").map((r) => ({ ...r, a: null })), used = new Set();
    const named = (id) => (id ? acts.find((x) => !used.has(x.id) && (x.id === id || x.id.startsWith(id))) : null);
    for (const s of sessions) { const a = named(s.act); if (a) { used.add(a.id); s.a = a; } }
    // where Lucy named no activity, one of the session's sport that day stands for it, as a coach would pair them
    for (const s of sessions) {
      if (s.a || s.verdict === "missed" || s.date > T) continue;
      const a = acts.find((x) => !used.has(x.id) && x.date === s.date && fam(x.sport) === fam(s.sport));
      if (a) { used.add(a.id); s.a = a; }
    }
    const free = acts.filter((a) => !used.has(a.id)), cancelled = calRows.filter((r) => r.k === "x"), races = calRows.filter((r) => r.k === "e" || r.k === "g"), weeksMeta = new Map(calRows.filter((r) => r.k === "w").map((r) => [r.date, r]));
    if (!COACH) for (let w = 0; w < nWeeks; w++) { const mon = plus(first, 7 * w), sun = plus(mon, 6), b = new Map(); for (const s of sessions) if (s.date >= mon && s.date <= sun && s.block) b.set(s.block, (b.get(s.block) || 0) + 1); if (b.size) weeksMeta.set(mon, { date: mon, block: [...b].sort((x, y) => y[1] - x[1])[0][0], ctl: null, tsb: null }); }

    // the head: the month, stepped
    const go = (n) => { st.mon = stepMonth(st.mon, n); V.redraw(); };
    el.append(V.head({ title: monthName(st.mon), controls: [V.stepper({ label: st.mon === T.slice(0, 7) ? "This Month" : monthName(st.mon).split(" ")[0], what: "month", prev: () => go(-1), next: () => go(1) })],
      buttons: st.mon !== T.slice(0, 7) ? [{ icon: "CalendarBlank", label: "Today", onclick: () => { st.mon = T.slice(0, 7); V.redraw(); } }] : [] }));

    // the month in four numbers: what was done of what was planned, up to today
    const inMonth = (d) => d.slice(0, 7) === st.mon, toDate = (d) => d <= T;
    const mSess = sessions.filter((s) => inMonth(s.date) && toDate(s.date)), mActs = acts.filter((a) => inMonth(a.date));
    const plannedMin = mSess.reduce((t, s) => t + (s.minutes || 0), 0), doneMin = mActs.reduce((t, a) => t + (num(a.secs) || 0) / 60, 0);
    const mLoads = mSess.map(loadOfPlan).filter(Boolean), plannedTss = mLoads.reduce((t, q) => t + q.v, 0), plannedEst = mLoads.some((q) => q.est), doneTss = tssOf(mActs, sessions);
    const doneN = mSess.filter((s) => s.a || s.verdict === "executed_as_structured" || s.verdict === "trained_on_planned_day").length;
    const lastDay = monthEnd(st.mon) < T ? monthEnd(st.mon) : T, read = loadOn(lastDay), carried = [...weeksMeta.values()].filter((w) => w.date <= T && w.ctl != null).pop();
    const ctlNow = read ? { ctl: read.ctl, date: read.date } : carried ? { ctl: carried.ctl, date: carried.date } : null;
    el.append(V.stats([
      [hm(doneMin) || "0:00", plannedMin ? `/ ${hm(plannedMin)} h` : "h", st.mon === T.slice(0, 7) ? "Hours, Month to Date" : "Hours"],
      [doneTss == null ? DASH : whole(doneTss), plannedTss ? `/ ${plannedEst ? "≈" : ""}${whole(plannedTss)} TSS` : "TSS", st.mon === T.slice(0, 7) ? "Load, Month to Date" : "Load"],
      [mSess.length ? `${doneN}` : DASH, mSess.length ? `of ${mSess.length}` : null, "Sessions Done"],
      [ctlNow ? whole(num(ctlNow.ctl)) : DASH, ctlNow ? "CTL" : null, ctlNow ? `Fitness · ${dm(ctlNow.date)}` : "Fitness"],
    ]));

    // the weeks
    const grid = h("div", { class: "cal" + (reading ? " is-reading" : "") });
    grid.append(h("div", { class: "cal-row cal-names" }, ...[0, 1, 2, 3, 4, 5, 6].map((i) => h("span", {}, dayName(plus(first, i)))), h("span", {}, "Week")));
    for (let w = 0; w < nWeeks; w++) {
      const mon = plus(first, 7 * w), sun = plus(mon, 6), row = h("div", { class: "cal-row cal-week" });
      for (let i = 0; i < 7; i++) {
        const d = plus(mon, i), m = days.get(d) || {}, out = !inMonth(d);
        const cell = h("div", { class: `cal-day${d === T ? " is-today" : ""}${out ? " is-out" : ""}${d > T ? " is-ahead" : ""}`, "data-date": d });
        cell.append(h("div", { class: "cal-date" }, h("span", { class: "cal-dname" }, dayName(d, "long")), h("b", {}, d.slice(8, 10).replace(/^0/, "") + (d.slice(8, 10) === "01" ? ` ${dm(d).split(" ")[1]}` : ""))));
        const night = [num(m.rhr) != null ? `RHR ${m.rhr}` : null, num(m.hrv) != null ? `HRV ${m.hrv}` : null].filter(Boolean);
        if (night.length) cell.append(h("div", { class: "cal-night", title: [num(m.rhr) != null ? `Resting heart rate ${m.rhr} bpm` : null, num(m.hrv) != null ? `HRV ${m.hrv} ms` : null, num(m.asleep_h) != null ? `${hm(num(m.asleep_h) * 60)} h asleep` : null].filter(Boolean).join(" · ") }, V.icon("Heartbeat"), ...night.map((x) => h("span", {}, x))));
        for (const r of races.filter((x) => x.date === d)) cell.append(h("div", { class: "cal-card is-race", "--series": "var(--pulse)" }, h("span", { class: "cal-card-top" }, V.icon("FlagBanner"), h("b", {}, r.name)), h("span", { class: "cal-card-figs" }, r.priority ? `${r.priority} race` : "Race")));
        for (const s of sessions.filter((x) => x.date === d)) {
          const t = tone(s, s.a, T);
          cell.append(card({ title: s.name, sport: s.sport, key: s.key, t,
            figs: s.a ? figsOf(s.a) : t.cls === "is-missed" ? "Missed" : (t.cls === "is-plan" || t.cls === "is-wait") ? planOf(s) : s.act_min != null ? hm(s.act_min) : null,
            plan: s.a || t.cls === "is-missed" ? planOf(s, "Plan") : t.cls === "is-wait" ? t.say : null,
            onOpen: s.a ? () => openActivity(s.a, s) : () => openSession(s, s.a, t) }));
        }
        for (const a of free.filter((x) => x.date === d)) cell.append(card({ title: a.title || SPORT_NAME[fam(a.sport)], sport: a.sport, figs: figsOf(a), plan: null, t: { cls: "is-free", series: null, say: "No session asked for it" }, onOpen: () => openActivity(a) }));
        for (const c of cancelled.filter((x) => x.date === d)) cell.append(card({ title: c.name, sport: "", icon: null, figs: c.reason ? `Cancelled · ${c.reason}` : "Cancelled", t: { cls: "is-cancelled", series: null, say: "Cancelled" }, struck: true }));
        row.append(cell);
      }
      row.append(weekSum(mon, sun, sessions, acts, loadOn, weeksMeta.get(mon), T));
      grid.append(row);
    }
    el.append(V.section("Weeks", failed ? "Lucy didn't answer" : reading ? "Reading…" : `${nWeeks} Weeks`, grid));
    if (failed) el.append(V.empty("Part of the calendar didn't come", String(failed.message || "Lucy did not answer").slice(0, 160)));
  }

  // ---------- a week summed up at its end ----------
  function weekSum(mon, sun, sessions, acts, loadOn, meta, T) {
    const h = View.h, inW = (d) => d >= mon && d <= sun;
    const ws = sessions.filter((s) => inW(s.date)), wa = acts.filter((a) => inW(a.date));
    const pMin = ws.reduce((t, s) => t + (s.minutes || 0), 0), dMin = wa.reduce((t, a) => t + (num(a.secs) || 0) / 60, 0);
    const wLoads = ws.map(loadOfPlan).filter(Boolean), pTss = wLoads.reduce((t, q) => t + q.v, 0), pEst = wLoads.some((q) => q.est), dTss = tssOf(wa, sessions);
    const km = wa.reduce((t, a) => t + (num(a.km) || 0), 0), up = wa.reduce((t, a) => t + (num(a.ascent_m) || 0), 0), kj = wa.reduce((t, a) => t + (num(a.work_kj) || 0), 0);
    const doneN = ws.filter((s) => s.a || s.verdict === "executed_as_structured" || s.verdict === "trained_on_planned_day").length;
    // fitness, fatigue and form on the week's last day (today, for this week; none for a week ahead)
    const pm = mon <= T ? loadOn(sun > T ? T : sun) : null;
    const ctl = pm ? num(pm.ctl) : meta && mon <= T ? meta.ctl : null, atl = pm ? num(pm.atl) : null, tsb = pm ? num(pm.tsb) : meta && mon <= T ? meta.tsb : null;
    const bar = (done, planned) => planned ? h("div", { class: "lucy-progress", role: "progressbar", "aria-valuenow": Math.round(Math.min(100, (100 * done) / planned)), "aria-valuemin": "0", "aria-valuemax": "100", "--value": `${Math.min(100, (100 * done) / planned)}%`, "--series": done >= 0.8 * planned ? "var(--c-cypress)" : "var(--c-warm)" }) : null;
    const line = (label, done, planned) => h("div", { class: "cal-sum-line" }, h("span", {}, label), h("b", {}, done), planned ? h("span", {}, `/ ${planned}`) : null);
    if (!ws.length && !wa.length && (ctl == null || mon > T)) return h("div", { class: "cal-sum is-empty" }, h("span", {}, sun < T ? "Nothing planned or done" : "Nothing planned yet"));
    return h("div", { class: "cal-sum" },
      h("div", { class: "cal-pmc" }, ...[["Fitness", ctl, "CTL"], ["Fatigue", atl, "ATL"], ["Form", tsb, "TSB"]].map(([n, v, u]) => h("div", {}, h("span", {}, n), h("b", {}, v == null ? DASH : u === "TSB" ? signed(v) : whole(v)), h("small", {}, u)))),
      line("Hours", hm(dMin) || "0:00", pMin ? hm(pMin) : null), bar(dMin, pMin),
      line("TSS", dTss == null ? DASH : whole(dTss), pTss ? `${pEst ? "≈" : ""}${whole(pTss)}` : null), bar(dTss || 0, pTss),
      h("div", { class: "cal-sum-facts" },
        ws.length ? h("span", {}, `${doneN} of ${ws.length} sessions`) : null,
        km ? h("span", {}, `${one(km)} km`) : null, up ? h("span", {}, `${whole(up)} m up`) : null, kj ? h("span", {}, `${whole(kj)} kJ`) : null,
        meta && meta.block ? h("span", {}, String(meta.block).replace(/^./, (c) => c.toUpperCase())) : null));
  }

  (window.LUCY_PAGES = window.LUCY_PAGES || {}).cal = calendar;
})();
