// The coach's view: two places. Athletes: every athlete in one list, what a coach looks at first (missed
// sessions, HRV under their own normal, a note for the coach, a plan about to run out), this week's hours and
// load against the plan, plan done over twelve weeks, HRV, form, fitness, the last session and the next race;
// a press on an athlete opens their whole Lucy (rider.html, in a frame of this page: the Calendar, an activity
// opened from it, Form, Night, Nutrition, Goal). Notes: notes athletes share with the coach. Compare: two
// athletes side by side, picked in the list. Load is one over rides and runs, as the athlete's page counts it
// (coach-live.js). It reads
// window.ZEVEN_DATA (filled live by coach-live.js, or the demo squad in data.js) and only shows: nothing here
// writes to Lucy.
(() => {
  "use strict";
  const { today: TODAY, datasets: D } = window.ZEVEN_DATA;

  // ---------- what the page counts with ----------
  const BEHIND = 0.8; // behind plan: hours done under 80 % of the plan up to today (as the grid's quiet ground)
  const RACE_SOON = 28; // a race within 4 weeks
  const BAND_NIGHTS = 10; // the HRV band shows only where it rests on 10 nights or more (Lucy's honesty rule)
  const SUM_WEEKS = 4, SUM_BAD = 0.6; // the grid's figure: sessions done of the last 4 weeks, Rush under 60 %
  // the squads are the coach's own labels on their riders in Zeven; with fewer than two there is no squad filter
  const SQUADS = [...new Set(window.ZEVEN_DATA.datasets.riders.rows.map((r) => r.squad).filter(Boolean))].sort();
  const STORE = "zeven-coach-view";

  // ---------- small helpers ----------
  const NS = "http://www.w3.org/2000/svg";
  // Every element by its id, found once: the pages that are not shown wait outside the document, where
  // getElementById no longer reaches them (a table redrawn on a resize there still finds its parts).
  const $ = ((found) => (id) => found[id] || (found[id] = document.getElementById(id)))(Object.fromEntries([...document.querySelectorAll("[id]")].map((e) => [e.id, e])));
  const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const PATH = {
    CaretDown: "M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z",
    Check: "M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z",
    ArrowUpRight: "M200,64V168a8,8,0,0,1-16,0V83.31L69.66,197.66a8,8,0,0,1-11.32-11.32L172.69,72H88a8,8,0,0,1,0-16H192A8,8,0,0,1,200,64Z",
    ArrowDownRight: "M200,88V192a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h84.69L58.34,69.66A8,8,0,0,1,69.66,58.34L184,172.69V88a8,8,0,0,1,16,0Z",
  };
  const icon = (d, cls = "lucy-icon") => { const s = document.createElementNS(NS, "svg"); s.setAttribute("class", cls); s.setAttribute("viewBox", "0 0 256 256"); s.setAttribute("aria-hidden", "true"); const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); s.append(p); return s; };
  const dot = (color) => { const i = node("i", "lucy-dot"); i.style.setProperty("--series", color); return i; };

  // ---------- dates and figures as they are written ----------
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const asDay = (s) => new Date(s + "T12:00:00");
  const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const addDays = (s, n) => { const d = asDay(s); d.setDate(d.getDate() + n); return isoOf(d); };
  const short = (s) => { const d = asDay(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
  const long = (s) => { const d = asDay(s); return `${WEEKDAYS[d.getDay()]} ${short(s)}${s.slice(0, 4) !== TODAY.slice(0, 4) ? " " + d.getFullYear() : ""}`; };
  const hm = (h) => { if (h == null) return null; const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
  const pct = (share) => `${Math.round(share * 100)} %`;
  const whole = (v) => (v == null ? null : String(Math.round(v)));
  const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);
  const DASH = "–";

  // ---------- the riders: one record each, from the datasets ----------
  const byRider = (rows) => { const m = new Map(); for (const r of rows) { if (!m.has(r.rider_id)) m.set(r.rider_id, []); m.get(r.rider_id).push(r); } return m; };
  // the twelve Monday-to-Sunday weeks that end with this one, whatever any rider's plan holds
  const WEEKS = Array.from({ length: 12 }, (_, i) => { const d = asDay(TODAY); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * (11 - i)); return isoOf(d); });
  const THIS_WEEK = WEEKS[WEEKS.length - 1];
  const meta = new Map(D.riders.rows.map((r) => [r.rider_id, r]));
  const planWeeks = byRider(D.compliance_weeks.rows), hourWeeks = byRider(D.weeks.rows), fitness = byRider(D.fitness.rows), sessions = byRider(D.this_week.rows), notes = byRider(D.notes.rows);
  // A session counts as done or missed. Today, Waiting for the file and Never sent to a device are not
  // counted, and never as missed.
  const counted = (w) => w.as_structured + w.trained_that_day + w.missed;
  const done = (w) => w.as_structured + w.trained_that_day;

  const riders = D.board.rows.map((b) => {
    const id = b.rider_id, weeks = new Map((planWeeks.get(id) || []).map((w) => [w.week, w]));
    const last = WEEKS.slice(-SUM_WEEKS).map((w) => weeks.get(w)).filter(Boolean), before = WEEKS.slice(-2 * SUM_WEEKS, -SUM_WEEKS).map((w) => weeks.get(w)).filter(Boolean);
    const outOf = last.reduce((s, w) => s + counted(w), 0), did = last.reduce((s, w) => s + done(w), 0);
    const outOfB = before.reduce((s, w) => s + counted(w), 0), didB = before.reduce((s, w) => s + done(w), 0);
    const fit = (fitness.get(id) || []).slice().sort((p, q) => p.date.localeCompare(q.date));
    const hours = new Map((hourWeeks.get(id) || []).map((w) => [w.week, w.hours]));
    // this week's hours are the board's: a week without a ride has no row, and its hours are a measured 0
    if (b.planned_h_to_date != null || b.done_h != null) hours.set(THIS_WEEK, b.done_h);
    const hoursShare = b.planned_h_to_date ? b.done_h / b.planned_h_to_date : null;
    const own = notes.get(id) || [];
    return {
      ...b, since: (meta.get(id) || {}).with_lucy_since, weeks, done4: outOf ? did / outOf : null, before4: outOfB ? didB / outOfB : null,
      notes7: own.filter((n) => n.noted_at >= addDays(TODAY, -7)).length,
      fitness: fit, fitByDate: new Map(fit.map((f) => [f.date, f.ctl])), hours, hoursShare,
      behind: hoursShare != null && hoursShare < BEHIND,
      raceSoon: b.days_to_race != null && b.days_to_race <= RACE_SOON,
      bandShown: b.band_lo != null && b.band_hi != null && b.band_nights >= BAND_NIGHTS,
      sessions: (sessions.get(id) || []).slice().sort((p, q) => p.date.localeCompare(q.date)),
      notes: own,
    };
  });
  // what a coach looks at first, a few words each, the most pressing first (its weight orders the list)
  for (const r of riders) {
    const f = [];
    if (r.key_missed) f.push(["Key session missed", "bad", 6]);
    else if (r.missed) f.push([`${r.missed} missed`, "watch", 4]);
    if (r.notes7) f.push([r.notes7 === 1 ? "A note for you" : `${r.notes7} notes for you`, "sky", 5]);
    if (r.bandShown && r.vs_normal === "below") f.push(["HRV low", "watch", 4]);
    if (r.behind) f.push(["Behind plan", "watch", 3]);
    if (r.plan_days_left != null && r.plan_days_left <= 7) f.push([r.plan_days_left <= 0 ? "Plan has ended" : `Plan ends in ${r.plan_days_left} d`, "watch", 3]);
    else if (!r.training_status && !r.plan_until && r.planned_h_week == null) f.push(["No plan", "watch", 2]);
    if (r.days_since_ride != null && r.days_since_ride >= 5) f.push([`${r.days_since_ride} d since training`, "watch", 2]);
    if (r.tsb_now != null && r.tsb_now <= -30) f.push(["Deep fatigue", "watch", 2]);
    if (r.raceSoon) f.push([`Race in ${r.days_to_race} d`, "sky", 1]);
    r.look = f.sort((p, q) => q[2] - p[2]);
    r.lookWeight = f.reduce((t, x) => t + x[2], 0);
  }
  const find = (id) => riders.find((r) => r.rider_id === id) || null;
  // the order of what needs attention first: the most to look at, then least of this week's plan done
  const attention = (p, q) => q.lookWeight - p.lookWeight || (p.hoursShare ?? Infinity) - (q.hoursShare ?? Infinity) || p.name.localeCompare(q.name);

  // ---------- the pages of the view ----------
  // One page answers one question. Athletes (its address is #week, as before) and Notes are places in the
  // navigation; an athlete opens from the list, and Compare from the athletes picked in it, each with a way
  // back. Athletes and Notes have one part each: the head names it, and its count stands at the head's end.
  const PAGES = {
    week: { title: () => "Athletes", filters: true },
    notes: { title: () => "Shared notes", filters: true },
    compare: { title: () => `${compared()[0].name} and ${compared()[1].name}`, back: "week" },
    rider: { title: () => current().name, rider: true },
    // the coach's workout library (library.js): its own views under #library/…
    library: { title: () => window.CoachLibrary.title(), back: () => window.CoachLibrary.back(), nav: "library" },
  };
  let rest = [];
  let page = "week";

  // ---------- the state the coach sets, kept in this browser ----------
  // show: which riders of the squad are shown. picked: the riders picked in the table, in the order they
  // were picked. a, b: the two riders compared. order: the table's order. A filter stays set across pages.
  const SHOWS = [
    { key: "all", label: "All Athletes", has: () => true },
    { key: "look", label: "To Look At", has: (r) => r.look.length > 0 },
    { key: "raceSoon", label: "Race in 4 Weeks", has: (r) => r.raceSoon },
    { key: "behind", label: "Behind Plan", has: (r) => r.behind },
  ];
  const state = { squad: "All", show: "all", pins: [], picked: [], a: null, b: null, rider: null, order: { key: "look", down: false } };
  try { Object.assign(state, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) { /* a page without storage starts fresh */ }
  if (state.list !== 2) { state.order = { key: "look", down: false }; state.list = 2; } // the one list opens on what to look at first
  if (!SHOWS.some((s) => s.key === state.show)) state.show = "all";
  if (state.squad !== "All" && !SQUADS.includes(state.squad)) state.squad = "All";
  state.pins = (state.pins || []).filter(find);
  state.picked = (state.picked || []).filter(find);
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ squad: state.squad, show: state.show, pins: state.pins, picked: state.picked, a: state.a, b: state.b, rider: state.rider, order: state.order, list: 2 })); } catch (e) { /* nothing to keep it in */ } };
  const pinned = (r) => state.pins.includes(r.rider_id);
  const inSquad = (r) => state.squad === "All" || r.squad === state.squad;
  const showing = () => SHOWS.find((s) => s.key === state.show);
  const shown = () => riders.filter((r) => inSquad(r) && showing().has(r));
  const many = (n) => `${n} ${n === 1 ? "athlete" : "athletes"}`;
  // The riders picked among those shown: what the count says and what Pin and Compare act on. A rider
  // picked before a filter hid them stays picked, and counts again when shown.
  const pickedShown = () => { const ids = new Set(shown().map((r) => r.rider_id)); return state.picked.filter((id) => ids.has(id)); };
  // the count before the choices: the riders shown, or while rows are picked how many of them
  // While rows are picked, their count and the buttons that act on them come in before the choices; they
  // go when nothing is picked. The choices keep their place: the head's end grows to the left.
  function renderPicks() {
    const n = page === "week" ? pickedShown().length : 0;
    $("picked").hidden = !n;
    $("picked").textContent = `${n} Picked`;
    for (const b of acts) b.hidden = !n;
  }
  // the two riders compared: the pair last asked for, else the two whose week is furthest behind
  function compared() {
    const fallback = [...riders.filter(pinned), ...riders.slice().sort(attention)];
    if (!find(state.a)) state.a = fallback[0].rider_id;
    if (!find(state.b) || state.b === state.a) state.b = fallback.find((r) => r.rider_id !== state.a).rider_id;
    return [find(state.a), find(state.b)];
  }

  // the rider the Rider page shows: the one last opened, else the one whose week is furthest behind
  function current() {
    if (!find(state.rider)) state.rider = riders.slice().sort(attention)[0].rider_id;
    return find(state.rider);
  }

  // ---------- choices: dropdowns, each saying what is shown now ----------
  // menu(root) fills a lucy-dropdown: choices [[value, label, count?]], the current one checked
  function dropdown(id, onPick) {
    const root = $(id), select = root.querySelector(".lucy-select"), menu = root.querySelector(".lucy-menu");
    select.append(icon(PATH.CaretDown));
    lucyPart.dropdown(root, { onPick: (item) => onPick(item.dataset.value) });
    // a choice: [value, label]. An entry reads exactly as the button reads when it is picked, a count
    // included ("Behind Plan, 9"), so nothing changes between the open menu and the button.
    return (choices, current) => {
      const now = choices.find(([v]) => v === current) || choices[0];
      select.querySelector("span").textContent = now[1];
      menu.replaceChildren(...choices.map(([v, label]) => {
        const b = node("button"); b.type = "button"; b.setAttribute("role", "menuitem"); b.dataset.value = v;
        b.append(node("span", "", label));
        if (v === current) { b.setAttribute("aria-current", "true"); b.append(icon(PATH.Check)); }
        return b;
      }));
    };
  }
  // The two filters stand at the head's end on a desktop and under the title on a phone: one control, drawn
  // where the device has room for it.
  const FILTERS = [
    { key: "squad", ids: ["squad", "squad-phone"], choices: () => [["All", "All Squads"], ...SQUADS.map((s) => [s, s])] },
    // the count of what the filter shows stands in its label: "All 30 Riders", "Behind Plan, 9"
    { key: "show", ids: ["show", "show-phone"], choices: () => SHOWS.map((s) => { const n = riders.filter((r) => inSquad(r) && s.has(r)).length; return [s.key, s.key === "all" ? `All ${n} ${n === 1 ? "Athlete" : "Athletes"}` : `${s.label}, ${n}`]; }) },
  ];
  const filters = FILTERS.flatMap((f) => f.ids.map((id) => ({ f, fill: dropdown(id, (v) => { state[f.key] = v; save(); render(); }) })));
  const renderControls = () => { for (const { f, fill } of filters) fill(f.choices(), state[f.key]); };

  // ---------- actions: the buttons over the table, acting on its picked rows ----------
  // Pin keeps the picked riders first, and lets go of a pinned one that is picked again.
  function pin() {
    const picks = pickedShown().map(find);
    if (!picks.length) { lucyPart.toast("Pick athletes in the list first"); return; }
    const off = picks.filter(pinned), on = picks.filter((r) => !pinned(r));
    state.pins = [...state.pins.filter((id) => !off.some((r) => r.rider_id === id)), ...on.map((r) => r.rider_id)];
    state.picked = state.picked.filter((id) => !picks.some((r) => r.rider_id === id));
    save(); render();
    lucyPart.toast([on.length && `${many(on.length)} pinned`, off.length && `${many(off.length)} let go`].filter(Boolean).join(" · "), { kind: "good", small: true });
  }
  // Compare opens the page of the last two riders picked.
  function compare() {
    const picks = pickedShown();
    if (picks.length < 2) { lucyPart.toast(picks.length ? "Pick one more athlete to compare" : "Pick two athletes in the list to compare"); return; }
    [state.a, state.b] = picks.slice(-2);
    save();
    location.hash = "#compare";
  }
  // the same two buttons: words and icon on a desktop, the icon alone beside the title on a phone
  const acts = [...document.querySelectorAll("[data-act]")];
  for (const b of acts) b.addEventListener("click", { pin, compare }[b.dataset.act]);
  $("clear").addEventListener("click", () => { state.show = "all"; save(); render(); });

  // ---------- Athletes: the one list ----------
  const planReach = (r) => (r.plan_until ? `${long(r.plan_until)} (${r.plan_days_left} d)` : r.training_status || "No plan");
  // Columns in the order a coach asks: who; what to look at; how this week goes against the plan (hours, then
  // load over rides and runs); how the plan has gone over twelve weeks; how they are (HRV last night against
  // their own normal); how they moved (fitness over six weeks, form in its tip); the days to the next race (its
  // name in the tip). The last session is in the athlete's tip, and a long gap is something to look at.
  // downFirst: a column picked from the list's dropdown is ordered downwards first.
  function columns() {
    return [
      { key: "name", head: "Athlete", kind: "name", long: true, value: (r) => r.name, tip: (r) => [...(r.squad ? [["Squad", r.squad]] : []), ...(r.last_ride_date ? [["Last session", `${r.last_ride_title}, ${long(r.last_ride_date)}`]] : []), ["Open", "their Calendar, every activity, Form, Night, Nutrition and Goal"]] },
      {
        // every fact in a few words, the most pressing first, in the colour of the most pressing; it gives way
        // where the room is short, and the tip holds them all
        key: "look", head: "To Look At", kind: "text", long: true, value: (r) => (r.look.length ? r.look.map(([w]) => w).join(" · ") : null),
        tone: (r) => (r.look.length ? ({ bad: "bad", watch: "watch" }[r.look[0][1]] || null) : null), by: (r) => -r.lookWeight,
        tip: (r) => r.look.map(([w]) => [w, ""]),
        none: () => ({ tip: [["Nothing to look at", "the week is on plan"]] }),
      },
      {
        key: "hours", head: "Hours", unit: "h", kind: "share", value: (r) => (r.planned_h_week ? r.done_h / r.planned_h_week : null),
        text: (r) => [r.done_txt, r.planned_week_txt], tone: (r) => (r.behind ? "watch" : null), by: (r) => r.hoursShare,
        tip: (r) => [["Done", `${r.done_txt} h`], ["Planned to date", `${r.planned_to_date_txt || "0:00"} h`], ["Planned this week", `${r.planned_week_txt} h`], ["Missed", String(r.missed)], ...(r.waiting ? [["Not counted yet", String(r.waiting)]] : []), ["Plan reaches", planReach(r)]],
        none: (r) => ({ tip: [["Plan", "Nothing planned this week"], ["Done", `${r.done_txt || "0:00"} h`]] }),
      },
      {
        key: "load", head: "Load", unit: "TSS", kind: "share", value: (r) => (r.load_planned_week ? (r.load_done || 0) / r.load_planned_week : null),
        text: (r) => [String(r.load_done ?? 0), `${r.load_est ? "≈" : ""}${r.load_planned_week}`],
        tip: (r) => [["Done", `${r.load_done ?? 0} TSS`], ["Planned to date", `${r.load_est ? "about " : ""}${r.load_planned_to_date} TSS`], ["Planned this week", `${r.load_est ? "about " : ""}${r.load_planned_week} TSS`], ["Counts", "a ride's TSS and a run's estimated TSS (rTSS)"]],
        none: (r) => ({ tip: r.has_power ? [["Load", `${r.load_done ?? 0} TSS done`], ["Plan", "Nothing planned with a load this week"]] : [["Load", "None yet: no ride with power, no run with pace"]] }),
      },
      {
        key: "plan", head: "Plan Done", unit: "%", kind: "change", value: (r) => (r.done4 == null ? null : Math.round(r.done4 * 100)),
        // the twelve weeks as a line before the share of the last four (the four before stand in its tip)
        tone: (r) => (r.done4 != null && r.done4 < SUM_BAD ? "watch" : null), span: 100,
        line: (r) => WEEKS.map((w) => { const x = r.weeks.get(w); return x && counted(x) && x.done_pct != null ? x.done_pct : null; }),
        tip: (r) => [["Last 4 weeks", r.done4 == null ? DASH : pct(r.done4)], ["4 weeks before", r.before4 == null ? DASH : pct(r.before4)], ...WEEKS.slice(-4).map((w) => { const x = r.weeks.get(w); return [`Week of ${short(w)}`, x && counted(x) ? `${done(x)} of ${counted(x)}${x.missed ? `, ${x.missed} missed` : ""}` : DASH]; })],
        none: () => ({ tip: [["Plan", "No session counted in 4 weeks"]] }),
      },
      {
        key: "hrv", head: "HRV", unit: "ms", kind: "range", value: (r) => r.hrv,
        range: (r) => (r.bandShown ? [r.band_lo, r.band_hi] : null), tone: (r) => (r.bandShown && r.vs_normal === "below" ? "watch" : null), by: (r) => r.hrv_z,
        tip: (r) => [["Last night", `${r.hrv} ms`], ["Own normal", r.bandShown ? `${r.band_lo}–${r.band_hi} ms` : `after 10 nights (${r.band_nights || 0} so far)`], ...(r.asleep_h != null ? [["Asleep", `${hm(r.asleep_h)} h`]] : [])],
        none: (r) => (r.shares_sleep
          ? { tip: [["Last night", "No HRV recorded"], ...(r.bandShown ? [["Own normal", `${r.band_lo}–${r.band_hi} ms`]] : [])] }
          : { tip: [["Sleep", "Not shared"]] }),
      },
      {
        key: "fitness", head: "Fitness", unit: "CTL", kind: "change", value: (r) => r.ctl_now, text: (r) => whole(r.ctl_now),
        moved: (r) => (r.ctl_change_6w == null ? null : Math.round(r.ctl_change_6w)), better: "up",
        line: (r) => r.fitness.map((f) => f.ctl), by: (r) => r.ctl_change_6w,
        tip: (r) => [["Now", whole(r.ctl_now)], ["Six weeks ago", r.ctl_6w_ago == null ? (r.since ? `${DASH} (with Lucy since ${short(r.since)})` : DASH) : whole(r.ctl_6w_ago)], ...(r.ctl_change_6w == null ? [] : [["Change", signed(Math.round(r.ctl_change_6w))]]), ...(r.tsb_now == null ? [] : [["Form", `${signed(r.tsb_now)} TSB`]]), ["Counts", "rides and runs together"]],
        none: () => ({ tip: [["Fitness", "No load yet"]] }),
      },
      {
        key: "race", head: "Race", unit: "d", kind: "number", value: (r) => r.days_to_race,
        tip: (r) => (r.race_name ? [["Next race", r.race_name], ["Day", long(r.race_date)], ...(r.race_priority ? [["Priority", `${r.race_priority} race`]] : [])] : null),
        none: () => ({ tip: [["Next race", "None on the calendar"]] }),
      },
    ].map((column) => {
      if (column.key === "name" || column.key === "hrv") return column;
      const none = column.none;
      return { ...column, none: (r) => r.training_status ? { tip: [["Training", r.training_status]] } : none(r) };
    });
  }
  // A list row's line on a phone: what to look at, in a few words (two facts at most), else the week's hours.
  const sub = (r) => (r.look.length ? r.look.slice(0, 2).map(([w]) => w).join(" · ") : r.training_status || (r.planned_week_txt ? `${r.done_txt} of ${r.planned_week_txt} h this week` : r.squad || ""));

  // The list has no column heads: its order is then a dropdown at the head's end (the page has one part),
  // labelled with the column the table is ordered by. It shows only while the part draws the list; a table
  // is ordered by its heads. Like the filters it stands at the head's end on a desktop and under the title on
  // a phone.
  let table = null, cols = [], form = null;
  const pickOrder = (key) => {
    const c = cols.find((x) => x.key === key);
    state.order = { key, down: key === state.order.key ? !state.order.down : !!c.downFirst };
    save(); if (table) table.order(state.order.key, state.order.down); renderOrder();
  };
  const orderFills = [dropdown("order", pickOrder), dropdown("order-phone", pickOrder)];
  const renderOrder = () => { for (const fill of orderFills) fill(cols.map((c) => [c.key, c.head]), state.order.key); };
  const showOrder = () => { for (const id of ["order", "order-phone"]) $(id).hidden = !(page === "week" && form === "list"); };
  // One table for every rider shown: pinned riders stand first (`first`), a row is pressed to pick it
  // (`select`). Each call draws into a new box: a part keeps watching the box it was given.
  function renderTable(list) {
    const box = node("div"), ids = new Set(list.map((r) => r.rider_id));
    cols = columns();
    if (!cols.some((c) => c.key === state.order.key)) state.order = { key: "look", down: false };
    $("riders").replaceChildren(box);
    renderOrder();
    table = lucyPart.table(box, {
      rows: list, columns: cols, order: { ...state.order }, sub, locale: "en-GB",
      first: pinned,
      // a press on an athlete opens them; the box at the row's start picks them, to pin or compare
      open: (r) => openRider(r.rider_id),
      onForm: (to) => { form = to; showOrder(); },
      select: {
        picked: (r) => state.picked.includes(r.rider_id),
        // the part names the rows picked among those shown; a rider picked before a filter hid them stays picked
        onPick: (rows) => {
          const now = rows.map((r) => r.rider_id);
          state.picked = [...state.picked.filter((id) => !ids.has(id) || now.includes(id)), ...now.filter((id) => !state.picked.includes(id))];
          save(); renderPicks();
        },
      },
    });
    // a head pressed on a wider screen: the order is kept for the next time the table is drawn
    box.addEventListener("click", (e) => { if (e.target.closest("th") && table) { state.order = table.ordered; save(); renderOrder(); } });
  }

  // ---------- Notes: what riders share with the coach ----------
  // Records, so a table: a column per kind of fact, in the order a reader asks. The day, the rider, the note
  // (it takes the room that is left, whole under the pointer where it gives way), then how the rider's week
  // stands, drawn as the Week page draws it. The squad is no column: the squads' dropdown says it.
  function renderNotes(list) {
    const ids = new Set(list.map((r) => r.rider_id));
    const rows = D.notes.rows.filter((n) => ids.has(n.rider_id)).map((n) => ({ ...find(n.rider_id), noted_at: n.noted_at, note: n.text }));
    if (!rows.length) {
      const card = node("div", "lucy-card"), empty = node("div", "lucy-empty"), words = node("div");
      words.append(node("div", "", "No notes"), node("div", "", "No shared notes to show for these athletes."));
      empty.append(words); card.append(empty);
      $("notes").replaceChildren(card);
      return;
    }
    const hours = columns().find((c) => c.key === "hours"), box = node("div");
    $("notes").replaceChildren(box);
    lucyPart.table(box, {
      rows, locale: "en-GB", order: { key: "day", down: true },
      columns: [
        { key: "day", head: "Day", kind: "day", value: (r) => r.noted_at },
        { key: "name", head: "Rider", kind: "name", value: (r) => r.name, tip: (r) => [["Squad", r.squad]] },
        { key: "note", head: "Note", kind: "text", long: true, value: (r) => r.note, tip: (r) => [["Note", r.note]] },
        hours,
      ],
    });
  }

  // ---------- Compare: two charts side by side, then the two riders side by side ----------
  const SIDE = { a: "var(--pulse)", b: "var(--c-warm)" };
  function renderCompare() {
    const [A, B] = compared();
    compareFitness(A, B);
    compareHours(A, B);
    for (const [r, s] of [[A, "a"], [B, "b"]]) {
      const who = node("span", "cmp-who");
      who.append(dot(SIDE[s]), node("span", "", r.name));
      $(`cmp-${s}-title`).replaceChildren(who);
      $(`cmp-${s}`).replaceChildren(riderList(r));
    }
  }
  // A chart for the two riders: only where both have a value, so neither line runs on without data. A rider
  // the chart cannot show is said in its card.
  // has(r): whether the rider has data for it; why(r): what is missing; draw(box, sides): false if it cannot.
  function twoRiders(slot, A, B, { has, why, draw }) {
    const all = [[A, "a"], [B, "b"]], sides = all.filter(([r]) => has(r)), plot = node("div");
    slot.className = "cmp-plot";
    slot.replaceChildren(plot);
    const drawn = sides.length > 0 && draw(plot, sides);
    if (drawn) slot.append(lucyDraw.legend(sides.map(([r, s]) => [SIDE[s], r.name])));
    else plot.remove();
    for (const [r] of drawn ? all.filter(([r]) => !has(r)) : all) slot.append(node("p", "lucy-caption", `${r.name}: ${why(r)}`));
  }
  function compareFitness(A, B) {
    twoRiders($("cmp-fitness"), A, B, {
      has: (r) => r.fitness.length > 1,
      why: (r) => (r.has_power ? "too few days with power yet" : "no power meter, so no fitness"),
      draw: (box, sides) => {
        // one value a week: every Thursday of the six weeks, where every rider shown has one
        const days = Array.from({ length: 7 }, (_, k) => addDays(TODAY, -7 * (6 - k))).filter((d) => sides.every(([r]) => r.fitByDate.has(d)));
        if (days.length < 2) return false;
        lucyDraw.line(box, { labels: days.map(short), unit: "CTL", series: sides.map(([r, s]) => ({ name: r.name, data: days.map((d) => Math.round(r.fitByDate.get(d))), color: s === "b" ? SIDE.b : undefined })) });
        return true;
      },
    });
  }
  function compareHours(A, B) {
    twoRiders($("cmp-hours"), A, B, { has: (r) => r.hours.size > 0, why: () => "no weeks on file yet", draw: (box, sides) => {
      // the last six weeks, this one so far; a week a rider was not with Lucy yet is left out
      const weeks = WEEKS.slice(-6).filter((w) => sides.every(([r]) => r.hours.has(w) || !(r.since && addDays(w, 6) < r.since)));
      lucyDraw.bars(box, { labels: weeks.map(short), unit: "h", series: sides.map(([r, s]) => ({ name: r.name, color: SIDE[s], data: weeks.map((w) => Math.round((r.hours.get(w) || 0) * 10) / 10) })) });
      return true;
    } });
  }
  // this week's sessions by Lucy's outcome
  function weekSessions(r) {
    const n = (f) => r.sessions.filter(f).length, said = [];
    const plain = [
      [n((s) => s.verdict === "executed_as_structured" || s.verdict === "trained_on_planned_day"), "done"],
      [n((s) => s.verdict === "missed"), "missed"],
      [n((s) => s.verdict === "pending"), "today"],
      [n((s) => s.verdict === "awaiting_data"), "waiting for the file"],
      [n((s) => s.verdict === "not_sent"), "never sent to a device"],
      [n((s) => s.verdict == null && s.date > TODAY), "to come"],
      [n((s) => s.verdict === "unplanned"), "not in the plan"],
    ];
    for (const [k, w] of plain) if (k) said.push(`${k} ${w}`);
    return said.length ? said.join(" · ") : DASH;
  }
  // A rider's measures as a list: the measure as the row's title, its figure at the end, set as the table's
  // list sets a figure (a bar or a range under it). Both riders' lists have the same rows, so they stand
  // equally high side by side. under(r): a line under the title, given on both sides.
  const INK = { good: "var(--c-cypress)", watch: "var(--c-warm)" };
  const figure = (words, mark) => { const f = node("div", "lucy-figure is-end"); f.append(node("span", "", words)); if (mark) { const l = node("span"); l.append(mark); f.append(l); } return f; };
  const bar = (share, tone) => { const b = node("i", "lucy-progress is-open"); b.style.setProperty("--value", `${Math.max(0, Math.min(100, share * 100)).toFixed(1)}%`); b.style.setProperty("--series", INK[share >= 0.995 ? "good" : tone] || "var(--fg-secondary)"); return b; };
  const range = (v, lo, hi, tone) => { const m = node("span", "lucy-range"), d = node("i", "lucy-dot"), wide = hi - lo || 1; m.style.setProperty("--series", INK[tone] || "var(--fg-secondary)"); d.style.setProperty("--at", `${Math.max(4, Math.min(96, ((v - (lo - wide)) / (3 * wide)) * 100)).toFixed(1)}%`); m.append(d); return m; };
  const change = (r) => {
    if (r.ctl_change_6w == null) return null;
    const m = Math.round(r.ctl_change_6w), c = node("span", "lucy-chip is-s" + (m > 0 ? " is-cypress" : m < 0 ? " is-rush" : ""));
    if (m) c.append(icon(m > 0 ? PATH.ArrowUpRight : PATH.ArrowDownRight));
    c.append(node("span", "", String(Math.abs(m))));
    return c;
  };
  const MEASURES = [
    { label: "Squad", value: (r) => r.squad },
    { label: "Hours (h)", value: (r) => (r.training_status ? DASH : r.hoursShare == null ? `${r.done_txt} / –` : figure(`${r.done_txt} / ${r.planned_to_date_txt}`, bar(r.hoursShare, r.behind ? "watch" : null))) },
    { label: "Planned this week (h)", value: (r) => r.planned_week_txt || DASH },
    { label: "Load", value: (r) => (r.load_pct == null ? DASH : figure(`${r.load_pct} %`, bar(r.load_pct / 100))) },
    { label: "Fitness (CTL)", value: (r) => (r.ctl_now == null ? DASH : [whole(r.ctl_now), change(r)]) },
    { label: "HRV (ms)", value: (r) => (r.hrv == null ? DASH : r.bandShown ? figure(String(r.hrv), range(r.hrv, r.band_lo, r.band_hi, r.vs_normal === "below" ? "watch" : null)) : String(r.hrv)) },
    { label: "Asleep (h)", value: (r) => hm(r.asleep_h) || DASH },
    { label: "Sessions this week", under: weekSessions, value: () => null },
    { label: "Last ride (d)", under: (r) => (r.last_ride_date ? `${r.last_ride_title} · ${long(r.last_ride_date)}` : DASH), value: (r) => (r.days_since_ride == null ? DASH : String(r.days_since_ride)) },
    { label: "Plan reaches (d)", under: (r) => (r.plan_until ? long(r.plan_until) : r.training_status || "No plan"), value: (r) => (r.plan_days_left == null ? DASH : String(r.plan_days_left)) },
    { label: "Next race (d)", under: (r) => (r.race_name ? `${r.race_name} · ${long(r.race_date)} · ${r.race_priority}` : DASH), value: (r) => (r.days_to_race == null ? DASH : String(r.days_to_race)) },
    { label: `Plan done, ${SUM_WEEKS} weeks`, value: (r) => (r.done4 == null ? DASH : pct(r.done4)) },
  ];
  function riderList(r) {
    const l = node("div", "lucy-list");
    for (const m of MEASURES) {
      const row = node("div", "lucy-row"), body = node("span", "lucy-row-body"), v = m.value(r);
      body.append(node("span", "", m.label));
      if (m.under) body.append(node("span", "", m.under(r)));
      row.append(body);
      if (v != null) { const end = node("span", "lucy-row-value"); end.append(...[].concat(v).filter(Boolean)); row.append(end); }
      l.append(row);
    }
    return l;
  }

  // what rider.js reads: the riders as this view counts them, the helpers, and the way to the page element
  window.CoachView = { $, D, TODAY, WEEKS, THIS_WEEK, BAND_NIGHTS, SUM_WEEKS, riders, find, counted, done, node, icon, dot, short, long, hm, pct, whole, signed, asDay, addDays, DASH, openRider: (id) => openRider(id), toSquad: () => toSquad() };

  // ---------- the page that is shown ----------
  // The flow holds the head and the parts of one page: the others wait outside it, so the room the flow
  // gives under the head and between sections always falls on the page that is shown.
  const main = $("page"), head = main.querySelector("header"), none = $("none");
  const parts = {};
  for (const el of [...main.querySelectorAll(":scope > [data-page]")]) (parts[el.dataset.page] ||= []).push(el);
  none.remove();
  // ---------- Rider: the rider's own Lucy, read for their coach, in a frame over the whole page ----------
  // The frame stays loaded while the coach goes back to the squad, so a rider's view keeps its place; it
  // opens anew only for another rider.
  const frame = $("rider-frame");
  function riding(on) {
    document.body.classList.toggle("is-riding", on);
    if (!on) return;
    const src = `rider.html?rider=${encodeURIComponent(current().rider_id)}`;
    if (frame.dataset.rider !== current().rider_id) { frame.dataset.rider = current().rider_id; frame.src = src; }
    frame.title = `${current().name}, Lucy`;
  }
  function openRider(id) { if (!find(id)) return; state.rider = id; save(); if (page === "rider") riding(true); else location.hash = "#rider"; }
  function toSquad() { location.hash = "#week"; }

  function render() {
    riding(page === "rider");
    if (page === "rider") return;
    const P = PAGES[page], list = shown(), empty = P.filters && !list.length;
    // the head: the way back, the title, the filters where they change the page, the buttons over the table
    if (page === "library") window.CoachLibrary.set(rest);
    const back = typeof P.back === "function" ? P.back() : P.back;
    $("way").hidden = !back;
    $("way").href = "#" + (back || "week");
    const toLib = !!back && back.startsWith("library");
    $("way").setAttribute("aria-label", toLib ? "Back to Library" : "Back to Athletes");
    $("way").lastElementChild.textContent = toLib ? "Library" : "Week";
    if (page !== "library" && window.CoachLibrary) window.CoachLibrary.leave();
    $("title").textContent = P.title();
    for (const { f } of filters) for (const id of f.ids) $(id).hidden = !P.filters || (f.key === "squad" && SQUADS.length < 2);
    $("under").hidden = !P.filters;
    // the count is the part's: it is written by the page's part when it is drawn, and stands only with one
    renderPicks();
    if (empty) form = null;
    showOrder();
    for (const a of document.querySelectorAll("[data-nav]")) { if (a.dataset.nav === (P.nav || P.back || page)) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    renderControls();
    main.replaceChildren(head, ...(empty ? [none] : parts[page]));
    if (empty) {
      const who = state.squad === "All" ? "No athlete" : `No athlete in ${state.squad}`, what = { raceSoon: "has a race within 4 weeks", behind: "is behind plan", look: "has anything to look at" }[state.show];
      $("none-why").textContent = `${who} ${what}.`;
      return;
    }
    ({ week: () => renderTable(list), notes: () => renderNotes(list), compare: renderCompare, library: () => { window.CoachLibrary.open(rest, $("library")); $("title").textContent = P.title(); } })[page]();
  }
  function go() {
    const [to, ...more] = location.hash.slice(1).split("/");
    rest = more;
    page = PAGES[to] && !(to === "compare" && riders.length < 2) && !(to === "library" && !window.CoachLibrary) ? to : "week";
    render();
    scrollTo(0, 0);
  }
  addEventListener("hashchange", go);
  go();
})();
