// The seven pages of the plugin (SKILL.md, the table of pages), each built from its datasets with the logic of
// logic.js, in Lucy's look and by the six rules: a head, at most one summary, then sections of a heading and
// one part.
(() => {
  const L = Logic, V = View, { h, icon, section, pair, chartCard, stats, empty, row, tile, chip } = View;
  const Rg = ICONS.regular;
  const later = (f) => View.after(f);
  // a session under its heading: the card's status (`state`, hidden on a phone, where it stands on the picture)
  // first at the heading's end, then the other facts
  const sessionSection = (title, end, p, id) => { const card = V.session(p, { status: p.verdict ? V.verdictChip(p.verdict) : null }); return section(title, [card.state, ...(Array.isArray(end) ? end : [end])].filter(Boolean), card, id); };
  // two parts that are not about equally high by themselves: each takes a row of its own
  const apart = (...parts) => { const f = document.createDocumentFragment(); f.append(...parts.filter((x) => x && x.nodeType)); return f; };
  const tableIn = (opts) => { const box = h("div"); later(() => lucyPart.table(box, opts)); return box; };
  const evenLabels = (lo, hi, n, f) => Array.from({ length: n }, (_, i) => f(lo + ((hi - lo) * i) / (n - 1)));
  // the parts the running pages (run.js) are built from
  const C = { section, stats, chartCard, tableIn, row, empty, pair, later };

  // ---------- shared: one night against the rider's own nights ----------
  // where a value stands against its usual on the side that counts: "watch" worse, "good" better
  const sideOf = (m) => { const off = L.offBand(m); if (!off || !m.bad) return null; return (off === "low") === (m.bad === "below") ? "watch" : "good"; };
  // keys: the measures to show; short: three columns (the night, its usual), for a half
  function nightTable(n, { keys, short } = {}) {
    const ms = L.nightMeasures(n).filter((m) => !keys || keys.includes(m.key)), withUnit = (m, t) => `${t}${m.unit ? " " + m.unit : ""}`;
    // a change that rounds to nothing is 0 with its unit, without a sign
    const against = (m) => { if (m.value == null || m.mean == null) return null; const d = +m.value - m.mean, t = m.fmt(Math.abs(d)), sign = /^[0:.,]+$/.test(t) ? "" : d > 0 ? "+" : "−"; return withUnit(m, sign + (sign ? t : "0")); };
    return tableIn({ steady: "table-1", rows: ms, sub: (m) => [m.usual ? `usual ${m.usual}` : "no usual yet", !short && against(m) ? `${against(m)} against it` : null].filter(Boolean).join(" · "), columns: [
      { key: "m", head: "Measure", kind: "name", value: (m) => m.label },
      { key: "v", head: "This Night", kind: "number", value: (m) => (m.value == null ? null : +m.value), text: (m) => withUnit(m, m.text),
        tip: (m) => (m.share ? [["Share of the night", m.share]] : m.nights != null ? [["Your usual rests on", `${m.nights} nights`]] : null), none: () => ({ icon: Rg.CloudSlash, tip: [["Not measured", "The watch sent no value"]] }) },
      { key: "u", head: "Your Usual", kind: "range", value: (m) => (m.value == null ? null : +m.value), text: (m) => m.usual, range: (m) => m.range, tone: sideOf, by: (m) => (m.range ? m.range[0] : null), none: () => ({ tip: [["No usual yet", "It needs 10 nights"]] }) },
      ...(short ? [] : [{ key: "a", head: "Against It", kind: "chip", value: against, tone: sideOf }, { key: "w", head: "7 Nights", kind: "number", value: (m) => m.avg7, text: (m) => withUnit(m, m.fmt(m.avg7)) }]),
    ] });
  }
  // a night's stages as Lucy's night shows them: the time asleep in the ring, a row per stage; against: the
  // seven nights' average stands in each row's small words, else the stage's share of the night
  const NIGHT_KEYS = ["asleep", "hrv", "rhr", "spo2", "breaths", "score"];
  function nightStages(n, { against } = {}) {
    const st = L.nightMeasures(n).filter((m) => L.STAGES.some(([k]) => k === m.key));
    return ringCard({ segments: st.map((m) => ({ value: m.value || 0, color: V.STAGE[m.key], label: m.label, tip: `${L.hm(m.value)} h` })), value: L.hm(n.asleep_h), label: "h asleep" },
      st.map((m) => splitRow(m.label, m.value == null ? "–" : `${L.hm(m.value)} h`, against ? `avg ${m.avg7 == null ? "–" : L.hm(m.avg7)} h` : `· ${m.share ?? "–"}`, parseInt(m.share, 10) || 0, V.STAGE[m.key])));
  }
  // A week as days for lucy-days, as Lucy's web app draws its week: the bar is as high as the day's time is
  // against the longest day of the days shown (done time, or the plan's where nothing is done yet), in the
  // tone of how hard the day is (easy Cypress, moderate Warm, hard Rush; no tone where the day has no load).
  const TONE = { easy: "var(--c-cypress)", moderate: "var(--c-warm)", hard: "var(--c-rush)", none: "var(--fg-secondary)" };
  function weekDays(from, n) {
    const cells = Array.from({ length: n }, (_, i) => {
      const d = L.add(from, i), c = L.dayCell(d);
      const hours = c.total > 0 ? c.total : L.sum(c.sessions, (p) => L.pdur(p.name) || 0);
      const tss = c.total > 0 ? L.sum(c.acts, (a) => a.tss || 0) : L.sum(c.sessions, (p) => p.tss || 0), hard = hours > 0 && tss > 0 ? Math.sqrt(tss / (hours * 100)) : null;
      return { d, c, hours, tone: hard == null ? TONE.none : hard < 0.75 ? TONE.easy : hard < 0.9 ? TONE.moderate : TONE.hard };
    });
    const longest = Math.max(...cells.map((x) => x.hours), 0);
    return cells.map(({ d, c, hours, tone }) => {
      const icons = c.sessions.map((p) => ({ d: Rg[V.SPORT_ICON[L.fam(p.sport)]], on: L.done(p.verdict) }));
      for (const a of c.acts) if (+a.hours >= 0.25 && !c.sessions.some((p) => L.fam(p.sport) === L.fam(a.sport))) icons.push({ d: Rg[V.SPORT_ICON[L.fam(a.sport)]], on: true });
      if (!icons.length && d <= L.TODAY) icons.push(Rg.Coffee);
      return { date: d, dow: L.wd(d), dateN: L.day(d).getUTCDate(), segments: hours > 0 ? [{ value: hours, color: tone }] : [], fill: longest ? hours / longest : 0,
        value: c.value, icons, label: c.missed && !c.total ? "Missed" : c.label, today: d === L.TODAY, muted: c.muted };
    });
  }
  // the newest seven days or nights as a strip
  // A row of days shows as many days as fill its box with tiles of at most 120px (lucyPart.dayCount: seven on a
  // phone, nine in a 1120px row), the same number on every page; the page is drawn again when the box changes
  // between phone and desktop (View.start). list: the days in order, enough for the widest row.
  function recentStrip(list, picked, onPick) {
    const box = h("div");
    // the row follows its width: drawn again with the number of days lucyPart.dayCount gives
    const draw = (n) => {
      const shown = list.slice(-n);
      lucyPart.days(box, { days: shown.map((d) => ({ ...d, date: d.dateN })), selected: shown.findIndex((d) => d.date === picked), onPick: onPick ? (i) => onPick(shown[i].date) : undefined });
    };
    later(() => draw(lucyPart.dayCount(box, draw)));
    return box;
  }
  const splitRow = (label, value, small, share, color, quiet) => h("div", { class: "lucy-split" + (quiet ? " is-quiet" : ""), "--series": color, "--value": `${Math.max(0, Math.min(100, share))}%` }, h("span", {}, label), h("span", {}, value, small ? h("small", {}, " " + small) : null), h("i"));
  function ringCard(ring, splits) { const box = h("div"); later(() => lucyDraw.ring(box, ring)); return h("div", { class: "lucy-ring-card" }, box, h("div", {}, splits)); }

  // =====================================================================================================
  // Today: how the day starts, what it holds, the session, last night, what comes next
  function today(el, way) {
    const f = L.formNow(), g = L.goal(), n = L.lastNight(), tp = L.todayPlan();
    el.append(V.head({ title: L.wdl(L.TODAY), way }));
    el.append(stats([[f ? L.signed(f.tsb) : "–", "TSB", "Form, 7 Days", f ? { moved: f.tsb_7d } : null], [f ? f.ctl : "–", "CTL", "Fitness"], [f ? f.atl : "–", "ATL", "Fatigue"], [g ? g.days : "–", null, "Days to Race"]]));

    // the day as a calendar: sleep, the calendar, what was done. The plan has no clock time: the session is
    // suggested for the first free stretch of the day that holds it, and heads the day only where none does
    const items = [];
    if (n && n.date === L.TODAY) { const w = L.stampMin(n.wake); items.push({ s: 0, e: w / 60, t: "Asleep", sub: `${L.hm(n.asleep_h)} h · woke ${L.clock(w)}`, c: lucyColor.stage.light, sleep: true, go: () => V.go("sleep", { from: "today" }) }); }
    for (const e of L.rows("cal")) { if (e.all_day) continue; const a = L.stampMin(e.start), b = L.stampMin(e.end); items.push({ s: a / 60, e: Math.max(a / 60 + 0.25, b / 60), t: e.title, sub: `${L.clock(a)}–${L.clock(b)}`, c: "var(--fg-tertiary)" }); }
    for (const r of L.rows("acts").filter((q) => q.date === L.TODAY && q.start_utc)) { const a = L.localMin(r.start_utc) / 60; items.push({ s: a, e: a + Math.max(0.25, +r.hours), t: L.title(r), sub: `${L.clock(a * 60)} · ${L.hm(r.hours)} h`, c: V.DAY.training, go: () => V.go("ride", { from: "today", state: { ride: r.id } }) }); }
    // the day's meals: what is logged at its time, and every other meal of the day at the rider's usual time
    // for it (the middle of six weeks). Half an hour each; beside a calendar entry at that time it stands side by side.
    const meals = L.rows("meals").filter((q) => q.slot !== "during_workout"), minute = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5), logged = meals.filter((q) => q.day === L.TODAY);
    for (const m of logged) { const a = minute(m.t) / 60; items.push({ s: a, e: a + 0.5, t: L.SLOTS[m.slot] || "Meal", sub: `${m.t} · ${L.num(m.kcal)} kcal`, c: V.DAY.meal, meal: true, go: () => V.go("fuel", { from: "today" }) }); }
    for (const slot of ["colazione", "pranzo", "spuntino", "cena"]) {
      if (logged.some((m) => m.slot === slot)) continue;
      const times = meals.filter((m) => m.slot === slot && m.day !== L.TODAY).map((m) => minute(m.t)).sort((x, y) => x - y);
      if (times.length < 5) continue; // not a meal this rider usually has
      const a = Math.round(times[Math.floor(times.length / 2)] / 15) / 4;
      if (a * 60 <= L.NOW) continue;
      // Lucy's own entries that lie ahead are planned around the day: `plan` lets the day move them to the nearest free time
      items.push({ s: a, e: a + 0.5, t: L.SLOTS[slot], c: V.DAY.meal, meal: true, plan: true, go: () => V.go("fuel", { from: "today" }) });
    }
    const lo = Math.max(0, Math.min(6, ...items.filter((i) => !i.sleep).map((i) => Math.floor(i.s)), ...items.filter((i) => i.sleep).map((i) => Math.floor(i.e) - 1)));
    const hi = Math.min(24, Math.max(Math.floor(L.NOW / 60) + 3, 18, ...items.map((i) => Math.ceil(i.e))));
    // the first free stretch after now that holds the session, on the half hour, ending by 21:00
    const freeFor = (hours) => { const busy = items.filter((i) => !i.meal).map((i) => [i.s, i.e]).sort((a, b) => a[0] - b[0]); let t = Math.ceil((L.NOW / 60) * 2) / 2; for (const [a, b] of busy) { if (b <= t) continue; if (a - t >= hours) break; t = Math.max(t, Math.ceil(b * 2) / 2); } return t + hours <= 21 ? t : null; };
    const open = [];
    for (const r of tp.filter((q) => q.when === "today")) { const d = L.pdur(r.name), at = d ? freeFor(d) : null; if (at == null) { open.push(r); continue; } items.push({ s: at, e: at + d, t: L.short(r.name), c: V.DAY.training, plan: true, go: () => V.go("week", { from: "today", week: { day: r.date } }) }); }
    const floating = open.map((r) => h("button", { type: "button", class: "day-plan", "--series": V.SPORT[L.fam(r.sport)], onclick: () => document.getElementById("today-session").scrollIntoView({ behavior: "smooth", block: "start" }) },
      h("span", { class: "lucy-label" }, L.short(r.name)), h("span", { class: "lucy-caption" }, [L.sport(r.sport), L.pdur(r.name) ? `${L.hm(L.pdur(r.name))} h` : null, r.tss != null ? `${r.tss} TSS` : null].filter(Boolean).join(" · "))));
    const own = items.filter((i) => i.go && !i.sleep), daySec = section("Your Day", own.length ? `${own.filter((i) => !i.plan).length} of ${own.length} Done` : null, Own.dayTimeline({ items, floating, lo, hi, now: L.NOW / 60 }));

    // today's session beside what comes next
    const t = tp[0], next = L.next().slice(0, 2); // the next two: the week is on the Training page
    const sessionSec = !t ? section("Today's Session", null, empty("Nothing on Your Plan", "Ask me in the chat to plan your week."), "today-session")
      : t.when === "next" ? sessionSection("Rest Day", `Next: ${L.wdm(t.date)}`, t, "today-session")
        : sessionSection("Today's Session", t.block, t, "today-session");
    // today stands together: the day as a calendar, and beside it today's session, last night and what comes
    // up. The three give the day its height, so an hour has room for an entry's name and its time.
    const nightSec = n ? section("Last Night", `${L.clock(L.stampMin(n.bed))}–${L.clock(L.stampMin(n.wake))}`, h("div", { class: "stack" }, nightStages(n), nightTable(n, { keys: ["hrv", "rhr", "asleep"], short: true })))
      : section("Last Night", null, empty("No Night on File", "Wear the watch to bed and the night shows here."));
    el.append(h("div", { class: "lucy-pair is-tall" }, daySec, h("div", { class: "lucy-pair-rows" }, sessionSec, nightSec)));
  }

  // =====================================================================================================
  // Goal: the road to the race, the shape now against the rider's own best, twelve months
  // the nearest of the Athlete Signature's colours for each spoke (Power Sky, Endurance Lavander, Climbing Rush,
  // Training Warm, Mental Sage, Metabolic Lime), one colour per axis, and the durations a power axis is made of
  const SIGNATURE = { threshold: { color: "var(--c-sky)", subs: [600, 1200, 1800, 3600] }, endurance: { color: "var(--c-lavander)" }, vo2: { color: "var(--c-rush)", subs: [180, 300, 480] },
    fitness: { color: "var(--c-warm)" }, volume: { color: "var(--c-sage)" }, sprint: { color: "var(--c-lime)", subs: [5, 15, 30, 60] } };
  const AXES = [["fitness", "Fitness", "Fitness (CTL)", (v) => L.num(v)], ["volume", "Hours", "Hours a Week", (v) => `${L.num(v)} h`], ["endurance", "Long Ride", "Longest Ride", (v) => `${L.hm(v)} h`],
    ["threshold", "Threshold", "Best 20 Min", (v) => `${Math.round(v)} W`], ["vo2", "VO2 Max", "Best 5 Min", (v) => `${Math.round(v)} W`], ["sprint", "Sprint", "Best 15 s", (v) => `${Math.round(v)} W`]];
  function goal(el, way) {
    const g = L.goal();
    el.append(V.head({ title: g ? g.goal : "Your Goal", way }));
    Run.inHead(el);
    const running = Run.mode() === "run";
    if (!g) { el.append(section("The Road to the Race", null, empty("No Goal Yet", "Tell me in the chat what you are training for."))); return; }
    const race = L.add(L.TODAY, g.days), blocks = L.rows("plan_blocks").filter((b) => b.b >= L.TODAY), end = blocks.length ? blocks[blocks.length - 1].b : L.TODAY;
    el.append(stats([[g.days, null, "Days to Go"], [L.wdm(race), null, "Race Day"], [Math.max(0, Math.round(L.between(L.TODAY, end) / 7)), `of ${Math.ceil(g.days / 7)}`, "Plan Weeks"]]));

    // the road: eight weeks back to race day. The phases the plan holds, and after them Lucy's outline back from the
    // race; under them the work week by week (TSS ridden, TSS planned) and fitness over the weeks ridden
    const PH_COL = { base: "var(--c-cypress)", build: "var(--c-warm)", peak: "var(--c-rush)", taper: "var(--c-lavander)", race: "var(--pulse)" };
    const PH_WHAT = running ? Run.PH_WHAT : { base: "aerobic volume, the long ride growing week by week", build: "threshold and VO2 work, rides as long as the race", peak: "race rehearsals, the efforts the course asks for", taper: "less volume, short sharp efforts, fresh legs" };
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1), colOf = (k) => PH_COL[(k || "").toLowerCase().split(/\s/)[0]] || "var(--pulse)";
    const from = L.add(L.monday(L.TODAY), -56), raceWk = L.monday(race), planR = L.rows("plan"), pmcR = L.rows("pmc");
    const wkList = []; for (let w = from; w <= raceWk; w = L.add(w, 7)) wkList.push(w);
    const blockOf = (w) => { const c = new Map(); for (const r of planR) if (r.date >= w && r.date <= L.add(w, 6) && r.block) c.set(r.block, (c.get(r.block) || 0) + 1); return c.size ? [...c].sort((x, y) => y[1] - x[1])[0][0] : null; };
    const planWeeks = wkList.filter((w) => planR.some((r) => r.date >= w && r.date <= L.add(w, 6) && w >= L.monday(L.TODAY)));
    const planEnd = planWeeks.length ? L.add(planWeeks[planWeeks.length - 1], 6) : L.add(L.monday(L.TODAY), -1);
    const wkBlock = new Map(); let lastB = null;
    for (const w of wkList) { if (w > planEnd) break; const b0 = blockOf(w) || (w < L.monday(L.TODAY) ? "ridden" : lastB || "this week"); wkBlock.set(w, b0); if (blockOf(w)) lastB = blockOf(w); }
    // a week with no block of its own, before the first named one ahead, joins it
    { const ws = [...wkBlock.keys()]; for (let i = ws.length - 1; i >= 0; i--) if (wkBlock.get(ws[i]) === "this week" && i + 1 < ws.length) wkBlock.set(ws[i], wkBlock.get(ws[i + 1])); }
    const phases = []; for (const [w, b0] of wkBlock) { const lp = phases[phases.length - 1]; if (lp && lp.key === b0 && lp.past === (w < L.monday(L.TODAY))) lp.b = L.add(w, 6); else phases.push({ key: b0, name: b0 === "ridden" ? "Ridden" : cap(b0), a: w, b: L.add(w, 6), planned: b0 !== "ridden", past: w < L.monday(L.TODAY), color: b0 === "ridden" ? "var(--fg-tertiary)" : colOf(b0), what: PH_WHAT[(b0 || "").toLowerCase()] }); }
    // Lucy's outline for what the plan does not hold yet: taper in race week, three weeks of peak, up to ten of build, base before
    const left = Math.max(0, Math.round(L.between(L.add(planEnd, 1), raceWk) / 7));
    if (left > 0) { let n = left; const take = (k) => { const t = Math.min(n, k); n -= t; return t; };
      let tp = take(1), pk = take(3), bd = take(10), bs = n; if (bs > 0 && bs < 3) { bd += bs; bs = 0; } const seq = [["base", bs], ["build", bd], ["peak", pk], ["taper", tp]]; let at = L.add(planEnd, 1);
      for (const [k, wks] of seq) if (wks > 0) { const end = k === "taper" ? race : L.add(at, 7 * wks - 1); phases.push({ key: k + "-o", name: cap(k), a: at, b: end, planned: false, color: PH_COL[k], what: PH_WHAT[k] }); at = L.add(end, 1); } }
    const phaseOf = (w) => phases.find((q) => w >= q.a && w <= q.b);
    // with runs in your training the road uses one total across sports; a
    // runner with no Critical Speed yet reads it in hours, a cyclist as Lucy keeps it
    const useLoad = !!L.loadMeta().has_run, all = L.loadAll();
    const loadWeeks = () => wkList.map((w) => { const e = L.add(w, 6), ph = phaseOf(w), past = all.filter((r) => r.date >= w && r.date <= e);
      const done = w <= L.TODAY ? L.sum(past, (r) => r.tss) : null, rides = L.sum(past, (r) => r.ride_tss || 0), runs = L.sum(past, (r) => r.run_tss || 0);
      const ahead = planR.filter((r) => r.date >= w && r.date <= e && r.date > L.TODAY).map((r) => L.planLoad(r.sport, L.planMinutes(r), r.tss)).filter(Boolean);
      const c = past.length ? past[past.length - 1] : null, it = planR.find((r) => r.date >= w && r.date <= e && r.week_intent);
      return { wk: w, done, planned: L.sum(ahead, (q) => q.v) || null, est: ahead.some((q) => q.est), parts: done && !L.loadMeta().integrated ? [["Rides", `${Math.round(rides)} TSS`], ["Runs", `${Math.round(runs)} rTSS`]] : null, ctl: c ? c.ctl : null, color: ph ? ph.color : null, phase: ph ? ph.name + (ph.planned || ph.past ? "" : ", outline") : "", intent: it ? it.week_intent : null }; });
    const roadWeeks = useLoad ? loadWeeks() : running ? Run.roadWeeks(wkList, phaseOf) : wkList.map((w) => { const e = L.add(w, 6), ph = phaseOf(w);
      const done = w <= L.TODAY ? L.sum(pmcR.filter((r) => r.date >= w && r.date <= e && r.date <= L.TODAY), (r) => +r.tss || 0) : null;
      const pl = L.sum(planR.filter((r) => r.date >= w && r.date <= e && r.date > L.TODAY), (r) => +r.tss || 0);
      const c = pmcR.filter((r) => r.date >= w && r.date <= e && r.date <= L.TODAY).sort((x2, y2) => y2.date.localeCompare(x2.date))[0], it = planR.find((r) => r.date >= w && r.date <= e && r.week_intent);
      return { wk: w, done, planned: pl || null, ctl: c ? c.ctl : null, color: ph ? ph.color : null, phase: ph ? ph.name + (ph.planned || ph.past ? "" : ", outline") : "", intent: it ? it.week_intent : null }; });
    const ctlR = useLoad ? all.filter((r) => r.date >= from) : running ? [] : pmcR.filter((r) => r.date >= from && r.date <= L.TODAY).sort((x2, y2) => x2.date.localeCompare(y2.date));
    el.append(section("The Road to the Race", g.when, chartCard((box) => Extra.road(box, { from, today: L.TODAY, race, days: g.days, raceName: g.goal, phases, weeks: roadWeeks, ctl: ctlR, unit: useLoad || !running ? "TSS" : "h", doneWord: useLoad ? "Done" : null }),
      useLoad ? [["var(--pulse)", L.loadMeta().integrated ? "Load Done" : "Load Done, Rides and Runs"], ["var(--c-warm)", "Load Planned, Outlined"], ["var(--c-cypress)", "Fitness"], ["var(--fg-tertiary)", "Hatched: My Outline, Not Planned Yet"]] : running ? [["var(--pulse)", "Hours Run"], ["var(--c-warm)", "Hours Planned, Outlined"], ["var(--fg-tertiary)", "Hatched: My Outline, Not Planned Yet"]] : [["var(--pulse)", "TSS Ridden"], ["var(--c-warm)", "TSS Planned, Outlined"], ["var(--c-cypress)", "Fitness"], ["var(--fg-tertiary)", "Hatched: My Outline, Not Planned Yet"]])));
    if (running) { el.append(...Run.shape(C)); return; }

    // the shape: six things the race asks for, each against the rider's own best of 12 months
    const by = new Map(L.rows("goal_shape").map((r) => [r.axis, r])), ax = AXES.filter(([k]) => by.has(k) && +by.get(k).best > 0);
    if (ax.length) {
      // the values behind the scores: the cards say each as a share of the best and how it moved
      const table = tableIn({ rows: ax.map(([k, short, long, f]) => ({ ...by.get(k), short, long, f })), columns: [
        { key: "m", head: "Measure", kind: "name", value: (r) => r.long },
        { key: "now", head: "Now", kind: "number", value: (r) => r.now_v, text: (r) => r.f(r.now_v) },
        { key: "prev", head: "6 Wk Ago", kind: "number", value: (r) => r.prev_v, text: (r) => r.f(r.prev_v) },
        { key: "best", head: "12-Mo Best", kind: "number", value: (r) => r.best, text: (r) => r.f(r.best) },
      ] });
      const radarBox = h("div");
      // the Athlete Signature: each axis in the nearest of the app's colours, six weeks before as the dotted
      // outline, and the power axes opened into the durations they are made of (best of 90 days against ever)
      const share = (v, best) => (v == null ? 0 : Math.round(Math.min(100, (100 * v) / best)));
      const bests = new Map(L.rows("bests").map((b) => [b.duration_s, b])), dl = (d) => (d < 60 ? `${d} s` : d < 3600 ? `${d / 60} min` : "1 h");
      const subs = (ds) => ds.map((d) => bests.get(d)).filter((b) => b && b.recent_w != null && b.best_w).map((b) => ({ label: `${dl(b.duration_s)}, 90 Days`, pct: share(b.recent_w, b.best_w) }));
      later(() => lucyDraw.radar(radarBox, { axes: ax.map(([k, short, , f]) => { const r = by.get(k), sub = SIGNATURE[k].subs ? subs(SIGNATURE[k].subs) : null;
        return { label: short, color: SIGNATURE[k].color, value: share(r.now_v, r.best), goal: r.prev_v == null ? undefined : share(r.prev_v, r.best), tip: `${r.now_v == null ? "–" : f(r.now_v)} of ${f(r.best)}`, note: `Six weeks before · ${r.prev_v == null ? "–" : f(r.prev_v)}`, ...(sub && sub.length ? { subs: sub } : {}) }; }) }));
      // a Score Card per axis, in the radar's order: the share of the best, its change against six weeks before,
      // and ten bars: the eight months before this one, today, and the goal (the best of twelve months)
      const months = L.rows("goal_months").filter((m) => m.mon < L.TODAY.slice(0, 7) + "-01").slice(-8), weeksIn = (m) => new Date(Date.UTC(+m.mon.slice(0, 4), +m.mon.slice(5, 7), 0)).getUTCDate() / 7;
      const MONTHLY = { fitness: (m) => m.ctl_end, volume: (m) => (m.h == null ? null : m.h / weeksIn(m)), threshold: (m) => m.p20, vo2: (m) => m.p5m, sprint: (m) => m.p15 };
      const scores = h("div", { class: "lucy-score-cards" }, ax.map(([k, short]) => { const r = by.get(k), past = MONTHLY[k] ? months.map((m) => { const v = MONTHLY[k](m); return v == null ? 0 : Math.min(1, v / r.best); }) : null;
        return lucyPart.score({ label: short, value: share(r.now_v, r.best), unit: "%", color: SIGNATURE[k].color, moved: r.prev_v == null || r.now_v == null ? null : share(r.now_v, r.best) - share(r.prev_v, r.best), better: "up", bars: past && past.length === 8 ? [...past, share(r.now_v, r.best) / 100, 1] : undefined, now: 8 }); }));
      // what to work on: the spokes furthest from your best, and the ones falling, first
      const focus = ax.map(([k, short, long, f]) => { const r = by.get(k), now = share(r.now_v, r.best), prev = r.prev_v == null ? null : share(r.prev_v, r.best); return { k, short, long, f, r, now, moved: prev == null ? null : now - prev }; })
        .sort((a, b) => a.now + Math.min(0, a.moved || 0) - (b.now + Math.min(0, b.moved || 0)));
      const WORK = { fitness: "steady weekly load: the most consistent lever there is", volume: "hours: a little more each week, protected on the calendar", endurance: "the long ride: lengthen it step by step, fuelled", threshold: "sustained efforts around FTP: 2 × 20, over-unders", vo2: "hard 3 to 5 minute efforts, once a week", sprint: "short all-out efforts, fresh, with full recovery" };
      const workList = h("div", { class: "lucy-list" }, focus.slice(0, 3).map((q, i) => row({ title: `${i + 1}. ${q.short}`, sub: `${q.now} % of your best${q.moved != null && q.moved !== 0 ? ` · ${q.moved > 0 ? "up" : "down"} ${Math.abs(q.moved)} % in six weeks` : ""} · ${WORK[q.k] || ""}`, value: q.r.now_v == null ? "–" : q.f(q.r.now_v) })));
      el.append(section("Your Shape", "Against Your Best, 12 Months", h("div", { class: "signature" }, h("div", { class: "radar-free" }, radarBox), scores)), section("Against Your Best", "Last 6 Weeks", table), section("What to Work On", "Furthest From Your Best", workList));
    }

  }

  // =====================================================================================================
  // Week: one week, moved back and forth, done against planned, its sessions and its patterns
  function week(el, way) {
    const st = V.state.week, wk = L.monday(st.day), wp = L.weekPick(wk);
    // a typical week: the median of up to 24 complete weeks before this one that had training, from Lucy's weekly totals
    const wkTot = new Map(); for (const r of L.rows("weeks")) { const k = String(r.week).slice(0, 10); wkTot.set(k, (wkTot.get(k) || 0) + (+r.hours || 0)); }
    const before = [...wkTot].filter(([k, v]) => k < L.monday(L.TODAY) && v > 0).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 24).map(([, v]) => v), typical = before.length ? L.median(before) : null;
    const step = (n) => { const to = L.add(wk, 7 * n); if (to < L.WEEK_LO) return V.toast("Your activities here go back ten weeks."); if (to > L.WEEK_HI) return V.toast("Your plan holds nothing further ahead yet."); st.day = L.add(st.day, 7 * n); V.redraw(); };
    el.append(V.head({ title: "Training Week", way, controls: [V.stepper({ label: wp.label, what: "week", prev: () => step(-1), next: () => step(1) })] }));
    el.append(stats([[L.hm(wp.done), "h", typical != null ? `Done · Typical ${L.hm(typical)} h` : "Done"], [wp.planned ? L.hm(wp.planned) : "–", wp.planned ? "h" : null, "Planned"], [wp.plan_n ? wp.plan_done : "–", wp.plan_n ? `of ${wp.plan_n}` : null, "Sessions Done"], [wp.tss ?? "–", wp.tss != null ? "TSS" : null, "Ride Load"]]));

    // the row of days ends with the week's Sunday and reaches back before its Monday as far as the row is wide;
    // the days before the week are quiet
    const box = h("div");
    // the row follows its width: drawn again with the number of days lucyPart.dayCount gives
    const drawDays = (n) => {
      const strip = weekDays(L.add(wk, 7 - n), n).map((x) => (x.date < wk ? { ...x, muted: true } : x));
      lucyPart.days(box, { days: strip.map((x) => ({ ...x, date: x.dateN })), selected: strip.findIndex((x) => x.date === st.day), onPick: (i) => { st.day = strip[i].date; V.redraw(); } });
    };
    later(() => drawDays(lucyPart.dayCount(box, drawDays)));
    el.append(section("Days", wp.block, box));

    // the picked day: the session as Lucy's card, and beside it a list of one kind: its steps, else its
    // exercises, else what was done that day
    const d = st.day, plan = L.rows("plan").filter((r) => r.date === d), acts = L.rows("acts").filter((r) => r.date === d), big = acts.filter((r) => +r.hours >= 0.25), small = acts.filter((r) => +r.hours < 0.25);
    const doneEnd = acts.length ? `${L.hm(L.sum(acts, (r) => r.hours))} h Done` : null;
    const openable = new Set(L.rides().map((r) => r.id));
    const doneRows = [...big.map((r) => row({ title: L.title(r), sub: [L.sport(r.sport), r.plat, r.km != null ? `${L.num(r.km)} km` : null, r.tss != null ? `${r.tss} TSS` : null].filter(Boolean).join(" · "), value: `${L.hm(r.hours)} h`, onclick: openable.has(r.id) ? () => V.go("ride", { from: "week", state: { ride: r.id } }) : null })),
      ...(small.length ? [row({ title: `${small.length} Short ${small.length === 1 ? "Activity" : "Activities"}`, sub: "under 15 min each", value: `${L.hm(L.sum(small, (r) => r.hours))} h` })] : [])];
    // One layout for every day, so nothing under it moves when another day is picked: a pair of halves, the
    // session's card (or the rest card) and one list of at most five rows (its steps, else its exercises, else
    // what was done); with more, the fifth row opens them all, and a second session of the day is a row that
    // opens it. A day with nothing to list has a lucy-empty in the list's place.
    // Every session of the day, each as Lucy's card beside its own list (its steps, else its exercises), and
    // under them what was done that day: a day with two or three sessions shows them all.
    const sessionPart = (p) => {
      const u = L.upnextOn(d).find((q) => q.name === p.name), card = V.session(p, { status: V.verdictChip(p.verdict) });
      let side = null;
      if (u && Array.isArray(u.steps) && u.steps.length) { side = h("div"); lucyPart.steps(side, { parts: u.steps.map((q) => ({ steps: [stepOf(q, u.ftp)] })) }); }
      else if (u && Array.isArray(u.exercises) && u.exercises.length) side = h("div", { class: "lucy-list" }, u.exercises.map((x) => row({ title: x.name, value: x.sets ? `${x.sets} × ${x.reps ?? x.seconds + " s"}` : null })));
      return h("div", { class: "day-session" + (side ? "" : " is-alone") }, card, side);
    };
    const order = [...plan].sort((x, y) => (y.is_key ? 1 : 0) - (x.is_key ? 1 : 0));
    const plannedH = L.sum(plan, (q) => L.pdur(q.name) || 0);
    const dayEnd = [plan.length > 1 ? `${plan.length} Sessions` : null, plannedH ? `${L.hm(plannedH)} h Planned` : null].filter(Boolean);
    const rest = lucyPart.session({ title: d < L.TODAY ? "Rest" : "No Session", line: d < L.TODAY ? "Nothing was planned on this day." : "Nothing is planned on this day yet.", sport: "rest" });
    rest.classList.add("is-plain");
    el.append(section(L.wdl(d), dayEnd, plan.length ? h("div", { class: "stack" }, order.map(sessionPart)) : rest));
    if (doneRows.length || d <= L.TODAY) el.append(section("Done", doneEnd, h("div", { class: "lucy-list" }, doneRows.length ? doneRows : [row({ title: d === L.TODAY ? "Nothing Recorded Yet" : "Nothing Recorded", sub: "No activity has arrived for this day." })])));

    // the hours of the week, done against planned, beside when the rider trains: done in the ring and in each
    // row's figure, planned as the heading's fact and as what each row is measured against
    const allActs = L.rows("acts"), sp = wp.bySport;
    el.append(section(wp.label === "This Week" ? "Hours This Week" : "Hours in the Week", wp.planned ? `${L.hm(wp.planned)} h Planned` : null, ringCard({ segments: wp.bySport.map((r) => ({ value: r.hours, color: V.SPORT[r.sport], label: `${r.label}, done`, tip: `${L.hm(r.hours)} h` })), value: L.hm(wp.done), label: "h done", fill: wp.planned ? Math.min(1, wp.done / wp.planned) : 1 },
        sp.length ? sp.map((r) => splitRow(r.label, r.planned ? L.hm(r.hours) : `${L.hm(r.hours)} h`, r.planned ? `of ${L.hm(r.planned)} h` : null, r.planned ? L.pct(r.hours, r.planned) : r.hours > 0 ? 100 : 0, V.SPORT[r.sport])) : [splitRow("Nothing Yet", "0:00 h", null, 0, "var(--fg-tertiary)")])));

    // ten weeks of days
    const weeks = Array.from({ length: 10 }, (_, i) => L.add(L.monday(L.TODAY), -7 * (9 - i)));
    const hoursOn = (day) => L.sum(allActs.filter((r) => r.date === day), (r) => r.hours);
    el.append(section("Week Clock", wp.label, chartCard((b) => Extra.weekClock(b, { wk, acts: allActs, nights: L.rows("nights") }), [["var(--c-sky)", "Ride"], ["var(--c-lime)", "Run"], ["var(--c-sage)", "Other"], ["color-mix(in srgb, var(--c-lavander) 40%, var(--bg-card-2))", "Asleep"], ["var(--c-rush)", "Now"]])));
    el.append(section("Ten Weeks", null, Own.weekGrid({ weeks, hoursOn, picked: wk, today: L.TODAY, onPick: (w) => { st.day = w; V.redraw(); } })));
  }
  // the whole list, or a second session of the day, in a dialog over the page
  function dialogOf(title, body) {
    const dlg = h("dialog", { class: "lucy-dialog", "aria-label": title }, h("header", {}, h("h2", {}, title), h("button", { type: "button", class: "lucy-close", "aria-label": "Close" }, icon("X", "m"))), h("div", {}, body));
    dlg.addEventListener("close", () => dlg.remove());
    document.body.append(dlg); lucyPart.dialog(dlg);
  }
  const openList = (title, rows) => dialogOf(title, h("div", { class: "lucy-list" }, rows.map((r) => r.cloneNode(true))));
  function openSession(q) { const u = L.upnextOn(q.date).find((x) => x.name === q.name), steps = u && Array.isArray(u.steps) ? u.steps.map((x) => stepRow(x, u.ftp)) : []; dialogOf(L.short(q.name), h("div", { class: "dialog-stack" }, V.session(q, { status: V.verdictChip(q.verdict) }), steps.length ? h("div", { class: "lucy-list" }, steps) : null)); }

  // every ride of the last year by month: a calendar whose days carry their rides (distance, climbing) and under
  // it the month's rides by name; a press opens one
  function rideMonth(list, cur, onPick, { withList = false, state = {}, onMonth = null } = {}) {
    const months = [...new Set(list.map((q) => String(q.date).slice(0, 7)))], body = h("div", { class: "ride-cal" + (withList ? "" : " is-inline") });
    if (!state.mon || !months.includes(state.mon)) state.mon = months.includes(String(cur.date).slice(0, 7)) ? String(cur.date).slice(0, 7) : months[0];
    const facts = (q) => [`${L.hm(q.hours)} h`, q.km != null ? `${L.num(q.km)} km` : null, q.ascent_m != null ? `+${L.num(q.ascent_m)} m` : null, q.tss != null ? `${q.tss} TSS` : null].filter(Boolean).join(" · ");
    const draw = () => {
      const mon = state.mon, i = months.indexOf(mon), inMon = list.filter((q) => String(q.date).slice(0, 7) === mon), byDay = new Map();
      for (const q of inMon) { if (!byDay.has(q.date)) byDay.set(q.date, []); byDay.get(q.date).push(q); }
      const name = new Intl.DateTimeFormat(L.LANG, { month: "long", year: "numeric", timeZone: "UTC" }).format(L.day(mon + "-01"));
      const step = V.stepper({ label: name, what: "month", prev: () => (i < months.length - 1 ? ((state.mon = months[i + 1]), draw(), onMonth && onMonth(state.mon)) : V.toast("No earlier rides with a recording here.")), next: () => (i > 0 ? ((state.mon = months[i - 1]), draw(), onMonth && onMonth(state.mon)) : V.toast("This is your newest month.")) }).alone();
      const cells = [];
      for (let d = L.monday(mon + "-01"); !(d.slice(0, 7) > mon && L.day(d).getUTCDay() === 1); d = L.add(d, 1)) {
        const rs = byDay.get(d) || [], out = d.slice(0, 7) !== mon, ahead = d > L.TODAY, km = L.sum(rs, (q) => q.km), up = L.sum(rs, (q) => q.ascent_m), hrs = L.sum(rs, (q) => q.hours);
        const inner = [h("b", {}, String(L.day(d).getUTCDate())), rs.length ? h("em", {}, L.title(rs[0]) + (rs.length > 1 ? ` +${rs.length - 1}` : "")) : null, rs.length ? h("span", {}, km ? `${L.num(Math.round(km))} km` : `${L.hm(hrs)} h`) : null, rs.length && up ? h("small", {}, `+${L.num(up)} m`) : null];
        cells.push(rs.length && !out ? h("button", { type: "button", style: `--sport: ${V.SPORT[L.fam(rs[0].sport)] || "var(--c-sage)"}`, class: "ride-cal-day has-ride" + (rs.some((q) => q.id === cur.id) ? " is-picked" : ""), title: rs.map((q) => `${L.title(q)}: ${facts(q)}`).join("\n"), onclick: () => onPick(rs[0].id) }, inner) : h("span", { class: "ride-cal-day" + (out ? " is-out" : ahead ? " is-ahead" : "") }, out ? null : inner));
      }
      const headRow = ["M", "T", "W", "T", "F", "S", "S"].map((x) => h("span", { class: "lucy-chart-label ride-cal-dow" }, x));
      body.replaceChildren(...[step, h("div", { class: "ride-cal-grid" }, headRow, cells), withList ? h("div", { class: "lucy-list" }, inMon.map((q) => row({ date: q.date, title: L.title(q), sub: facts(q), onclick: () => onPick(q.id) }))) : null].filter(Boolean));
    };
    draw();
    return body;
  }
  function rideCalendar(list, cur, onPick) {
    dialogOf("Your Rides", rideMonth(list, cur, (id) => { document.querySelector("dialog.lucy-dialog[aria-label='Your Rides']")?.close(); onPick(id); }, { withList: true }));
  }

  // a step of a session for Lucy's Structure List (lucyPart.steps): its row, and the facts it opens
  function stepOf(s, ftp) {
    const part = s.repeat ? s.work : s, z = L.planZone(part.power_pct_low != null ? (part.power_pct_low + part.power_pct_high) / 2 : null);
    const pct = part.power_pct_low != null ? `${part.power_pct_low}–${part.power_pct_high} % FTP` : null, watts = ftp && part.power_pct_low != null ? `${Math.round((ftp * part.power_pct_low) / 100)}–${Math.round((ftp * part.power_pct_high) / 100)} W` : null;
    return {
      name: s.repeat ? `${s.repeat} × ${s.work.minutes} Min` : { warmup: "Warm-Up", cooldown: "Cool-Down" }[s.kind] || L.PLAN_ZONES[z] || "Steady",
      zone: { level: z, color: V.zoneColour(z), label: `Zone ${z} of 6` }, target: pct, value: s.repeat ? `${s.repeat * (s.work.minutes + s.rest.minutes)} min` : `${s.minutes} min`, note: part.notes || null,
      facts: [watts ? ["Power", watts] : null, ["Zone", L.PLAN_ZONES[z] || `Zone ${z}`], s.repeat ? ["Each", `${s.work.minutes} min`] : null, s.repeat ? ["Easy Between", `${s.rest.minutes} min`] : null].filter(Boolean),
    };
  }
  // a step as a plain row, for the dialog of a second session
  function stepRow(s, ftp) {
    const part = s.repeat ? s.work : s, z = L.planZone(part.power_pct_low != null ? (part.power_pct_low + part.power_pct_high) / 2 : null);
    const zone = h("span", { class: "lucy-zone", "--series": V.zoneColour(z), role: "img", "aria-label": `Zone ${z} of 6` }, [1, 2, 3, 4, 5, 6].map((i) => h("i", { class: i <= z ? "is-lit" : "" })));
    const watts = ftp && part.power_pct_low != null ? ` · ${Math.round((ftp * part.power_pct_low) / 100)}–${Math.round((ftp * part.power_pct_high) / 100)} W` : "";
    const name = s.repeat ? `${s.repeat} × ${s.work.minutes} Min` : { warmup: "Warm-Up", cooldown: "Cool-Down" }[s.kind] || L.PLAN_ZONES[z] || "Steady";
    const sub = s.repeat ? `${part.power_pct_low}–${part.power_pct_high} % FTP${watts}, ${s.rest.minutes} min easy between` : `${part.power_pct_low}–${part.power_pct_high} % FTP${watts}`;
    return h("div", { class: "lucy-row" }, h("span", { class: "lucy-row-body" }, h("span", {}, name), h("span", {}, zone, " ", sub, part.notes ? ` · ${part.notes}` : "")), h("span", { class: "lucy-row-value" }, s.repeat ? `${s.repeat * (s.work.minutes + s.rest.minutes)} min` : `${s.minutes} min`));
  }

  // =====================================================================================================
  // Form: fitness and fatigue, how hard, best power, Critical Power now and over time
  // fitness, fatigue and form over 120 days: one load over rides and runs once you run (live.js), on a cyclist's
  // Form and a runner's alike; each day says what it held, sport by sport
  function fitnessSection() {
    const pmc = L.rows("pmc").slice().reverse(), both = !!L.loadMeta().has_run && !L.loadMeta().integrated;
    return section("Fitness and Fatigue", both ? ["Rides and Runs", "120 Days"] : "120 Days", chartCard((box) => lucyDraw.lanes(box, {
      slots: pmc.map((_, i) => ({ t: i / (pmc.length - 1) })),
      lanes: [{ name: "Fitness (CTL)", unit: "CTL", values: pmc.map((r) => r.ctl), fmt: L.num }, { name: "Fatigue (ATL)", unit: "ATL", values: pmc.map((r) => r.atl), fmt: L.num }, { name: "Form (TSB)", unit: "TSB", values: pmc.map((r) => r.tsb), fmt: L.signed }],
      ticks: pmc.map((r, i) => ({ t: i / (pmc.length - 1), label: L.md(r.date) })).filter((_, i) => i % 21 === 0 || i === pmc.length - 1),
      tip: (i) => { const r = pmc[i]; return [[L.wdm(r.date), ""], ["Fitness", L.num(r.ctl)], ["Fatigue", L.num(r.atl)], ["Form", L.signed(r.tsb)], ["Load", r.tss ? `${L.num(r.tss)} TSS` : "–"], ...(both && r.tss ? [["Rides", r.ride_tss ? `${L.num(r.ride_tss)} TSS` : "–"], ["Runs", r.run_tss ? `${L.num(r.run_tss)} rTSS` : "–"]] : [])]; },
    }), [["var(--pulse)", "Fitness"], ["var(--c-warm)", "Fatigue"], ["var(--c-cypress)", "Form"]]));
  }
  C.fitness = fitnessSection;
  function form(el, way) {
    const f = L.formNow(), cp = L.cpHead();
    el.append(V.head({ title: Run.mode() === "run" ? "Running Form" : "Fitness and Power", way }));
    Run.inHead(el);
    if (Run.mode() === "run") { Run.form(el, C); const at = {}; for (const sc of el.querySelectorAll(".sec")) { const t = sc.querySelector("h2"); let top = sc; while (top.parentElement && top.parentElement !== el) top = top.parentElement; if (t) at[t.textContent] = top; }
      // in the order a runner reads their speed: the profile, the speed itself, the engine, then the load that built it
      for (const n of new Set(["Your Running Profile", "Pace Curve", "Every Distance", "Critical Speed Model", "Critical Speed", "Critical Speed over Time", "Aerobic Efficiency", "Fitness and Fatigue", "Running Weeks", "Twelve Months"].map((t) => at[t]).filter(Boolean))) el.append(n); return; }
    el.append(stats([[f ? f.ctl : "–", "CTL", "Fitness, 4 Weeks", f ? { moved: f.ctl_28d } : null], [f ? f.atl : "–", "ATL", "Fatigue"], [f ? L.signed(f.tsb) : "–", "TSB", "Form, 7 Days", f ? { moved: f.tsb_7d } : null], [cp ? Math.round(cp.cp) : "–", cp ? "W" : null, "Critical Power"]]));
    if (!f) { el.append(section("Fitness and Fatigue", null, empty("No Rides with Power Yet", "Your fitness, fatigue and form show once a ride with power arrives."))); return; }

    // the power profile: six domains of power, each from the durations it is made of, the last 90 days against
    // the best of 12 months, the 90 days before as the dotted outline
    const bmap = new Map(L.rows("bests").map((b) => [+b.duration_s, b])), dlab = (d) => (d < 60 ? `${d} s` : d < 3600 ? `${d / 60} min` : d === 3600 ? "1 h" : `${L.hm(d / 3600)} h`);
    const DOMAINS = [["Sprint", "var(--c-lime)", [5, 10, 15]], ["Anaerobic", "var(--c-warm)", [30, 60, 120]], ["VO2 Max", "var(--c-rush)", [180, 300, 480]], ["Threshold", "var(--c-sky)", [600, 1200, 1800]], ["Tempo", "var(--c-sage)", [2400, 3600]], ["Endurance", "var(--c-lavander)", [5400, 7200]]];
    const pshare = (v, b) => (v == null || !b ? null : Math.min(100, (100 * v) / b));
    const dom = DOMAINS.map(([name, color, ds]) => { const rs = ds.map((d) => bmap.get(d)).map((b) => b && { ...b, year_w: b.year_w ?? b.best_w }).filter((b) => b && b.year_w); const avg = (f) => { const v = rs.map(f).filter((x) => x != null); return v.length ? Math.round(L.mean(v)) : null; };
      return { name, color, rs, now: avg((b) => pshare(b.recent_w, b.year_w)), prev: avg((b) => pshare(b.prev_w, b.year_w)) }; }).filter((d) => d.rs.length);
    if (dom.length >= 3) {
      const radarBox = h("div");
      later(() => lucyDraw.radar(radarBox, { axes: dom.map((d) => ({ label: d.name, color: d.color, value: d.now ?? 0, goal: d.prev ?? undefined, tip: d.rs.map((b) => `${dlab(+b.duration_s)} ${b.recent_w ?? "–"} W`).join(" · "), note: `90 days before · ${d.prev == null ? "–" : d.prev + " %"}`, subs: d.rs.map((b) => ({ label: `${dlab(+b.duration_s)}, ${b.recent_w ?? "–"} of ${b.year_w} W`, pct: pshare(b.recent_w, b.year_w) ?? 0 })) })) }));
      const scores = h("div", { class: "lucy-score-cards" }, dom.map((d) => lucyPart.score({ label: d.name, value: d.now ?? "–", unit: "%", color: d.color, moved: d.now != null && d.prev != null ? d.now - d.prev : null, better: "up" })));
      el.append(section("Your Power Profile", "Last 90 Days against Your Best of 12 Months", h("div", { class: "signature" }, h("div", { class: "radar-free" }, radarBox), scores)));
      const prow = dom.flatMap((d) => d.rs.map((b) => ({ ...b, dom: d.name })));
      const openR = (id) => (id ? () => V.go("ride", { from: "form", state: { ride: id } }) : null), lastR = prow.find((r) => r.last_date);
      el.append(section("Every Duration", lastR ? `Last Ride ${L.md(lastR.last_date)}` : "Watts", tableIn({ rows: prow, columns: [
        { key: "d", head: "Duration", kind: "name", value: (r) => `${dlab(+r.duration_s)} · ${r.dom}` },
        { key: "n", head: "90 Days", unit: "W", kind: "number", value: (r) => r.recent_w },
        { key: "t", head: "Set", kind: "day", value: (r) => r.recent_date, open: (r) => openR(r.recent_id) },
        { key: "l", head: "Last Ride", unit: "W", kind: "number", value: (r) => r.last_w },
        { key: "y", head: "12-Mo Best", unit: "W", kind: "number", value: (r) => r.year_w },
        { key: "e", head: "Ever", unit: "W", kind: "number", value: (r) => r.best_w },
      ] })));
    }

    el.append(fitnessSection());

    // the power curve: every duration, the last 90 days against 12 months, ever and the last ride
    const curveRows = L.rows("bests"), c20 = curveRows.find((r) => +r.duration_s === 1200);
    el.append(section("Power Curve", c20 && c20.recent_w != null ? `20 Min: ${c20.recent_w} W` : null, curveRows.filter((r) => r.recent_w != null || r.best_w != null).length < 2 ? empty("No Best Power Yet", "Your bests show once rides with power arrive.") : chartCard((box) => Extra.powerCurve(box, curveRows, (id) => V.go("ride", { from: "form", state: { ride: id } })),
      [["var(--pulse)", "Last 90 Days"], ["var(--c-warm)", "Best of 12 Months"], ["var(--fg-tertiary)", "Best Ever, Dashed"], ["var(--c-cypress)", "Last Ride, Dotted"]])));

    // Critical Power now: the model against the bests, and how sure the fit is
    const fit = L.rows("cp_fit");
    if (cp && fit.length) {
      const list = h("div", { class: "lucy-list" },
        row({ title: "Critical Power", sub: cp.se_cp != null ? `± ${L.num(cp.se_cp)} W` : null, value: `${Math.round(cp.cp)} W` }),
        row({ title: "W′", sub: cp.se_wp != null ? `± ${L.num(cp.se_wp)} kJ` : null, value: `${L.num(cp.wp)} kJ` }),
        row({ title: "The Fit", sub: cp.good ? "W′ known within a tenth, 10 rides or more" : L.whyWeak(fit[0]).toLowerCase(), value: cp.good ? "Good" : "Weak" }),
        row({ title: "Against FTP", sub: `the FTP I use, ${cp.ftp} W`, value: `${L.signed(Math.round(cp.cp - cp.ftp))} W` }),
        cp.hour != null ? row({ title: "Your Hour", sub: `${cp.hour_w} W held for 60 min`, value: `${L.signed(Math.round(cp.hour))} W` }) : null,
        row({ title: "The Other Fit", sub: "power against 1/time", value: `${Math.round(cp.cp_inv)} W · ${L.num(cp.wp_inv)} kJ` }),
        row({ title: "Newest Effort", sub: cp.age > 42 ? `${cp.age} days ago, older than six weeks` : `${cp.age} days ago`, value: L.md(cp.newest) }),
        row({ title: "Bests From", sub: `${cp.rides} rides with power in 90 days`, value: `${cp.n} ${cp.n === 1 ? "Ride" : "Rides"}` }));
      el.append(pair(section("Critical Power Model", "Last 90 Days", chartCard((box) => Own.cpChart(box, fit), [["var(--pulse)", "Best, in the Fit"], ["var(--fg-tertiary)", "Best, Outside It"], ["var(--c-warm)", "Model"], ["var(--c-cypress)", "Above the Model"], ["var(--c-rush)", "Below"]], { fill: true })), section("How Sure the Fit Is", null, list), true));
    }

    // Critical Power over time: a 90-day fit at every month; the line joins good fits only
    const hist = L.rows("cp_hist");
    if (hist.length > 1) {
      const t0 = L.day(hist[0].date), span = L.day(hist[hist.length - 1].date) - t0, good = (r) => r.fit === "good", slot = (r) => (L.day(r.date) - t0) / span;
      const gh = hist.filter(good), last = hist[hist.length - 1], ago = L.add(last.date, -365), yr = gh.filter((r) => Math.abs(L.between(r.date, ago)) <= 42).sort((a, b) => Math.abs(L.between(a.date, ago)) - Math.abs(L.between(b.date, ago)))[0], peak = gh.length ? gh.reduce((a, b) => (+b.cp > +a.cp ? b : a)) : null;
      const histEnd = [`${gh.length} of ${hist.length} Fit Well`, yr ? `Year Before ${L.signed(+last.cp - +yr.cp)} W` : null, peak ? `Highest ${peak.cp} W, ${L.mon(peak.date)} ${peak.date.slice(0, 4)}` : null].filter(Boolean);
      el.append(section("Critical Power over Time", histEnd, chartCard((box) => Extra.cpHistory(box, hist), [["var(--pulse)", "Critical Power, Good Fit"], ["var(--fg-tertiary)", "Weak Fit, Hollow"], ["var(--c-warm)", "FTP I Used, Dashed"], ["var(--c-cypress)", "W′, ± How Sure"], ["var(--c-rush)", "W′ Not Pinned, over 10 %"]])));
    }

    // twelve months, month by month
    { const months = L.rows("goal_months"), curM = L.TODAY.slice(0, 7) + "-01", partial = L.day(L.TODAY).getUTCDate() < 20;
    const mr = months.map((r) => { const p = partial && r.mon === curM; return { ...r, p20: p ? null : r.p20, p5m: p ? null : r.p5m, p15: p ? null : r.p15, cur: r.mon === curM }; });
    const monthName = (s) => new Intl.DateTimeFormat(L.LANG, { month: "long", year: "numeric", timeZone: "UTC" }).format(L.day(s));
    el.append(section("Twelve Months", null, chartCard((box) => lucyDraw.lanes(box, {
      slots: mr.map((_, i) => ({ t: i / (mr.length - 1) })),
      lanes: [{ name: "Fitness, End of Month", unit: "CTL", values: mr.map((r) => r.ctl_end), fmt: L.num }, { name: "Best 20 Min", unit: "W", values: mr.map((r) => r.p20), fmt: L.num }, { name: "Best 5 Min", unit: "W", values: mr.map((r) => r.p5m), fmt: L.num }, { name: "Best 15 s", unit: "W", values: mr.map((r) => r.p15), fmt: L.num }, { name: "Hours", unit: "h", values: mr.map((r) => r.h), fmt: L.num }],
      ticks: mr.map((r, i) => ({ t: i / (mr.length - 1), label: r.cur ? L.md(L.TODAY) : L.mon(r.mon) })),
      tip: (i) => { const r = mr[i]; return [[monthName(r.mon), r.cur ? "So far" : ""], ["Fitness", L.num(r.ctl_end)], ["Best 20 min", r.p20 != null ? `${r.p20} W` : "–"], ["Best 5 min", r.p5m != null ? `${r.p5m} W` : "–"], ["Best 15 s", r.p15 != null ? `${r.p15} W` : "–"], ["Hours", r.h != null ? `${L.num(r.h)} h` : "–"]]; },
    }), [["var(--pulse)", "Fitness"], ["var(--c-warm)", "Best 20 Min"], ["var(--c-cypress)", "Best 5 Min"], ["var(--c-lime)", "Best 15 s"], ["var(--c-lavander)", "Hours"]]))); }

    // in the order a rider reads their power: the profile, the power itself, then the load that built it
    const at = {}; for (const sc of el.querySelectorAll(".sec")) { const t = sc.querySelector("h2"); let top = sc; while (top.parentElement && top.parentElement !== el) top = top.parentElement; if (t) at[t.textContent] = top; }
    const order = ["Your Power Profile", "Power Curve", "Every Duration", "Critical Power Model", "Critical Power over Time", "Fitness and Fatigue", "Twelve Months"].map((t) => at[t]).filter(Boolean);
    for (const n of new Set(order)) el.append(n);
  }

  // =====================================================================================================
  // Sleep: the recent nights, one night opened, the window, night by night, HRV against load and bedtime, trends
  function sleep(el, way) {
    const st = V.state.sleep, nights = L.nightsAsc();
    el.append(V.head({ title: "Your Nights", way }));
    if (!nights.length) { el.append(section("Recent Nights", null, empty("No Nights on File Yet", "Wear the watch to bed and they show up here."))); return; }
    if (!st.night || !nights.some((n) => n.date === st.night)) st.night = nights[nights.length - 1].date;
    const sh = L.sleepHead(), pick = (d) => { st.night = d; V.redraw(); };
    el.append(stats([[sh.bed, null, `Bed, ± ${sh.bed_sd} Min`], [sh.wake, null, `Up, ± ${sh.wake_sd} Min`], [L.hm(sh.asleep), "h", "Asleep, 14 Nts"], [sh.n, null, "Nights on File"]]));

    const strip = nights.slice(-21).map((n) => ({ date: n.date, dow: L.wd(n.date), dateN: L.day(n.date).getUTCDate(), segments: L.STAGES.map(([k]) => ({ value: n[`${k}_s`] != null ? n[`${k}_s`] / 3600 : 0, color: V.STAGE[k] })), value: n.asleep_h != null ? `${L.hm(n.asleep_h)} h` : "–", label: n.hrv != null ? `HRV ${n.hrv}` : "No HRV", today: n.date === L.TODAY }));
    el.append(section("Recent Nights", null, recentStrip(strip, st.night, pick)));

    const i = nights.findIndex((n) => n.date === st.night), n = nights[i];
    const stepper = V.stepper({ label: L.wdm(n.date), what: "night", size: "is-xs", prev: () => (i > 0 ? pick(nights[i - 1].date) : V.toast("This is the first night on file here.")), next: () => (i < nights.length - 1 ? pick(nights[i + 1].date) : V.toast("This is your newest night.")) });
    // the heading's end holds the stepper alone: with the night's bed and wake time beside it, a longer date
    // pushed the end under the heading on a phone, and everything under it moved with the pick
    el.append(section("One Night", h("span", { class: "choice-slot" }, stepper.alone()), nightTable(n, { keys: NIGHT_KEYS })));

    // the sleep window over the nights, beside the stages of the last 7
    el.append(apart(section("Sleep Window", `${nights.length} Nights`, chartCard((box) => Own.sleepWindow(box, { nights, picked: st.night, onPick: pick }), [["var(--pulse)", "About Your Usual or More"], ["var(--c-warm)", "45 Min or More Short"]])),
      section("Stages", `${L.clock(L.stampMin(n.bed))}–${L.clock(L.stampMin(n.wake))}`, nightStages(n, { against: true })), true));

    const tabs = h("div", { class: "lucy-tabs", role: "tablist", "aria-label": "Measure" }, [["hrv", "HRV"], ["rhr", "Resting HR"], ["asleep", "Asleep"]].map(([k, name]) => h("button", { class: "lucy-tab", role: "tab", "aria-selected": String(st.metric === k), onclick: () => { st.metric = k; V.redraw(); } }, h("span", { "data-label": name }, name))));
    el.append(section("Night by Night", h("span", { class: "choice-slot" }, tabs), Own.nightGrid({ nights, metric: st.metric, picked: st.night, onPick: pick })));

    // HRV after the day's load, and against bedtime: how they went together on the rider's own nights
    const tss = new Map(L.rows("pmc").map((r) => [r.date, +r.tss || 0])), usual = nights[nights.length - 1].hrv_mean, below = (r) => r.hrv_mean != null && r.hrv_sd != null && r.n28 >= 10 && r.hrv < r.hrv_mean - r.hrv_sd;
    const load = nights.filter((r) => r.hrv != null && tss.get(L.add(r.date, -1)) > 0).map((r) => ({ x: tss.get(L.add(r.date, -1)), y: r.hrv, label: "HRV", color: below(r) ? "var(--c-warm)" : "var(--pulse)" }));
    const eve = (v) => { const m = L.stampMin(v); return m >= 720 ? m - 1080 : m + 360; };
    const bed = nights.filter((r) => r.hrv != null && r.bed).map((r) => ({ x: eve(r.bed), y: r.hrv, date: r.date, color: below(r) ? "var(--c-warm)" : "var(--pulse)" }));
    // what moves your HRV: one chart, the night's HRV against what came before it, picked with the tabs
    const slept = nights.filter((r) => r.hrv != null && r.asleep_h != null).map((r) => ({ x: +r.asleep_h, y: r.hrv, color: below(r) ? "var(--c-warm)" : "var(--pulse)" }));
    st.hrvBy = st.hrvBy || "load";
    const BY = { load: ["Load", load], bed: ["Bedtime", bed], slept: ["Asleep", slept] };
    const byTabs = h("div", { class: "lucy-tabs", role: "tablist", "aria-label": "Against" }, Object.entries(BY).map(([k, [name]]) => h("button", { class: "lucy-tab", role: "tab", "aria-selected": String(st.hrvBy === k), onclick: () => { st.hrvBy = k; V.redraw(); } }, h("span", { "data-label": name }, name))));
    const pts = BY[st.hrvBy][1], px = pts.map((p) => p.x);
    const hrvChart = (box) => !pts.length ? box.append(h("div", { class: "lucy-caption" }, "Not enough nights for this yet."))
      : st.hrvBy === "bed" ? Own.scatter(box, { points: bed, x: (v) => L.clock(v + 1080), y: (v) => `${v} ms`, xName: "Bed", yName: "HRV", baseline: usual, xLabels: evenLabels(Math.min(...px), Math.max(...px), 4, (v) => L.clock(v + 1080)) })
      : st.hrvBy === "slept" ? lucyDraw.scatter(box, { points: slept, xName: "Asleep", xUnit: " h", unit: " ms", baseline: usual, xLabels: evenLabels(Math.min(...px), Math.max(...px), 4, (v) => `${L.hm(v)} h`) })
      : lucyDraw.scatter(box, { points: load, xName: "Load the day before", xUnit: " TSS", unit: " ms", baseline: usual, xLabels: evenLabels(Math.min(...px), Math.max(...px), 4, (v) => `${Math.round(v)} TSS`) });
    el.append(section("What Moves Your HRV", h("span", { class: "choice-slot" }, byTabs), chartCard(hrvChart, [["var(--pulse)", "Within or Above Your Usual"], ["var(--c-warm)", "Below It"], ["var(--fg-tertiary)", "Your Usual, Dashed"]])));

    // trends: HRV and resting heart rate against their band, hours asleep, oxygen
    const t0 = L.day(nights[0].date), span = L.day(nights[nights.length - 1].date) - t0, slot = (r) => (L.day(r.date) - t0) / span, ok = (r) => +r.n28 >= 10;
    el.append(section("Trends", `${L.md(nights[0].date)} – ${L.md(nights[nights.length - 1].date)}`, chartCard((box) => lucyDraw.lanes(box, {
      slots: nights.map((r) => ({ t: slot(r) })), gap: (1.5 * 864e5) / span,
      lanes: [
        { name: "HRV", unit: "ms", values: nights.map((r) => r.hrv), lo: nights.map((r) => (ok(r) && r.hrv_mean != null ? r.hrv_mean - r.hrv_sd : null)), hi: nights.map((r) => (ok(r) && r.hrv_mean != null ? r.hrv_mean + r.hrv_sd : null)), bad: "below", fmt: L.num },
        { name: "Resting Heart Rate", unit: "bpm", values: nights.map((r) => r.rhr), lo: nights.map((r) => (ok(r) && r.rhr_mean != null ? r.rhr_mean - r.rhr_sd : null)), hi: nights.map((r) => (ok(r) && r.rhr_mean != null ? r.rhr_mean + r.rhr_sd : null)), bad: "above", fmt: L.num },
        { name: "Asleep", unit: "h", values: nights.map((r) => r.asleep_h), fmt: L.hm, color: "var(--c-cypress)" },
        { name: "Oxygen, SpO2", unit: "%", values: nights.map((r) => r.spo2), fmt: L.num, color: "var(--c-lavander)" },
      ],
      ticks: nights.map((r, k) => ({ t: slot(r), label: L.md(r.date), k })).filter((q) => q.k % 14 === 0 || q.k === nights.length - 1),
      tip: (k) => { const r = nights[k]; return [[`Night to ${L.wdm(r.date)}`, ""], ["HRV", r.hrv != null ? `${r.hrv} ms` : "–"], ["Resting HR", r.rhr != null ? `${r.rhr} bpm` : "–"], ["Asleep", r.asleep_h != null ? `${L.hm(r.asleep_h)} h` : "–"], ["SpO2", r.spo2 != null ? `${L.num(r.spo2)} %` : "–"], ["Breathing", r.breaths != null ? `${L.num(r.breaths)} /min` : "–"]]; },
    }), [["var(--pulse)", "Within Your Usual"], ["var(--c-warm)", "Outside It"], ["var(--c-cypress)", "Asleep"], ["var(--c-lavander)", "Oxygen"]])));
    // the stages of the picked night stand first, over the recent nights
    const byT = (t) => [...el.children].find((c) => c.matches(".sec") && (c.querySelector("h2") || {}).textContent === t);
    const stg = byT("Stages"), rec = byT("Recent Nights"); if (stg && rec) rec.before(stg);
  }

  // =====================================================================================================
  // Ride: one ride with power, read as an analysis
  function ride(el, way) {
    const list = L.rides();
    if (!list.length) { el.append(V.head({ title: "Your Rides", way }), section("The Ride", null, empty("No Rides with a Recording Yet", "Once a ride syncs, its analysis shows here."))); return; }
    if (!V.state.ride || !list.some((r) => r.id === V.state.ride)) V.state.ride = list[0].id;
    const id = V.state.ride, i = list.findIndex((r) => r.id === id), r = L.rideT(id) || { ...list[i], ftp: null }, ftp = r.ftp, fam = L.fam(r.sport), isRun = fam === "run", isRide = fam === "ride",
      indoor = /virtual|indoor|trainer/i.test(`${r.sport} ${r.title}`) || (isRide && r.km == null), pace = (hrs, km) => { const m = (hrs * 60) / km, mm = Math.floor(m), ss = Math.round((m - mm) * 60); return `${mm}:${String(ss === 60 ? 0 : ss).padStart(2, "0")}`; }, prof = L.rideRows("ride_profile", id), hasPower = prof.some((q) => q.power_w != null);
    // a step to another activity: opened in the Calendar, it stays opened there
    const pick = (k) => { V.state.ride = list[k].id; if (V.state.act) V.state.act = list[k].id; V.redraw(); };
    const st = V.stepper({ label: L.wdm(r.date), what: "ride", prev: () => (i < list.length - 1 ? pick(i + 1) : V.toast("No earlier ride with a recording here.")), next: () => (i > 0 ? pick(i - 1) : V.toast("This is your newest ride.")) });
    // one way to pick a ride: the calendar under the head (the ride's own day is outlined in it)
    el.append(V.head({ title: r.title, way, buttons: [{ icon: "ArrowSquareOut", label: "Open in Zeven", href: L.link(id) }] }));
    V.state.rideCal = V.state.rideCal || {};
    // the four numbers on top are the month the calendar shows: they follow it as it steps
    const monStats = (mon) => { const ms = list.filter((q) => String(q.date).slice(0, 7) === mon), mn = new Intl.DateTimeFormat(L.LANG, { month: "long", timeZone: "UTC" }).format(L.day(mon + "-01")), km = L.sum(ms, (q) => +q.km || 0), up = L.sum(ms, (q) => +q.ascent_m || 0), tss = L.sum(ms, (q) => +q.tss || 0);
      return stats([[ms.length, null, `Activities in ${mn}`], [L.hm(L.sum(ms, (q) => +q.hours || 0)), "h", "Time"], [km ? L.num(Math.round(km)) : "–", km ? "km" : null, up ? `Distance · ${L.num(Math.round(up))} m up` : "Distance"], [tss ? L.num(Math.round(tss)) : "–", tss ? "TSS" : null, "Ride Load"]]); };
    let monEl = monStats(V.state.rideCal.mon || String(r.date).slice(0, 7));
    const calSec = section("Your Activities", [L.wdm(r.date), `${list.length} in 12 Months`], h("div", { class: "lucy-card ride-cal-card" }, rideMonth(list, r, (rid) => { V.state.ride = rid; if (V.state.act) V.state.act = rid; V.redraw(); }, { state: V.state.rideCal, onMonth: V.state.act ? null : (mon) => { const n = monStats(mon); monEl.replaceWith(n); monEl = n; } })));
    el.append(monEl);

    // the ride as the activity card draws it (ride-card.js), without its map: its chips, then a lane per channel
    const facts = [[null, L.md(r.date)], r.km != null ? ["path", `${(+r.km).toFixed(1)} km`] : null, r.ascent_m != null ? ["mountains", `${Math.round(r.ascent_m)} m`] : null, r.time ? ["timer", `${r.time} h`] : null].filter(Boolean);
    // with the analysis (act.js) the profile is its chart; without it, the activity card draws it
    if (!window.Act) el.append(section(isRide ? "Ride Profile" : isRun ? "Run Profile" : "Profile", indoor && isRide ? "Indoors" : null, h("div", { class: "lucy-card rp-card" }, (() => { const b = h("div"); later(() => RideCard.mount(b, RideCard.series(L.rideRows("ride_card", id)[0], { ride: isRide }), { facts })); return b; })())));

    // The same sections and charts for every ride, so nothing moves when the stepper picks another one: a chart
    // that has nothing of this ride to draw is drawn with what it has (the bests, the axis, the names) and no line.
    const noPower = "No power on this ride", tooLittle = "Too little power and heart rate together";
    const curve = L.rideRows("ride_curve", id).filter((q) => q.duration_s >= 5 && q.best_90d_w != null && q.best_ever_w != null), dl = (d) => (d < 60 ? `${d} s` : d < 3600 ? `${d / 60} min` : `${d / 3600} h`), c20 = curve.find((q) => q.duration_s === 1200);
    const dec = L.rideDec(id), ok = prof.filter((q) => +q.power_w > 0 && +q.hr_bpm > 0), ef = ok.map((q, k) => { const w = ok.slice(Math.max(0, k - 4), k + 5); return Math.round((L.sum(w, (x) => x.power_w) / L.sum(w, (x) => x.hr_bpm)) * 100) / 100; });
    const curveLegend = [["var(--pulse)", "This Ride"], ["var(--c-warm)", "Best, 90 Days"], ["var(--fg-tertiary)", "Best Ever, Dashed"]], decLegend = [["var(--pulse)", "Watts per Beat"]];
    el.append(pair(
      section("Power Curve", c20 ? `20 Min: ${c20.power_w} W` : null, chartCard((box) => { const all = L.rideRows("ride_curve", id).filter((q) => q.best_ever_w != null);
        const rows = all.length ? all.map((q) => ({ duration_s: q.duration_s, last_w: q.power_w, recent_w: q.best_90d_w, best_w: q.best_ever_w })) : L.rows("bests").map((q) => ({ duration_s: q.duration_s, recent_w: q.recent_w, best_w: q.best_w }));
        Extra.powerCurve(box, rows, null, { fill: all.length ? "last_w" : "recent_w", scale: ["last_w", "recent_w"], series: [["best_w", "var(--fg-tertiary)", "Best Ever", null, "stroke-dasharray: var(--chart-ghost-dash)"], ["recent_w", "var(--c-warm)", "Best, 90 Days", null, ""], ["last_w", "var(--pulse)", "This Ride", null, ""]] }); }, curveLegend)),
      section("Decoupling", dec ? `${dec.drift >= 0 ? "−" : "+"}${Math.abs(dec.drift).toFixed(1)} % Watts per Beat` : null, chartCard((box) => Extra.decoupling(box, ok, dec), [["var(--pulse)", "Watts per Beat"], ["var(--c-sky)", "First Half Average, Dashed"], ["var(--c-rush)", "Second Half Average, Dashed"]]))));

    // where the watts went, and time in zones (the ring keeps its seven rows: a zone without time is a dash)
    const buckets = L.rideRows("ride_buckets", id), top = buckets.length ? Math.max(...buckets.filter((q) => q.seconds >= 5).map((q) => q.band_low_w)) : -1, bands = [];
    for (let b = 0; b <= top; b += 50) bands.push({ b, s: (buckets.find((q) => q.band_low_w === b) || {}).seconds || 0 });
    const cls = (b) => ((b + 25) / ftp < 0.75 ? "easy" : (b + 25) / ftp < 1.05 ? "mod" : "hard"), idx = (k) => bands.findIndex((q) => cls(q.b) === k), lastIdx = (k) => bands.map((q) => cls(q.b)).lastIndexOf(k);
    const regions = [["easy", "Easy"], ["mod", "Moderate"], ["hard", "Hard"]].filter(([k]) => idx(k) >= 0).map(([k, label], j) => ({ from: idx(k), to: lastIdx(k), label, color: V.BAND[k], plain: j === 0 }));
    const zones = L.rideZones(id), zoneTone = (z) => (z <= 1 ? "var(--c-sky)" : z === 2 ? "var(--c-cypress)" : z <= 4 ? "var(--c-warm)" : "var(--c-rush)"), groups = [[1], [2], [3, 4], [5, 6, 7]];
    const wattLegend = [["var(--c-cypress)", "Easy, under 75 % FTP"], ["var(--c-warm)", "Moderate"], ["var(--c-rush)", "Hard, over 105 % FTP"]];
    const zoneRows = L.ZONE_NAMES.map((name, i) => zones.find((zz) => zz.zone === i + 1) || { zone: i + 1, label: `Z${i + 1} ${name}`, hours: null, share: 0 });
    el.append(apart(
      section("Where the Watts Went", "Minutes in Each 50 W", bands.length ? chartCard((box) => lucyDraw.bars(box, { labels: bands.map((q, k) => (k % 2 === 0 ? String(q.b) : "")), unit: "min", stacked: true, regions,
        series: [["easy", "Easy"], ["mod", "Moderate"], ["hard", "Hard"]].map(([k, name]) => ({ name, color: V.BAND[k], data: bands.map((q) => (cls(q.b) === k ? Math.round(q.s / 6) / 10 : 0)) })) }), wattLegend)
        : chartCard((box) => lucyDraw.bars(box, { labels: [""], unit: "min", stacked: true, regions: [{ from: 0, to: 0, label: "No power on this ride", color: "var(--fg-tertiary)", plain: true }], series: [{ name: "Easy", color: V.BAND.easy, data: [null] }] }), wattLegend)),
      section("Time in Zones", null, ringCard({ segments: groups.map((g) => { const hrs = L.sum(zones.filter((zz) => g.includes(zz.zone)), (zz) => zz.hours); return { value: hrs, color: zoneTone(g[0]), label: g.length > 1 ? `Z${g[0]}–${g[g.length - 1]}` : `Z${g[0]}`, tip: `${L.hm(hrs)} h` }; }), value: zones.length ? L.hm(L.sum(zones, (zz) => zz.hours)) : "–", label: "h in zones" },
        zoneRows.map((zz) => splitRow(zz.label, zz.hours == null ? "–" : `${L.hm(zz.hours)} h`, zz.hours == null ? null : `· ${zz.share} %`, zz.share, zoneTone(zz.zone)))))));

    // heart rate by power: one value per 25 W band of the ride's stretches, the middle half as its range;
    // and this ride against the recent ones
    const BW = 25, byBand = new Map();
    for (const q of ok) { const b = Math.floor(q.power_w / BW) * BW; if (!byBand.has(b)) byBand.set(b, []); byBand.get(b).push(+q.hr_bpm); }
    const quant = (sv, p) => { const i = (sv.length - 1) * p, lo = Math.floor(i); return sv[lo] + (sv[Math.ceil(i)] - sv[lo]) * (i - lo); };
    const hrb = [...byBand].filter(([, v]) => v.length >= 3).sort((a, b) => a[0] - b[0]).map(([b, v]) => { const sv = [...v].sort((x, y) => x - y); return { b, n: v.length, mid: Math.round(quant(sv, 0.5)), lo: quant(sv, 0.25), hi: quant(sv, 0.75) }; });
    const b0 = hrb.length ? hrb[0].b : 0, bspan = hrb.length > 1 ? hrb[hrb.length - 1].b - b0 : 1;
    const peers6 = L.rows("ride_peers"), me = peers6.find((q) => q.id === id), others = peers6.filter((q) => q.id !== id);
    const ppts = [...others.map((q) => ({ x: q.if_, y: q.ef, label: "Watts per beat", color: "var(--fg-tertiary)" })), ...(me ? [{ x: me.if_, y: me.ef, label: "This ride, watts per beat", color: "var(--pulse)" }] : [])];
    const qx = ppts.map((p) => p.x), hrLegend = [["var(--pulse)", "Middle Value"], ["var(--fg-tertiary)", "Middle Half of the Stretches"]];
    el.append(pair(
      section("Heart Rate against Power", "A Dot per Stretch", chartCard((box) => Extra.hrPower(box, ok), Extra.ALONG)),
      section("Against Your Recent Rides", "6 Months", chartCard((box) => Extra.peers(box, peers6, id), [["var(--pulse)", "This Ride, Circled"], ["var(--fg-tertiary)", "Your Other Rides"]]))));

    // the ride's numbers beside the median and the best of the rides with power of the last six months
    const peers = L.rows("ride_peers"), col = (k) => peers.map((q) => +q[k]).filter((v) => !Number.isNaN(v)), med = (k) => L.median(col(k)), best = (k) => (col(k).length ? Math.max(...col(k)) : null);
    const nums = [
      { m: "Normalized Power", v: r.np_w, t: r.np_w != null ? `${r.np_w} W` : null, p: med("np_w"), b: best("np_w"), pt: (v) => `${Math.round(v)} W`, up: "good" },
      { m: "Intensity (IF)", v: r.if_, t: r.if_ != null ? (+r.if_).toFixed(2) : null, p: med("if_"), b: best("if_"), pt: (v) => v.toFixed(2) },
      { m: "TSS", v: r.tss, t: r.tss != null ? String(r.tss) : null, p: med("tss"), b: best("tss"), pt: (v) => String(Math.round(v)) },
      { m: "Watts per Beat", v: r.np_w && r.avg_hr ? r.np_w / r.avg_hr : null, t: r.np_w && r.avg_hr ? (r.np_w / r.avg_hr).toFixed(2) : null, p: med("ef"), b: best("ef"), pt: (v) => v.toFixed(2), up: "good", down: "watch" },
      { m: "Heart Rate", v: r.avg_hr, t: r.avg_hr != null ? `${r.avg_hr} bpm` : null, p: med("hr"), b: null, pt: (v) => `${Math.round(v)} bpm` },
      { m: "Time", v: r.hours, t: `${r.time} h`, p: med("hours"), b: best("hours"), pt: (v) => `${L.hm(v)} h` },
      { m: "Work", v: r.work_kj, t: r.work_kj != null ? `${L.num(r.work_kj)} kJ` : null, p: null, b: null },
      { m: "Top Speed", v: r.max_kmh, t: r.max_kmh != null ? `${L.num(r.max_kmh)} km/h` : null, p: null, b: null },
      { m: "Efforts over 120 % FTP", v: r.matches, t: r.matches != null ? String(r.matches) : null, p: null, b: null },
    ];
    const diff = (q) => (q.v == null || q.p == null ? null : +q.v - q.p);
    el.append(section("This Ride and Your Usual", `${peers.length} Rides, 6 Months`, tableIn({ steady: "table-2", rows: nums, columns: [
      { key: "m", head: "Measure", kind: "name", value: (q) => q.m },
      { key: "v", head: "This Ride", kind: "number", value: (q) => q.v, text: (q) => q.t, none: () => ({ icon: Rg.CloudSlash, tip: [["Not measured", "No power on this ride"]] }) },
      { key: "p", head: "Your Usual", kind: "number", value: (q) => q.p, text: (q) => q.pt(q.p), tip: () => [["Your usual", "the median of your rides with power"]] },
      { key: "a", head: "Against It", kind: "chip", value: (q) => { const d = diff(q); return d == null ? null : `${d > 0 ? "+" : d < 0 ? "−" : ""}${q.pt(Math.abs(d))}`; }, tone: (q) => { const d = diff(q); return d > 0 ? q.up || null : d < 0 ? q.down || null : null; } },
      { key: "b", head: "Your Best", kind: "number", value: (q) => q.b, text: (q) => q.pt(q.b) },
    ] })));

    // The ride as a story, in four steps: what it was for and what happened, whether you held up, how the
    // effort was spread, and the ride against you. The sections above are laid out again in that order.
    const by = {}; for (const sc of el.querySelectorAll(".sec")) { const t = sc.querySelector("h2"); if (t) by[t.textContent] = sc; }
    for (const p of [...el.children]) if (p.classList.contains("lucy-pair") || p.classList.contains("sec")) p.remove();
    const day = String(r.date).slice(0, 10), planned = L.rows("plan").filter((p) => p.date === day && L.fam(p.sport) === fam), pl = planned.find((p) => p.is_key) || planned[0];
    let purpose;
    if (pl) {
      const ph = L.pdur(pl.name), dh = r.hours, cmp = (a, b, f, unit) => (a == null || b == null ? null : `${L.signed(Math.round((b - a) * (unit === "h" ? 60 : 1)))}${unit === "h" ? " min" : " " + unit}`);
      const facts = h("div", { class: "lucy-list" },
        row({ title: "Time", sub: ph ? `planned ${L.hm(ph)} h` : "no time in the plan", value: `${L.hm(dh)} h`, end: ph ? V.chip(cmp(ph, dh, null, "h"), "is-s") : null }),
        row({ title: "Load", sub: pl.tss != null ? `planned about ${pl.tss} TSS` : "no load in the plan", value: r.tss != null ? `${r.tss} TSS` : "–", end: pl.tss != null && r.tss != null ? V.chip(cmp(+pl.tss, +r.tss, null, "TSS"), "is-s") : null }),
        hasPower ? row({ title: "Intensity", sub: "NP against FTP", value: r.if_ != null ? (+r.if_).toFixed(2) : "–" }) : row({ title: "Heart Rate", sub: "average", value: r.avg_hr != null ? `${r.avg_hr} bpm` : "–" }),
        row({ title: "The Plan Says", sub: L.verdict(pl.verdict)[1], value: pl.is_key ? "Key" : null }));
      purpose = pair(sessionSection("What It Was For", L.wdm(day), pl), section("Planned and Done", null, facts));
    } else purpose = section("What It Was For", null, h("div", { class: "lucy-list" }, row({ title: "Not on the Plan", sub: isRide ? "Ridden on its own: read it against your recent rides below." : "Done on its own, outside the plan." })));
    // the month of activities picks one where the page opens activities itself; opened from the Calendar, the
    // Calendar is its picker
    if (!V.state.act) { const sc = el.querySelector(":scope > .lucy-stat-cards"); if (sc) sc.after(calSec); else el.append(calSec); }
    // the power story only where there was power: a run, a walk or a ride without a meter keeps what it has
    const profile = el.ownerDocument && [...Object.values(by)].find((x) => /Profile$/.test(x.querySelector("h2").textContent));
    el.append(...(hasPower ? [purpose, profile, pair(by["Power Curve"], by["Time in Zones"]), pair(by["Decoupling"], by["Heart Rate against Power"]), by["Against Your Recent Rides"], by["This Ride and Your Usual"]] : [purpose, profile, ...(isRun ? Run.rideSections(C, id, r) : [])]).filter(Boolean));
    // the analysis (act.js): planned and done, every channel, the laps, the zones, the force profile; the session the
    // Calendar paired with this activity, when it was opened from there
    if (window.Act) Act.decorate(el, { id }, V.state.actPlan && V.state.actPlan.act === id ? V.state.actPlan : null);
  }

  // =====================================================================================================
  // Fuel: the average logged day, energy per day, when the rider eats, carbs against the work ridden, long rides
  const EMOJI = { colazione: "🥣", pranzo: "🥗", spuntino: "🍎", cena: "🍝", during_workout: "🍌" };
  function fuel(el, way) {
    el.append(V.head({ title: "Meals and Fuel", way }));
    Run.inHead(el);
    const running = Run.mode() === "run", one = running ? "Run" : "Ride";
    const food = L.rows("food");
    if (!food.length) { el.append(section("Last Days", null, empty("No Meals Logged in Six Weeks", "Tell me in the chat what you ate, or send a photo of the plate."))); return; }
    const fa = L.foodAvg(), fuelRows = L.rows("fuel").filter((q) => (running ? L.fam(q.sport) === "run" : q.powered === true || q.powered === "true" || (q.powered == null && L.fam(q.sport) === "ride"))), logged = fuelRows.filter((q) => L.gph(q) != null), avgG = logged.length ? Math.round(L.mean(logged.map(L.gph))) : null, w = [...food].reverse().find((q) => q.weight_kg != null);
    el.append(stats([[avgG ?? "–", avgG != null ? "g/h" : null, `${one} Carbs`], [fa.kcal != null ? L.num(fa.kcal) : "–", fa.kcal != null ? "kcal" : null, "Est. Energy"], [fa.days_complete, `of ${fa.days_logged}`, "Complete Days"], [w ? L.num(w.weight_kg) : "–", w ? "kg" : null, "Weight"]]));

    // the last days, a week at a time: pick a day and its meals open under the row
    const by = new Map(food.map((q) => [q.day, q])), st = V.state.fuel = V.state.fuel || {};
    if (!st.day || st.day > L.TODAY) st.day = [...food].reverse()[0].day;
    const wk = L.monday(st.day), days = [];
    for (let d = wk; d <= L.add(wk, 6); d = L.add(d, 1)) {
      const q = by.get(d);
      days.push({ date: d, dow: L.wd(d), dateN: L.day(d).getUTCDate(), segments: q ? [["carb", q.carb_g * 4], ["prot", q.protein_g * 4], ["fat", q.fat_g * 9]].map(([k, v]) => ({ value: v, color: V.MACRO[k] })) : [], value: q ? L.num(q.kcal_mid) : "–", label: q ? `${q.n_meals} ${q.n_meals === 1 ? "Meal" : "Meals"}` : d > L.TODAY ? "Ahead" : "No Log", today: d === L.TODAY, muted: !q || !L.isComplete(q) });
    }
    const goWeek = (n) => { const nw = L.add(wk, 7 * n); if (nw > L.TODAY) return V.toast("This is the current week."); if (L.add(nw, 6) < food[0].day) return V.toast("No meals logged before this week."); const inW = food.filter((q) => q.day >= nw && q.day <= L.add(nw, 6)); st.day = inW.length ? inW[inW.length - 1].day : (L.add(nw, 6) > L.TODAY ? L.TODAY : L.add(nw, 6)); V.redraw(); };
    const wkStep = V.stepper({ label: wk === L.monday(L.TODAY) ? "This Week" : `${L.md(wk)} – ${L.md(L.add(wk, 6))}`, what: "week", size: "is-xs", prev: () => goWeek(-1), next: () => goWeek(1) });
    el.append(section("Last Days", h("span", { class: "choice-slot" }, wkStep.alone()), recentStrip(days, st.day, (d) => { if (d <= L.TODAY) { st.day = d; V.redraw(); } })));
    const SLOT = { colazione: "Breakfast", pranzo: "Lunch", spuntino: "Snack", cena: "Dinner", during_workout: running ? "On the Run" : "On the Bike" };
    const dayMeals = L.rows("meals").filter((m) => m.day === st.day), dq = by.get(st.day);
    const mealRows = dayMeals.map((m) => row({ lead: h("span", { class: "lucy-tile is-emoji", "aria-hidden": "true" }, EMOJI[m.slot] || "🍽️"),
      title: m.description ? String(m.description) : SLOT[m.slot] || "Meal",
      sub: [m.t, m.description ? SLOT[m.slot] : null, m.carb != null ? `${m.carb} g carbs` : null, m.prot != null ? `${m.prot} g protein` : null, m.fat != null ? `${m.fat} g fat` : null, m.photo === true || m.photo === "true" ? "photo" : null].filter(Boolean).join(" · "),
      value: m.kcal != null ? `${L.num(m.kcal)} kcal` : "–" }));
    if (dq) mealRows.push(row({ title: "The Day", sub: [dq.kcal_low != null ? `${L.num(dq.kcal_low)}–${L.num(dq.kcal_high)} kcal` : null, `${dq.carb_g} g carbs · ${dq.protein_g} g protein · ${dq.fat_g} g fat`, L.isComplete(dq) ? null : "partly logged"].filter(Boolean).join(" · "), value: `about ${L.num(dq.kcal_mid)} kcal` }));
    el.append(section(L.wdl(st.day), dayMeals.length ? `${dayMeals.length} ${dayMeals.length === 1 ? "Meal" : "Meals"}` : null, mealRows.length ? h("div", { class: "lucy-list" }, mealRows) : h("div", { class: "lucy-list" }, row({ title: "Nothing Logged", sub: "Tell me in the chat what you ate, or send a photo of the plate." }))));

    // the average logged day: its ring holds a few words, the estimate's range stands in a row beside it
    const averageDay = section("Your Average Day", `${fa.days_complete} Complete Days`, fa.kcal == null ? empty("No Complete Day Yet", "A day counts once three meals are logged.")
      : ringCard({ segments: [["carb", "Carbs", fa.carb_g * 4], ["prot", "Protein", fa.protein_g * 4], ["fat", "Fat", fa.fat_g * 9]].map(([k, label, v]) => ({ value: v, color: V.MACRO[k], label, tip: `${Math.round(v)} kcal` })), value: L.num(fa.kcal), label: "kcal a day" },
        [splitRow("Carbs", `${fa.carb_g} g`, `${fa.carb_pct} %`, fa.carb_pct, V.MACRO.carb), splitRow("Protein", `${fa.protein_g} g`, `${fa.protein_pct} %`, fa.protein_pct, V.MACRO.prot), splitRow("Fat", `${fa.fat_g} g`, `${fa.fat_pct} %`, fa.fat_pct, V.MACRO.fat),
          splitRow("Estimate Range", `${L.num(fa.kcal_low)}–${L.num(fa.kcal_high)} kcal`, null, 0, "var(--fg-tertiary)", true)]));

    // energy per day with its estimate range, and the macros; a day without a log has no value
    const span = []; for (let d = food[0].day; d <= L.TODAY; d = L.add(d, 1)) span.push(d);
    const fr = span.map((d) => by.get(d) || null);
    el.append(section("Energy per Day", "Six Weeks", chartCard((box) => Extra.energy(box, span.map((d, i) => ({ date: d, r: fr[i] })), L.isComplete, (d) => { V.state.fuel = V.state.fuel || {}; V.state.fuel.day = d; V.redraw(); setTimeout(() => { const t = [...document.querySelectorAll('.sec h2')].find((x) => x.textContent === L.wdl(d)); t && t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); }),
      [[V.MACRO.carb, "Carbs"], [V.MACRO.prot, "Protein"], [V.MACRO.fat, "Fat"], ["var(--fg-tertiary)", "Partly Logged"], ["var(--fg-secondary)", "Estimate Range"]])));

    el.append(averageDay);

    // carbs per kilo against the work ridden
    const cw = food.filter((x) => L.isComplete(x) && x.work_kj != null && x.carb_g != null && +x.weight_kg > 0).map((x) => ({ x: x.work_kj, y: Math.round((x.carb_g / x.weight_kg) * 10) / 10, label: "Carbs", color: x.fuel_carb_g > 0 ? V.MACRO.carb : "var(--fg-tertiary)" })), cx = cw.map((p) => p.x);
    if (!running) el.append(section("Carbs and the Work You Rode", "Complete Days", cw.length >= 4 ? chartCard((box) => lucyDraw.scatter(box, { points: cw, xName: "Ride work", xUnit: " kJ", unit: " g/kg", xLabels: evenLabels(Math.min(...cx), Math.max(...cx), 4, (v) => `${L.num(Math.round(v / 100) * 100)} kJ`) }), [[V.MACRO.carb, "Carbs Logged on the Bike"], ["var(--fg-tertiary)", "None Logged on the Bike"]]) : empty("Needs More Days", "A few more complete days with a ride and your weight on file.")));

    // every ride: carbs per hour day by day, intensity against carbs, and the rides themselves
    const openRide = (r) => V.go("ride", { from: "fuel", state: { ride: r.id } });
    const nLogged = fuelRows.filter((r) => L.gph(r) != null).length;
    el.append(section(`Carbs per Hour, Every ${one}`, [`${nLogged} of ${fuelRows.length} Logged`, avgG != null ? `Average ${avgG} g/h` : null].filter(Boolean), fuelRows.length ? chartCard((box) => Extra.rideCarbs(box, fuelRows, L.add(L.TODAY, -89), L.TODAY, openRide), [[V.MACRO.carb, "Carbs per Hour"], ["var(--fg-tertiary)", "Nothing Logged"]]) : empty(running ? "No Runs Yet" : "No Rides with Power Yet", `${one}s of 30 minutes or more show here.`)));
    if (running) { const lg = fuelRows.filter((q) => L.gph(q) != null), pts = lg.map((q) => ({ x: +q.hours, y: L.gph(q), label: `${L.md(q.date)} · ${L.title(q)}`, color: V.MACRO.carb })), xs = pts.map((p) => p.x);
      el.append(section("Duration and Carbs", `${lg.length} of ${fuelRows.length} Logged`, pts.length >= 2 ? chartCard((box) => lucyDraw.scatter(box, { points: pts, xName: "Time", xUnit: " h", unit: " g/h", xLabels: evenLabels(Math.min(...xs), Math.max(...xs), 3, (v) => `${L.hm(v)} h`) }), [[V.MACRO.carb, "Carbs per Hour"]]) : empty("Needs More Logged Runs", "Tell me in the chat what you ate on your longer runs."))); }
    else el.append(section("Intensity and Carbs", "90 Days", fuelRows.length ? chartCard((box) => Extra.ifCarbs(box, fuelRows, openRide), [[V.MACRO.carb, "Carbs per Hour, Dot Sized by Hours"], ["var(--fg-tertiary)", "Nothing Logged, Hollow"]]) : empty("No Rides with Power Yet", "Rides of 30 minutes or more show here.")));
    const allR = !!st.allRides, moreR = fuelRows.length > 10 ? h("button", { type: "button", class: "lucy-button is-s", onclick: () => { st.allRides = !allR; V.redraw(); } }, allR ? "Show Fewer" : `Show All ${fuelRows.length}`) : null;
    el.append(section(`Every ${one}`, h("span", { class: "choice-slot" }, moreR || "30 Min or More"), tableIn({ rows: allR ? fuelRows : fuelRows.slice(0, 10), order: { key: "d", down: true }, columns: [
      { key: "d", head: "Day", kind: "day", value: (x) => x.date },
      { key: "n", head: one, kind: "name", value: (x) => L.title(x), long: true },
      { key: "h", head: "Time", unit: "h", kind: "number", value: (x) => x.hours, text: (x) => L.hm(x.hours) },
      running ? { key: "i", head: "Heart Rate", unit: "bpm", kind: "number", value: (x) => x.hr } : { key: "i", head: "IF", kind: "number", value: (x) => (x.if_ != null ? +x.if_ : null), text: (x) => (x.if_ != null ? (+x.if_).toFixed(2) : "–") },
      { key: "c", head: "Carbs", unit: "g", kind: "number", value: (x) => x.carb_g, none: () => ({ icon: Rg.CloudSlash, tip: [["Nothing logged", "Tell me in the chat what you ate on it"]] }) },
      { key: "g", head: "Per Hour", unit: "g/h", kind: "number", value: (x) => L.gph(x), none: () => ({ icon: Rg.CloudSlash, tip: [["Nothing logged", `No carbs on file for this ${one.toLowerCase()}`]] }) },
    ] })));

    const nl = L.nextLong(running ? "run" : "ride");
    el.append(section(`Next Long ${one}`, nl ? L.wdm(nl.date) : null, h("div", { class: "lucy-list" }, nl ? row({ date: nl.date, title: L.short(nl.name), sub: [L.pdur(nl.name) ? `${L.hm(L.pdur(nl.name))} h` : null, nl.tss != null ? `about ${nl.tss} TSS` : null, nl.is_key ? "key" : null, nl.purpose].filter(Boolean).join(" · "), onclick: () => V.go("week", { from: "fuel", week: { day: nl.date } }) }) : row({ title: `No Long ${one} Planned`, sub: "Ask me in the chat to plan the weeks ahead." }))));

    // Laid out in the order a rider asks: the next big day, fuel on the bike, enough for the work, the habits,
    // and last how complete the log is.
    const at = {}; for (const sc of el.querySelectorAll(".sec")) { const t = sc.querySelector("h2"); if (t) at[t.textContent] = sc; }
    for (const p of [...el.children]) if (p.classList.contains("lucy-pair") || p.classList.contains("sec")) p.remove();
    el.append(...[at["Last Days"], at[L.wdl(st.day)], at["Your Average Day"], at["Energy per Day"],
      at[`Next Long ${one}`], at[`Carbs per Hour, Every ${one}`], at["Intensity and Carbs"], at["Duration and Carbs"], at[`Every ${one}`], at["Carbs and the Work You Rode"]].filter(Boolean));
  }

  View.start(window.LucyReads ? LucyReads.wrap({ today, goal, week, form, sleep, ride, fuel }) : { today, goal, week, form, sleep, ride, fuel });
})();
