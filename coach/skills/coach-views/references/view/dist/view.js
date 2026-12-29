// The view's frame: building blocks for the pages (head, summary, section, pair, chart card), the seven
// places (lucyPart.places) and which page shows. Pages are in pages.js, the parts of this
// view's own in own-parts.js.
const View = (() => {
  const L = Logic;

  // ---------- markup ----------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("--")) el.style.setProperty(k, v);
      else if (k === "style") el.style.cssText += ";" + v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && typeof c !== "boolean") el.append(c.nodeType ? c : String(c));
    return el;
  }
  const NS = "http://www.w3.org/2000/svg";
  const s = (name, attrs, parent) => { const n = document.createElementNS(NS, name); for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]); if (parent) parent.append(n); return n; };
  // an icon: "s" is the 16px regular drawing, "m" and "l" the 20 and 24px light one
  function icon(name, size = "s") {
    const light = size !== "s", svg = s("svg", { class: "lucy-icon" + (size === "s" ? " is-s" : size === "l" ? " is-l" : ""), viewBox: "0 0 256 256", "aria-hidden": "true" });
    s("path", { d: ICONS[light ? "light" : "regular"][name] }, svg);
    return svg;
  }
  const SPORT_ICON = { ride: "Bicycle", run: "PersonSimpleRun", other: "Barbell" };

  // ---------- colours: each says one thing, the same everywhere on the page ----------
  const SPORT = { ride: "var(--c-sky)", run: "var(--c-lime)", other: "var(--c-sage)" };
  const BAND = { easy: "var(--c-cypress)", mod: "var(--c-warm)", hard: "var(--c-rush)" };
  // zones run from easy to hard as Sky, Cypress, Warm, Rush
  const zoneColour = (z) => (z == null ? "var(--fg-tertiary)" : z <= 1 ? "var(--c-sky)" : z === 2 ? "var(--c-cypress)" : z <= 4 ? "var(--c-warm)" : "var(--c-rush)");
  const STAGE = lucyColor.stage; // a night's stages as Lucy's Night card colours them
  const MACRO = { carb: lucyColor.macro.carbs, prot: lucyColor.macro.protein, fat: lucyColor.macro.fat }; // as Lucy's meal parts colour them
  // what a day holds, by kind: training Warm, a meal Lime (the calendar's own events stay neutral, sleep is a stage's colour)
  const DAY = { training: "var(--c-warm)", meal: "var(--c-lime)" };
  const SLOT = { colazione: "var(--c-rise)", pranzo: "var(--c-lime)", spuntino: "var(--c-sage)", cena: "var(--c-lavander)", during_workout: "var(--c-sky)" };

  // ---------- the page's head ----------
  // title; way: { label, go } back to the page this one was opened from; controls: what changes the page (also
  // under the title on a phone); buttons: [{ icon, label, href | onclick }], small (is-s) as the stepper beside them
  function head({ title, way, controls = [], buttons = [] }) {
    if (!way && window.COACH) way = window.COACH.way(); // a coach's view: every page has its way back to the squad
    const main = h("div", { class: "lucy-pagehead-main" });
    if (way) main.append(h("a", { class: "lucy-pagehead-way lucy-wash", href: "#" + way.page, "aria-label": "Back to " + way.label, onclick: (e) => { e.preventDefault(); way.go(); } }, h("span", { class: "lucy-head-button", "aria-hidden": "true" }, icon("ArrowLeft", "m")), h("span", {}, way.label)));
    main.append(h("h1", { class: "lucy-title" }, title));
    const side = h("div", { class: "lucy-pagehead-side" });
    for (const c of controls) side.append(c.desktop);
    for (const b of buttons) {
      const tag = b.href ? "a" : "button", common = b.href ? { href: b.href, target: "_blank", rel: "noopener" } : { type: "button", onclick: b.onclick };
      side.append(h(tag, { class: "lucy-button is-s is-desktop", ...common }, icon(b.icon), h("span", {}, b.label)));
      side.append(h(tag, { class: "lucy-head-button is-phone", "aria-label": b.label, ...common }, icon(b.icon, "m")));
    }
    main.append(side);
    if (controls.length) main.append(h("div", { class: "lucy-pagehead-under" }, controls.map((c) => c.phone)));
    return h("header", { class: "lucy-pagehead" }, main);
  }
  // a stepper through a sequence: the label says what is shown; at either end a press says why nothing moves
  function stepper({ label, what, prev, next, size }) {
    const make = (wide) => {
      const b = (dir, fn) => h("button", { type: "button", "aria-label": `${dir === -1 ? "Previous" : "Next"} ${what}`, onclick: fn }, icon(dir === -1 ? "CaretLeft" : "CaretRight"));
      return h("div", { class: "lucy-stepper" + (wide ? " is-wide" : "") + (size ? " " + size : "") + (wide ? "" : " is-desktop"), role: "group", "aria-label": what }, b(-1, prev), h("i"), h("span", {}, label), h("i"), b(1, next));
    };
    return { desktop: make(false), phone: make(true), alone: () => { const el = make(false); el.classList.remove("is-desktop"); return el; } };
  }
  const toast = (text) => lucyPart.toast(text, { kind: "info", small: true });

  // ---------- the summary: one row of stat cards ----------
  // a figure without a value is left out; on a phone the part puts four and more two in a row by itself
  // every figure says what it counts in its <small> (only a count whose name says it has none); how it moved
  // stands after the value as the change chip, the period in the name. change: { moved, better, text }
  const stats = (cards) => h("div", { class: "lucy-stat-cards" }, cards.filter(([value]) => value != null).map(([value, unit, name, change]) => h("div", { class: "lucy-stat-card" },
    h("span", {}, String(value), unit ? h("small", {}, unit) : null, change && change.moved != null ? lucyPart.change(change.moved, { better: change.better || "up", unit: change.unit === undefined ? unit : change.unit, text: change.text }) : null), h("span", {}, name))));

  // ---------- a section: its heading (with a fact, choices and buttons at its end) and one part ----------
  function section(title, end, part, id, cls) {
    const endEl = end == null ? null : h("div", { class: "lucy-section-end" }, (Array.isArray(end) ? end : [end]).map((e) => (typeof e === "string" ? h("span", {}, e) : e)));
    return h("div", { class: "sec" + (cls ? " " + cls : ""), id }, h("div", { class: "lucy-section" }, h("h2", {}, title), endEl), part);
  }
  const pair = (a, b, wide) => h("div", { class: "lucy-pair" + (wide ? " is-21" : "") }, a, b);

  // a chart in its card (lucy-chart-card): the chart in the first child, the legend after it. A chart that
  // fills its card (opts.fill) draws to the height its partner gives the card.
  function chartCard(draw, legend, opts = {}) {
    // the card's first child centres what it holds: a chart is drawn into a box as wide as the card
    const box = h("div", opts.fill ? { class: "chart-fill" } : { style: "width:100%" });
    const first = opts.fill ? box : h("div", {}, box), card = h("div", { class: "lucy-card lucy-chart-card" }, first, legend && legend.length ? lucyDraw.legend(legend) : null);
    after(() => draw(box));
    return card;
  }
  function empty(title, what) { return h("div", { class: "lucy-card" }, h("div", { class: "lucy-empty" }, h("div", {}, h("div", {}, title), h("div", {}, what)))); }

  // a lucy-list row: lead (a day's tile or a tile with an icon), title, the line under it, a value, and an end
  function row({ date, lead, title, sub, value, onclick, end }) {
    const tag = onclick ? "button" : "div";
    return h(tag, { class: "lucy-row", type: onclick ? "button" : null, onclick },
      date ? h("span", { class: "lucy-row-lead" }, h("span", { class: "lucy-tile is-day" }, h("b", {}, String(L.day(date).getUTCDate())), h("span", {}, L.wd(date)))) : lead ? h("span", { class: "lucy-row-lead" }, lead) : null,
      h("span", { class: "lucy-row-body" }, h("span", {}, title), sub ? h("span", {}, sub) : null),
      value != null ? h("span", { class: "lucy-row-value" }, value) : null,
      end || onclick ? h("span", { class: "lucy-row-end" }, end || icon("CaretRight")) : null);
  }
  const tile = (name, status) => h("span", { class: "lucy-tile" + (status ? " is-" + status : "") }, icon(name, "m"));
  const chip = (text, cls) => h("span", { class: "lucy-chip" + (cls ? " " + cls : "") }, /is-good|is-stop/.test(cls || "") ? h("span", {}, text) : text);
  const fact = (iconName, text) => h("span", { class: "lucy-chip is-fact" }, icon(iconName), h("span", {}, text));

  // a session as Lucy's card (lucyPart.session): the plan's structure where the session has steps, else the
  // sport's glyph; its name, one line, its facts, its status
  const GLYPH = { ride: "ride", run: "run", strength: "strength", walk: "walk", hike: "hike" };
  function session(r, { status } = {}) {
    const plan = L.upnextOn(r.date).find((u) => u.name === r.name), blocks = plan ? L.flatSteps(plan.steps) : [];
    const steps = blocks.some((b) => b.mid != null) ? blocks.map((b) => ({ span: b.min, level: Math.max(0.12, Math.min(1, (b.hi ?? b.mid ?? 50) / 125)), color: zoneColour(L.planZone(b.mid)), label: `${b.min} min · ${b.lo}–${b.hi} % FTP` })) : null;
    const hours = L.pdur(r.name);
    const card = lucyPart.session({ title: L.short(r.name), line: r.purpose, steps, sport: GLYPH[String(r.sport).toLowerCase()] || "ride", status,
      chips: [hours ? fact("Clock", `${L.hm(hours)} h`) : null, r.tss != null ? fact("Lightning", `${r.tss} TSS`) : null, plan && plan.exercises ? fact("Barbell", `${plan.exercises.length} Exercises`) : null, r.is_key ? chip("Key", "is-highlight") : null] });
    // without steps the upper part would hold only the sport's glyph: the card goes without it, and on a phone
    // its status stands among the facts instead
    if (!steps) { card.classList.add("is-plain"); if (status) { const s2 = status.cloneNode(true); s2.classList.add("lucy-session-inline-state"); card.querySelector(".lucy-chips")?.prepend(s2); } }
    return card;
  }
  // a status says what happened to a session; a session ahead (pending) has none: it is planned by itself
  const verdictChip = (v) => { if (!v || v === "pending") return null; const [tone, text] = L.verdict(v); return chip(text, tone ? "is-s is-" + tone : "is-s"); };

  // ---------- the places, drawn by lucyPart.places: the ones used every day first ----------
  // the questions in order: what now, how the weeks go (the Calendar: planned against done, every activity opened
  // from it), with their inputs night and fuel, am I getting better, will I be ready. The Calendar holds what the
  // Training and Activities places held: a way to one of them lands in it (reroute).
  const ALL = { today: ["today", "Today", "Sun"], cal: ["cal", "Calendar", "CalendarBlank"], week: ["week", "Training", "Lightning"], sleep: ["sleep", "Night", "Moon"], fuel: ["fuel", "Nutrition", "BowlFood"], form: ["form", "Form", "ChartLineUp"], goal: ["goal", "Goal", "FlagBanner"], ride: ["ride", "Activities", "Pulse"] };
  // a coach's view of a rider opens on the Calendar, and leaves Today to the rider
  const PAGES = (window.COACH ? ["cal", "form", "sleep", "fuel", "goal"] : ["today", "cal", "sleep", "fuel", "form", "goal"]).map((k) => ALL[k]);
  const state = { page: "today", from: null, week: { day: L.TODAY }, ride: null, sleep: { night: null, metric: "hrv" } };
  let renderers = {}, places = null, pending = null;
  // a way to a place the Calendar now holds lands in it: one activity opens in it, the weeks are its own
  function reroute(page, opts) {
    if (window.COACH && window.COACH.reroute) { const p = window.COACH.reroute(page, opts); if (p) return p; }
    if (page === "ride") { const id = opts && opts.state && opts.state.ride; state.act = id || state.ride || null; if (state.act) state.ride = state.act; return "cal"; }
    if (page === "week" || (page === "today" && !PAGES.some(([k]) => k === "today"))) { state.act = null; return "cal"; }
    return page;
  }
  // go to a page from the page itself (a row, a way back): the part marks the place and calls show
  function go(page, opts = {}) { const to = reroute(page, opts); pending = { ...opts, act: to === "cal" && page === "ride" }; places.go(to); }
  function show(page) {
    const opts = pending || {};
    pending = null;
    if (page === "cal" && !opts.act) state.act = null; // the Calendar's place shows its weeks; a way to one activity opens it
    state.from = opts.from || null;
    Object.assign(state, opts.state || {});
    if (opts.week) Object.assign(state.week, opts.week);
    state.page = page;
    draw();
    if (!opts.keepScroll) scrollTo({ top: 0 });
  }
  // Parts that measure their box (charts, tables, strips) draw once the page is in the document, in the same
  // frame as the page, so nothing under them moves while they arrive.
  let queue = [];
  const after = (f) => queue.push(f);
  function draw() {
    document.body.dataset.place = state.page; // the Calendar takes the wide column (not data-page: draw() looks for that)
    for (const p of document.querySelectorAll("[data-page]")) {
      const on = p.dataset.page === state.page;
      p.hidden = !on;
      if (on) { p.replaceChildren(); renderers[state.page](p, way()); }
    }
    const todo = queue; queue = [];
    for (const f of todo) f();
  }
  // the way back, on a page that was opened from another one
  function way() { if (!state.from) return null; const [page, label] = PAGES.find(([k]) => k === state.from) || ALL[state.from] || []; return page ? { page, label, go: () => go(page) } : null; }
  const redraw = () => { const y = scrollY; draw(); scrollTo({ top: y }); };

  let begun = false;
  function start(pages) {
    if (begun) return; // once, however often pages.js is run
    begun = true;
    // the pages of pages.js, then those of their own files (the Calendar, cal.js) and, in a coach's view, the coach's
    renderers = Object.assign({}, pages, window.LUCY_PAGES || {}, (window.COACH && window.COACH.pages) || {});
    document.getElementById("side-title").replaceChildren(lucyPart.logo());
    const first = location.hash.slice(1);
    places = lucyPart.places({ side: document.getElementById("side-rows"), bar: document.getElementById("bottom"), current: first,
      pages: PAGES.map(([key, name, ic]) => ({ key, name, icon: (where) => icon(ic, where === "bar" ? "l" : "m") })), onGo: show });
    go(first || PAGES[0][0]);
    if (window.COACH && window.COACH.started) window.COACH.started();
    // a strip and a table take another form on a phone: draw the page again when the form changes
    matchMedia("(min-width: 768px)").addEventListener("change", redraw);
  }

  const renderer = (k) => renderers[k];
  return { renderer, after, h, s, icon, SPORT_ICON, SPORT, BAND, zoneColour, STAGE, MACRO, SLOT, DAY, head, stepper, toast, stats, section, pair, chartCard, empty, row, tile, chip, fact, session, verdictChip, state, go, redraw, start };
})();
