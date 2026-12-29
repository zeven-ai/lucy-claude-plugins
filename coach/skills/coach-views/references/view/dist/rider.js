// The rider's Overview: one rider as their coach reads them. The summary (hours, plan done, fitness, HRV, last ride,
// next race), what to look at this week, the week's sessions, how the weeks and nights went, and the coach's
// notebook. It reads what view.js counted (window.CoachView) and only shows: nothing here writes to Lucy.
window.CoachRider = (() => {
  "use strict";
  // view.js hands over what it counted once it is loaded; this file loads first, so it is bound at the first draw
  let V, $, D, TODAY, WEEKS, THIS_WEEK, BAND_NIGHTS, SUM_WEEKS, node, short, hm, pct, whole, DASH;
  const bind = () => { V = window.CoachView; ({ $, D, TODAY, WEEKS, THIS_WEEK, BAND_NIGHTS, SUM_WEEKS, node, short, hm, pct, whole, DASH } = V); };
  const NS = "http://www.w3.org/2000/svg";
  const icon = (name) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("class", "lucy-icon"); s.setAttribute("viewBox", "0 0 256 256"); s.setAttribute("aria-hidden", "true"); const p = document.createElementNS(NS, "path"); p.setAttribute("d", RIDER_ICON[name]); s.append(p); return s; };
  const hours = (txt) => { if (!txt) return null; const [h, m] = String(txt).split(":").map(Number); return h + (m || 0) / 60; };
  const byRider = (rows, id) => rows.filter((r) => r.rider_id === id);
  const empty = (title, why) => { const card = node("div", "lucy-card"), e = node("div", "lucy-empty"), w = node("div"); w.append(node("div", "", title), node("div", "", why)); e.append(w); card.append(e); return card; };

  // ---------- the summary: six figures ----------
  function stat(value, unit, name, extra) {
    const card = node("div", "lucy-stat-card"), v = node("span");
    v.append(value == null ? DASH : String(value));
    if (value != null && unit) v.append(" ", node("small", "", unit));
    if (extra) v.append(" ", extra);
    card.append(v, node("span", "", name));
    return card;
  }
  function renderStats(r) {
    const moved = r.ctl_change_6w == null ? null : Math.round(r.ctl_change_6w);
    $("r-stats").replaceChildren(
      stat(r.planned_h_to_date == null ? r.done_txt : r.done_txt, r.planned_h_to_date == null ? "h" : `/ ${r.planned_to_date_txt} h`, "Hours to Date"),
      stat(r.done4 == null ? null : Math.round(r.done4 * 100), "%", `Plan Done, ${SUM_WEEKS} Wk`),
      stat(r.ctl_now == null ? null : whole(r.ctl_now), "CTL", "Fitness, 6 Wk", moved == null || r.ctl_now == null ? null : lucyPart.change(moved, { better: "up" })),
      stat(r.hrv, "ms", "HRV, Last Night"),
      stat(r.days_since_ride, "d", "Since Last Ride"),
      stat(r.days_to_race, "d", "Next Race"),
    );
  }

  // ---------- this week: the sessions with Lucy's outcome ----------
  // Lucy's verdict ladder: done, trained that day, missed, and what is not known yet, which is never missed.
  const OUTCOME = {
    executed_as_structured: ["Done", "good"],
    trained_on_planned_day: ["Trained That Day", null],
    missed: ["Missed", "bad"],
    pending: ["Today", null],
    awaiting_data: ["Waiting for File", "quiet"],
    not_sent: ["Not Sent", "watch"],
    unplanned: ["Off Plan", null],
    cancelled: ["Cancelled", "quiet"],
  };
  const outcome = (s) => OUTCOME[s.verdict] || (s.date > TODAY ? ["To Come", "quiet"] : [DASH, "quiet"]);
  function renderWeek(r) {
    const list = r.sessions.filter((s) => s.verdict !== "unplanned" || s.done_txt);
    const planned = list.filter((s) => s.verdict !== "unplanned" && s.verdict !== "cancelled"), did = planned.filter((s) => s.verdict === "executed_as_structured" || s.verdict === "trained_on_planned_day");
    $("r-week-count").textContent = planned.length ? `${did.length} of ${planned.length} Done` : "";
    if (r.training_status) { $("r-week").replaceChildren(empty(r.training_status, "Weekly sessions are unavailable.")); return; }
    if (!list.length) { $("r-week").replaceChildren(empty("Nothing planned this week", r.plan_until ? "The plan picks up again next week." : "This rider has no plan in Lucy.")); return; }
    const box = node("div");
    $("r-week").replaceChildren(box);
    lucyPart.table(box, {
      rows: list, locale: "en-GB", order: { key: "day", down: false }, steady: "rider-week",
      columns: [
        { key: "day", head: "Day", kind: "day", value: (s) => s.date },
        { key: "name", head: "Session", kind: "name", long: true, value: (s) => s.name, tip: (s) => [["Sport", s.sport_label], ["Key session", s.is_key_session ? "Yes" : "No"]] },
        { key: "key", head: "Kind", kind: "chip", value: (s) => (s.is_key_session ? "Key" : s.sport_label), tone: (s) => (s.is_key_session ? "lavander" : null) },
        { key: "planned", head: "Planned", unit: "h", kind: "number", value: (s) => hours(s.planned_txt), text: (s) => s.planned_txt || DASH },
        { key: "done", head: "Done", unit: "h", kind: "number", value: (s) => hours(s.done_txt), text: (s) => s.done_txt || DASH },
        { key: "outcome", head: "Outcome", kind: "chip", value: (s) => outcome(s)[0], tone: (s) => outcome(s)[1] },
      ],
    });
  }

  // ---------- to look at: the facts that ask for the coach, each a row ----------
  // Facts, not verdicts: what the rider's week, nights and plan say. A status tile says how it stands.
  function findings(r) {
    const out = [], nights = byRider(D.sleep.rows, r.rider_id).sort((p, q) => q.date.localeCompare(p.date)).slice(0, 7);
    const missed = r.sessions.filter((s) => s.verdict === "missed"), notSent = r.sessions.filter((s) => s.verdict === "not_sent");
    if (missed.length) out.push(["watch", `${missed.length} ${missed.length === 1 ? "Session" : "Sessions"} Missed`, missed.map((s) => `${s.name}, ${short(s.date)}`).join(" · ")]);
    if (r.behind) out.push(["watch", "Behind This Week's Plan", `${r.done_txt} h of ${r.planned_to_date_txt} h planned to date`]);
    const low = nights.filter((n) => n.vs_normal === "below").length;
    if (r.bandShown && low >= 2) out.push(["watch", "HRV under Own Normal", `${low} of the last ${nights.length} nights under ${r.band_lo}–${r.band_hi} ms`]);
    if (r.nights_below_7 >= 3) out.push(["watch", "Short Nights", `${r.nights_below_7} nights under 7 h this week`]);
    if (notSent.length) out.push(["watch", "Not Sent to a Device", notSent.map((s) => `${s.name}, ${short(s.date)}`).join(" · ")]);
    if (r.days_since_ride != null && r.days_since_ride >= 4) out.push(["watch", "No Ride Recorded", `Last ride ${r.days_since_ride} days ago${r.last_ride_title ? `: ${r.last_ride_title}` : ""}`]);
    // fitness counts powered rides only: it says something only where they carry most of the hours
    if (r.ctl_change_6w != null && r.ctl_change_6w <= -8 && !(r.load_cover != null && r.load_cover < 0.5)) out.push(["watch", "Fitness Falling", `${whole(r.ctl_6w_ago)} to ${whole(r.ctl_now)} CTL in six weeks`]);
    if (r.plan_days_left != null && r.plan_days_left <= 14) out.push(["info", "Plan Runs Out", `Last planned day ${short(r.plan_until)}, in ${r.plan_days_left} days`]);
    if (r.training_status) out.push(["info", r.training_status, "Plan details are unavailable"]);
    else if (r.plan_until == null) out.push(["info", "No Plan", "Nothing planned ahead in Lucy"]);
    if (r.raceSoon) out.push(["info", `${r.race_name}`, `${r.race_priority} race on ${short(r.race_date)}, in ${r.days_to_race} days`]);
    if (r.notes.length) out.push(["info", "Shared Note", r.notes[0].text]);
    if (!out.length) out.push(["good", "Nothing Stands Out", "Week, nights and plan as expected"]);
    return out;
  }
  const TILE = { watch: "Warning", info: "Info", good: "CheckCircle" };
  function renderLook(r) {
    const rows = findings(r), list = node("div", "lucy-list r-look");
    const watch = rows.filter(([k]) => k === "watch").length;
    $("r-look-count").textContent = watch ? `${watch} to Watch` : "";
    for (const [kind, title, line] of rows) {
      const row = node("div", "lucy-row"), lead = node("span", "lucy-row-lead"), tile = node("span", `lucy-tile is-${kind}`), body = node("div", "lucy-row-body");
      tile.append(icon(TILE[kind])); lead.append(tile);
      body.append(node("span", "", title), node("span", "", line));
      row.append(lead, body);
      list.append(row);
    }
    $("r-look").replaceChildren(list);
  }

  // ---------- twelve weeks: hours, and sessions done of plan ----------
  const weekLabel = (w, i) => (w === THIS_WEEK ? "Now" : (WEEKS.length - 1 - i) % 3 === 0 ? short(w) : "");
  function renderHours(r) {
    const rows = new Map(byRider(D.weeks.rows, r.rider_id).map((w) => [w.week, w]));
    if (!rows.size && r.done_h == null) { $("r-hours").replaceChildren(empty("No weeks on file yet", "Hours show once rides arrive.")); return; }
    const done = WEEKS.map((w) => Math.round(((w === THIS_WEEK ? r.done_h : (rows.get(w) || {}).hours) || 0) * 10) / 10);
    const planned = WEEKS.map((w) => { const p = w === THIS_WEEK ? r.planned_h_week : (rows.get(w) || {}).planned_h; return p == null ? null : Math.round(p * 10) / 10; });
    const box = node("div");
    $("r-hours").replaceChildren(box, lucyDraw.legend([["var(--pulse)", "Done"], ["var(--pulse)", "Still Open"]]));
    lucyDraw.bars(box, { labels: WEEKS.map(weekLabel), data: done, planned, name: "Done", plannedName: "Planned", unit: "h", selected: WEEKS.length - 1 });
  }
  function renderDone(r) {
    const weeks = WEEKS.map((w) => r.weeks.get(w));
    $("r-done-count").textContent = r.done4 == null ? "" : `${SUM_WEEKS} Weeks: ${pct(r.done4)}`;
    if (r.training_status) { $("r-done").replaceChildren(empty(r.training_status, "Plan history is unavailable.")); return; }
    if (!weeks.some(Boolean)) { $("r-done").replaceChildren(empty("Nothing planned yet", "Sessions show once Lucy holds a plan for this rider.")); return; }
    const box = node("div");
    $("r-done").replaceChildren(box, lucyDraw.legend([["var(--c-cypress)", "Done"], ["var(--c-cypress)", "Still Open"]]));
    lucyDraw.bars(box, {
      labels: WEEKS.map(weekLabel), unit: "sessions", name: "Done", plannedName: "Counted", color: "var(--c-cypress)", selected: WEEKS.length - 1,
      data: weeks.map((x) => (x ? V.done(x) : 0)), planned: weeks.map((x) => (x ? V.counted(x) : null)),
    });
  }

  // ---------- fitness and nights ----------
  function renderFitness(r) {
    $("r-fit-end").textContent = r.load_cover != null && r.hours_28d ? `Power on ${Math.round(r.load_cover * 100)} % of Hours` : "6 Weeks";
    if (r.fitness.length < 2) { $("r-fit").replaceChildren(empty(r.has_power ? "Too few days with power" : "No power meter", r.has_power ? "Fitness shows after a few rides with power." : "Fitness is counted from rides with power only.")); return; }
    const f = r.fitness, box = node("div");
    $("r-fit").replaceChildren(box);
    lucyDraw.line(box, { labels: f.map((x, i) => ((f.length - 1 - i) % 7 === 0 ? short(x.date) : "")), unit: "CTL", series: [{ name: "Fitness", data: f.map((x) => Math.round(x.ctl)) }] });
  }
  function renderNights(r) {
    if (!r.shares_sleep) { $("r-night").replaceChildren(empty("Sleep not shared", "This rider keeps their nights to themselves.")); return; }
    const n = byRider(D.sleep.rows, r.rider_id).sort((p, q) => p.date.localeCompare(q.date));
    if (n.length < 2) { $("r-night").replaceChildren(empty("Too few nights", "Nights show once a few have synced.")); return; }
    const t = (i) => i / (n.length - 1), banded = r.band_nights >= BAND_NIGHTS;
    const box = node("div");
    $("r-night").replaceChildren(box);
    lucyDraw.lanes(box, {
      slots: n.map((_, i) => ({ t: t(i) })),
      lanes: [
        { name: "HRV", unit: "ms", values: n.map((x) => x.hrv), lo: banded ? n.map((x) => x.band_lo) : undefined, hi: banded ? n.map((x) => x.band_hi) : undefined, bad: "below", fmt: (v) => String(v) },
        { name: "Asleep", unit: "h", values: n.map((x) => x.asleep_h), fmt: (v) => hm(v), color: "var(--c-warm)" },
        { name: "Resting HR", unit: "bpm", values: n.map((x) => x.rhr_bpm), fmt: (v) => String(v), color: "var(--c-cypress)" },
      ],
      ticks: n.map((x, i) => ({ t: t(i), label: short(x.date) })).filter((_, i) => i % 4 === 0 || i === n.length - 1),
      tip: (i) => { const x = n[i]; return [[short(x.date), ""], ["HRV", x.hrv == null ? DASH : `${x.hrv} ms`], ["Own normal", banded && x.band_lo != null ? `${x.band_lo}–${x.band_hi} ms` : DASH], ["Asleep", x.asleep_h == null ? DASH : `${hm(x.asleep_h)} h`], ["Resting HR", x.rhr_bpm == null ? DASH : `${x.rhr_bpm} bpm`]]; },
    });
  }

  // ---------- the notebook: the coach's notes and what the rider shares with them ----------
  const KIND = { private: ["Private", "sky"], instruction: ["Instruction", "lavander"], told_coach: ["Told You", "sage"], marked: ["Shared Note", "warm"] };
  function renderBook(r) {
    const own = byRider((D.notebook || { rows: [] }).rows, r.rider_id).map((x) => ({ day: x.noted_at, kind: x.kind, text: x.text }));
    const marked = r.notes.map((x) => ({ day: x.noted_at, kind: "marked", text: x.text }));
    const rows = [...own, ...marked];
    $("r-book-count").textContent = rows.length ? `${rows.length} ${rows.length === 1 ? "Note" : "Notes"}` : "";
    if (!rows.length) { $("r-book").replaceChildren(empty("No notes yet", "Notes you save with Lucy in a chat, and what the rider shares with you, show here.")); return; }
    const box = node("div");
    $("r-book").replaceChildren(box);
    lucyPart.table(box, {
      rows, locale: "en-GB", order: { key: "day", down: true },
      columns: [
        { key: "day", head: "Day", kind: "day", value: (x) => x.day },
        { key: "kind", head: "Kind", kind: "chip", value: (x) => (KIND[x.kind] || [x.kind])[0], tone: (x) => (KIND[x.kind] || [])[1] || null },
        { key: "text", head: "Note", kind: "text", long: true, value: (x) => x.text, tip: (x) => [["Note", x.text]] },
      ],
    });
  }

  // each part where the page holds it: the rider view's Overview holds the summary, the week, what to look at,
  // sessions done of plan and the notebook; the nights, fitness and hours have places of their own there
  function render(r) {
    if (!V) bind();
    const parts = [["r-stats", renderStats], ["r-week", renderWeek], ["r-look", renderLook], ["r-hours", renderHours], ["r-done", renderDone], ["r-fit", renderFitness], ["r-night", renderNights], ["r-book", renderBook]];
    for (const [id, draw] of parts) if ($(id)) draw(r);
  }
  return { render };
})();
