// The parts of Lucy's look that need a script: what is drawn from data (a week of days, a session's bars,
// a month) and what opens and closes (a dropdown, a dialog, a toast). The look is in lucy.css, the measures
// and shapes in chart-shapes.js; load this file after chart-shapes.js and chart-draw.js. Use it as it is, or
// as the pattern for a part of your own.
//
//   lucyPart.structure(box, { steps: [{ span, level, color, dashed?, label? }], selected?, onPick? })
//   lucyPart.stack(box, { segments: [{ value, color }], fill? })
//   lucyPart.days(box, { days: [{ dow, date, segments?, fill?, value?, icons?, label?, today?, muted?, off? }], selected?, onPick? })
//     days: more than a week, in order. A desktop shows a week and as many of the days after it as the strip has room for.
//     icons: what the day holds, a glyph per session: the `d` of an icon's path (icons/regular/), or { d, on } for the one shown.
//     How many days a row shows is `lucyPart.dayCount(box)`: give it that many, ending on the period's last day.
//     A rest day is a day of the plan: a dash as its value, the cup (Coffee) and "Rest". `muted` is a day with nothing in it.
//   lucyPart.calendar(box, { value?, month?, min?, max?, locale?, weekStartsOn?, onPick? })
//   lucyPart.dropdown(root, { onPick? })      root is a lucy-dropdown: a lucy-select and a lucy-menu
//   lucyPart.dialog(dialog)                   opens a lucy-dialog; a press beside it and its lucy-close close it
//   lucyPart.toast(text, { kind?, action?, onAction?, duration?, small? })
//   lucyPart.heat(box, { columns, rows, from?, to?, low, high, none?, sum? })     rows of fields, a field a week
//   lucyPart.session({ title, line?, chips?, steps?, picture?, sport?, status? })  a session's card, always with its upper part
//   lucyPart.score({ label, value, unit?, color, moved?, bars?, now? })           the Score Card of the Athlete Signature
//   lucyPart.dayCount(box, onCount?)                                              how many days a row of days shows
//   lucyPart.places({ side, bar, pages, current?, onGo })                         sidebar and bottom bar from one list
//   lucyDraw.glyph(name, { size? })                                               a sport's glyph for a picture's place
//   lucyPart.steps(box, { parts, open?, cap? })                                   a session's steps as rows, a step opening its facts in place
//   lucyPart.logo({ height? })                                                    Lucy's lockup, for a view's sidebar
const lucyPart = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const svg = (name, attrs, parent) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.append(n); return n; };
  const node = (name, cls, text) => { const n = document.createElement(name); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const icon = (name, cls) => { const s = svg("svg", { class: "lucy-icon" + (cls ? " " + cls : ""), viewBox: "0 0 256 256", "aria-hidden": "true" }); svg("path", { d: lucyIcon[name] }, s); return s; };
  // the desktop's form from 768px, or where an element says so (data-device)

  // a session's steps as bars: `span` is how long a step is (any unit), `level` how hard (0 to 1)
  function structure(box, { steps, selected, onPick }) {
    box.classList.add("lucy-structure"); box.setAttribute("role", "img"); box.setAttribute("aria-label", "Structure"); box.replaceChildren();
    steps.forEach((step, i) => {
      const bar = node(onPick ? "button" : "span", (step.dashed ? "is-dashed" : "") + (i === selected ? " is-selected" : ""));
      Object.assign(bar.style, structureBarStyle(step.span, step.level, step.color));
      if (step.label) bar.title = step.label;
      Object.assign(bar.appendChild(node("span")).style, structureWashStyle(step.color));
      if (onPick) { bar.type = "button"; bar.addEventListener("click", () => onPick(i)); }
      box.append(bar);
    });
  }

  // an upright bar of parts, stacked from the foot. It takes its box's height, so it also fills a day's tile.
  function stack(box, { segments, fill = 1 }) {
    box.classList.add("lucy-stack"); box.setAttribute("role", "img"); box.replaceChildren();
    const clip = box.appendChild(node("span")), slots = segments.map((seg) => { const slot = clip.appendChild(node("i")); slot.style.background = seg.color; return slot; });
    const size = () => {
      const px = stackSlotHeights(segments.map((s) => s.value), fill, box.clientHeight, lucyChart.stack.gap);
      slots.forEach((slot, i) => { slot.style.height = px[i] + "px"; slot.style.marginBottom = segments[i].value > 0 && segments.slice(i + 1).some((s) => s.value > 0) ? lucyChart.stack.gap + "px" : "0"; });
    };
    new ResizeObserver(size).observe(box); size();
  }

  // a day's ring on a phone: its parts as bands, clockwise from the top
  function dayRing(segments, fill) {
    const R = lucyChart.dayRing, mid = R.box / 2, live = (segments || []).filter((s) => s.value > 0).reverse();
    const ring = svg("svg", { viewBox: `0 0 ${R.box} ${R.box}`, width: R.box, height: R.box, "aria-hidden": "true" });
    svg("circle", { class: "is-track", cx: mid, cy: mid, r: R.r, "stroke-width": R.w }, ring);
    ringBandSpans(live.map((s) => s.value), { r: R.r, gap: R.gap, fill }).forEach(({ a0, a1 }, i) => {
      if (a1 - a0 <= R.minSpan) return;
      if (a1 - a0 >= FULL_TURN) svg("circle", { cx: mid, cy: mid, r: R.r, fill: "none", stroke: live[i].color, "stroke-width": R.w }, ring);
      else svg("path", { d: arcBandPath(mid, mid, R.r, R.w, a0, a1, R.c), fill: live[i].color }, ring);
    });
    return ring;
  }
  // a week as days: on a phone a ring per day under its weekday's letter, on a desktop a tile per day
  function days(box, { days: list, selected, onPick }) {
    const state = { selected };
    const draw = () => {
      box.replaceChildren();
      const desktop = lucyOnDesktop(box), row = desktop ? box.appendChild(node("div", "lucy-day-tiles")).appendChild(node("div")) : box.appendChild(node("div", "lucy-days"));
      // a desktop's strip shows a week and, where it is wide enough for more tiles, the days after it; a phone's shows the week
      state.count = desktop ? dayStripCount(box.clientWidth, list.length) : Math.min(list.length, DAY_STRIP_MEASURE.least);
      list.slice(0, state.count).forEach((day, i) => {
        // a day that can be picked is a button; one that cannot (no onPick, or `off`) is no button at all: nothing is greyed out
        const el = node(onPick && !day.off ? "button" : "div", desktop ? "lucy-day-tile" + (day.muted ? " is-muted" : "") : "lucy-day");
        if (el.tagName === "BUTTON") { el.type = "button"; el.setAttribute("aria-pressed", String(i === state.selected)); el.setAttribute("aria-label", day.dow + " " + (day.date == null ? "" : day.date)); }
        if (day.today) el.setAttribute("aria-current", "date");
        if (desktop) {
          const head = el.appendChild(node("span")); head.append(node("span", "", day.dow), node("span", "", day.date));
          stack(el.appendChild(node("span")).appendChild(node("span")), { segments: day.segments || [], fill: day.fill == null ? 1 : day.fill });
          el.append(node("span", "", day.value == null ? "" : day.value));
          if (day.icons && day.icons.length) { const row = el.appendChild(node("span", "lucy-glyphs")); for (const g of day.icons) { const chip = row.appendChild(node("span", "lucy-glyph" + (i === state.selected ? " is-on" : ""))), s = svg("svg", { class: "lucy-icon", viewBox: "0 0 256 256", "aria-hidden": "true" }, chip); svg("path", { d: g.d || g }, s); } }
          el.append(node("span", "", day.label == null ? "" : day.label));
        } else el.append(node("span", "", String(day.dow).charAt(0)), dayRing(day.segments, day.fill == null ? 1 : day.fill));
        if (onPick && !day.off) el.addEventListener("click", () => { state.selected = i; draw(); onPick(i); });
        row.append(el);
      });
    };
    matchMedia("(min-width: 768px)").addEventListener("change", draw); draw();
    new ResizeObserver(() => { if (lucyOnDesktop(box) && dayStripCount(box.clientWidth, list.length) !== state.count) draw(); }).observe(box);
  }

  // a month to pick a day from. Dates are Date objects; `onPick` gets the day that was pressed.
  function calendar(box, { value, month, min, max, locale, weekStartsOn = 1, onPick }) {
    const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()), same = (a, b) => a && b && day(a).getTime() === day(b).getTime();
    const state = { value: value || null, month: day(month || value || new Date()) }, today = new Date();
    const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }), letter = new Intl.DateTimeFormat(locale, { weekday: "narrow" }), name = new Intl.DateTimeFormat(locale, { weekday: "long", month: "short", day: "numeric", year: "numeric" });
    const start = ((weekStartsOn % 7) + 7) % 7;
    const draw = () => {
      box.classList.add("lucy-calendar"); box.replaceChildren();
      const y = state.month.getFullYear(), m = state.month.getMonth(), head = box.appendChild(node("div", "lucy-stepper is-wide"));
      head.setAttribute("role", "group");
      const step = (by, iconName, label) => { const b = node("button"); b.type = "button"; b.setAttribute("aria-label", label); b.append(icon(iconName)); b.addEventListener("click", () => { state.month = new Date(y, m + by, 1); draw(); }); return b; };
      head.append(step(-1, "CaretLeft", "Previous month"), node("i"), node("span", "", title.format(state.month)), node("i"), step(1, "CaretRight", "Next month"));
      const week = box.appendChild(node("div", "lucy-calendar-weekdays")); week.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 7; i++) week.append(node("span", "", letter.format(new Date(2024, 0, 7 + ((start + i) % 7)))));
      const grid = box.appendChild(node("div", "lucy-calendar-grid")), lead = (new Date(y, m, 1).getDay() - start + 7) % 7, count = new Date(y, m + 1, 0).getDate();
      let row;
      for (let cell = 0; cell < lead + count; cell++) {
        if (cell % 7 === 0) row = grid.appendChild(node("div"));
        if (cell < lead) { row.append(node("span")); continue; }
        const date = new Date(y, m, cell - lead + 1), b = node("button", "lucy-calendar-day");
        b.type = "button"; b.disabled = (min && date < day(min)) || (max && date > day(max)) || false;
        b.setAttribute("aria-label", name.format(date)); b.setAttribute("aria-pressed", String(!!same(date, state.value)));
        if (same(date, today)) b.setAttribute("aria-current", "date");
        b.append(node("span", "", date.getDate()));
        b.addEventListener("click", () => { state.value = date; draw(); if (onPick) onPick(date); });
        row.append(b);
      }
    };
    draw();
  }

  // a sheet or a dialog: showModal, and a press on the ground beside it or on its lucy-close closes it
  function dialog(el) {
    if (!el.dataset.lucyBound) {
      el.dataset.lucyBound = "1";
      el.addEventListener("click", (e) => { if (e.target === el || e.target.closest(".lucy-close")) el.close(); });
    }
    el.showModal();
    return el;
  }

  // a choice from a list: the button opens its menu, a pick or a press elsewhere closes it. On a phone the
  // menu comes as a sheet from the foot.
  function dropdown(root, { onPick } = {}) {
    const button = root.querySelector(".lucy-select"), menu = root.querySelector(".lucy-menu");
    let sheet = null;
    menu.hidden = true; button.setAttribute("aria-haspopup", "menu"); button.setAttribute("aria-expanded", "false");
    const close = () => { button.setAttribute("aria-expanded", "false"); if (sheet) { sheet.close(); root.append(menu); sheet.remove(); sheet = null; } menu.hidden = true; };
    const open = () => {
      button.setAttribute("aria-expanded", "true"); menu.hidden = false;
      if (lucyOnDesktop(root)) return;
      sheet = document.body.appendChild(node("dialog", "lucy-dialog"));
      sheet.append(node("header"), node("div"));
      sheet.lastChild.append(menu);
      sheet.addEventListener("close", close);
      // the sheet takes the focus itself: a press that opens it marks no row as focused
      sheet.tabIndex = -1;
      dialog(sheet); sheet.focus();
    };
    button.addEventListener("click", () => (button.getAttribute("aria-expanded") === "true" ? close() : open()));
    menu.addEventListener("click", (e) => {
      const item = e.target.closest("button, a");
      if (!item || item.disabled) return;
      if (onPick) onPick(item);
      close();
    });
    document.addEventListener("pointerdown", (e) => { if (!sheet && !root.contains(e.target)) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet) close(); });
  }

  // the short word after something was done. `kind`: "info" (as it comes), "good", "watch", "stop".
  const TOAST_ICONS = { info: "Sparkle", good: "CheckCircle", watch: "Warning", stop: "WarningCircle" };
  function toast(text, { kind = "info", action, onAction, duration = 4000, small = false } = {}) {
    const stand = document.querySelector(".lucy-toasts") || document.body.appendChild(node("div", "lucy-toasts"));
    const el = node("div", "lucy-toast" + (kind === "info" ? "" : " is-" + kind) + (small ? " is-s" : ""));
    el.setAttribute("role", "status");
    el.append(icon(TOAST_ICONS[kind] || TOAST_ICONS.info), node("span", "", text));
    const leave = () => { el.classList.add("is-leaving"); setTimeout(() => el.remove(), 200); };
    if (action) { const b = node("button", "lucy-button is-s", action); b.type = "button"; b.addEventListener("click", () => { if (onAction) onAction(); leave(); }); el.append(b); }
    stand.append(el);
    if (duration) setTimeout(leave, duration);
    return el;
  }

  return { structure, stack, days, calendar, dialog, dropdown, toast };
})();

// ---------- lucyPart.heat ----------
// Rows of fields, a field a week: who did how much of a plan, week by week. A share at or over `from` is the
// quiet ground. Under it the field takes colour and strength together, from Rise over Warm to full Rush at
// `to` and under. A week with nothing counted is the field's contour alone.
//
//   columns   the weeks' labels, oldest first
//   rows      [{ name, values, tips?, sum?, bad? }]: values: a share per week (1 is the whole plan), null where
//             nothing was counted. tips: what a field says under the pointer. sum: a figure at the row's end
//             (the last four weeks), bad: true where that figure is in Rush
//   from, to  the shares between which the colour runs (0.8 and 0.4 as they come)
//   low, high the names of the legend's two ends ("40 % and under", "80 % and over")
//   none      the legend's name for a week with nothing counted. sum: the head over the rows' figures ("4 wk")
// The part draws its own card, with the table's insets: give it a plain box, not a card.
(() => {
  const node = (name, cls, text) => { const n = document.createElement(name); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const HUES = ["var(--c-rise)", "var(--c-warm)", "var(--c-rush)"];
  // colour and strength rise together: t from 0 (the ground) to 1 (full Rush)
  const ink = (t) => { const u = t * (HUES.length - 1), i = Math.min(HUES.length - 2, Math.floor(u)); return `color-mix(in srgb, color-mix(in srgb, ${HUES[i + 1]} ${((u - i) * 100).toFixed(1)}%, ${HUES[i]}) ${(t * 100).toFixed(1)}%, var(--heat-ground))`; };
  lucyPart.heat = (box, { columns, rows, from = 0.8, to = 0.4, low, high, none = "Nothing counted", sum }) => {
    const grid = node("div", "lucy-heat"), head = node("div", "lucy-heat-line is-head"), labels = node("div", "lucy-heat-fields");
    grid.style.setProperty("--heat-n", columns.length);
    head.setAttribute("aria-hidden", "true");
    for (const c of columns) labels.append(node("span", "lucy-chart-label", c));
    head.append(node("span"), labels, node("span", "lucy-chart-label", sum || ""));
    grid.append(head);
    for (const r of rows) {
      const line = node("div", "lucy-heat-line"), fields = node("div", "lucy-heat-fields");
      // a field per column, whatever the row holds: a week the row has no value for is a week with nothing counted
      const values = columns.map((_, i) => (r.values[i] == null ? null : r.values[i]));
      fields.setAttribute("role", "img"); fields.setAttribute("aria-label", `${r.name}: ${values.map((v, i) => `${columns[i]} ${v == null ? none : Math.round(v * 100) + " %"}`).join(", ")}`);
      values.forEach((v, i) => {
        const f = node("i", v == null ? "is-none" : "");
        if (v != null && v < from) f.style.setProperty("--ink", ink(Math.max(0, Math.min(1, (from - v) / (from - to)))));
        if (r.tips && r.tips[i]) f.dataset.tip = JSON.stringify([[columns[i], r.tips[i]]]);
        fields.append(f);
      });
      line.append(node("span", "lucy-heat-name", r.name), fields, node("span", "lucy-heat-sum" + (r.bad ? " is-bad" : ""), r.sum == null ? "" : r.sum));
      grid.append(line);
    }
    const key = node("div", "lucy-legend"), ends = node("span"), ramp = node("i", "lucy-heat-ramp"), empty = node("span"), blank = node("i", "lucy-heat-none");
    ramp.style.background = `linear-gradient(to left, ${Array.from({ length: 9 }, (_, k) => ink(k / 8)).join(", ")})`;
    ends.append(low, ramp, high); empty.append(blank, none); key.append(ends, empty);
    const card = node("div", "lucy-card lucy-heat-card"); card.append(grid, key);
    box.classList.add("lucy-heat-box"); box.replaceChildren(card);
    // The labels over the columns never touch: from the last one back, a label that would reach the one kept
    // after it is left out.
    const thin = () => {
      const names = [...labels.children]; let left = Infinity;
      for (const n of names) n.style.visibility = "";
      // a label's words, not its field: the words are wider than a narrow field
      const words = (n) => { const range = document.createRange(); range.selectNodeContents(n); return range.getBoundingClientRect(); };
      for (let k = names.length - 1; k >= 0; k--) { const r = words(names[k]); if (!r.width) continue; if (r.right + 4 > left) names[k].style.visibility = "hidden"; else left = r.left; }
    };
    const host = lucyHost(box);
    lucyTips(box, host.signal);
    requestAnimationFrame(() => { if (host.alive) thin(); }); host.after(document.fonts.ready, thin);
    host.watch(thin);
  };
})();

// ---------- lucyDraw.glyph, lucyPart.session, lucyPart.places ----------
// The glyph in a picture's place (the library's Empty Glyph Mark): a Phosphor Fill path pressed into its
// ground. `lucyGlyph` holds a sport's glyph each (ride, run, swim, walk, hike, strength, golf, rest).
//   lucyDraw.glyph(name or path, { size = 64 })     the svg
//
// A session as Lucy's card. Its upper part is never left out: the structure where the session has steps, a
// picture where one is given, else the sport's glyph.
//   lucyPart.session({ title, line?, chips?: [node], steps?, picture?, sport = "ride", status?, struck? })     the card
//   steps    [{ span, level, color, label? }], as lucyPart.structure takes them
//   status   a chip. On a phone it stands on the picture. On a desktop it stands at the end of the heading over
//            the card, as in Lucy's cards: the returned card has `state`, the chip to put there (never into
//            the chips' row, which holds the session's facts only)
//
// The pages of a view from one list: a sidebar on a desktop, a bottom bar on a phone. A bar holds five places
// at most. With more pages the first four stand in the bar and the fifth place is "More", which opens the
// others as a list from the foot; it is the current place while one of them is open.
//   lucyPart.places({ side, bar, pages: [{ key, name, icon, count? }], current?, onGo, more = "More" })     { go(key) }
//   side, bar   the `lucy-side-rows` and the `lucy-bottom-bar` of the page
//   icon        (where) => an icon's node, where is "side" or "bar"
//   onGo(key)   draws the page; the part marks the current place in both
//   The part keeps the address ("#key"): a step to another page is a step in the browser's history, so Back
//   and Forward lead through the pages. Without `current` it starts on the page the address names.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const svg = (name, attrs, parent) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.append(n); return n; };
  const node = (name, cls, text) => { const n = document.createElement(name); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const lucyGlyph = {"ride": "M54.46,164.71,82.33,126.5a48,48,0,1,1-12.92-9.44L41.54,155.29a8,8,0,1,0,12.92,9.42ZM208,112a47.81,47.81,0,0,0-16.93,3.09L214.91,156A8,8,0,1,1,201.09,164l-23.83-40.86A48,48,0,1,0,208,112ZM165.93,72H192a8,8,0,0,1,8,8,8,8,0,0,0,16,0,24,24,0,0,0-24-24H152a8,8,0,0,0-6.91,12l11.65,20H99.26L82.91,60A8,8,0,0,0,76,56H48a8,8,0,0,0,0,16H71.41L85.12,95.51,69.41,117.06a47.87,47.87,0,0,1,12.92,9.44l11.59-15.9L125.09,164A8,8,0,1,0,138.91,156l-30.32-52h57.48l11.19,19.17a48.11,48.11,0,0,1,13.81-8.08Z", "run": "M120,56a32,32,0,1,1,32,32A32,32,0,0,1,120,56Zm103.28,74.08a8,8,0,0,0-10.6-4c-.25.12-26.71,10.72-72.18-20.19-52.29-35.54-88-7.77-89.51-6.57a8,8,0,1,0,10,12.48c.26-.21,25.12-19.5,64.07,3.27-4.25,13.35-12.76,31.82-25.25,47-18.56,22.48-41.11,32.56-67,30A8,8,0,0,0,31.2,208a92.29,92.29,0,0,0,9.34.47c27.38,0,52-12.38,71.63-36.18.57-.69,1.14-1.4,1.69-2.1C133.31,175.29,168,190.3,168,232a8,8,0,0,0,16,0c0-24.65-10.08-45.35-29.15-59.86a104.29,104.29,0,0,0-31.31-15.81A169.31,169.31,0,0,0,139,124c26.14,16.09,46.84,20,60.69,20,12.18,0,19.06-3,19.67-3.28A8,8,0,0,0,223.28,130.08Z", "swim": "M144,72a32,32,0,1,1,32,32A32,32,0,0,1,144,72Zm66.89,112.19c-31.83,26.39-53.72,14.51-79.07.74-26.61-14.44-56.76-30.81-96.93,2.49a8,8,0,1,0,10.22,12.31c31.83-26.39,53.72-14.5,79.07-.74,15.11,8.2,31.35,17,49.93,17,14.14,0,29.64-5.11,47-19.5a8,8,0,0,0-10.22-12.32Zm-176-36.76a8,8,0,1,0,10.22,12.31c31.83-26.38,53.72-14.5,79.07-.74,15.11,8.2,31.35,17,49.93,17,14.14,0,29.64-5.11,47-19.5a8,8,0,1,0-10.22-12.31,75.79,75.79,0,0,1-19.28,12.06l-53.84-53.82A103.34,103.34,0,0,0,64.24,72H40a8,8,0,0,0,0,16H64.24a87.66,87.66,0,0,1,41.88,10.56L76.49,128.17C63.82,129.36,50.07,134.84,34.89,147.42Z", "walk": "M120,48a32,32,0,1,1,32,32A32,32,0,0,1,120,48Zm88,88c-28.64,0-41.81-13.3-55.75-27.37-3.53-3.57-7.18-7.26-11-10.58-37-32.14-96.22,22.73-98.72,25.08a8,8,0,0,0,10.95,11.66A163.88,163.88,0,0,1,84,113c13.78-7.38,25.39-10.23,34.7-8.58L64.66,228.81a8,8,0,0,0,4.15,10.52A7.84,7.84,0,0,0,72,240a8,8,0,0,0,7.34-4.81l33.59-77.27L144,180.12V232a8,8,0,0,0,16,0V176a8,8,0,0,0-3.35-6.51l-37.2-26.57L132.88,112c2.64,2.44,5.26,5.07,8,7.84C155.05,134.19,172.69,152,208,152a8,8,0,0,0,0-16Z", "hike": "M120,48a32,32,0,1,1,32,32A32,32,0,0,1,120,48Zm72,88c-23.37,0-28.92-8.56-36.6-20.4-3.65-5.64-7.79-12-14.16-17.55a40.92,40.92,0,0,0-8-5.47,8,8,0,0,0-11,3.92L64.66,228.81a8,8,0,0,0,4.15,10.52A7.84,7.84,0,0,0,72,240a8,8,0,0,0,7.34-4.81l33.59-77.27L144,180.12V232a8,8,0,0,0,16,0V176a8,8,0,0,0-3.35-6.51l-37.2-26.57,13.4-30.81c3.57,3.62,6.28,7.8,9.13,12.19,7.67,11.84,16.27,25.11,42,27.36V232a8,8,0,0,0,16,0V144A8,8,0,0,0,192,136ZM72,152a8,8,0,0,0,7.36-4.85l24-56a8,8,0,0,0-4.2-10.5l-28-12a8,8,0,0,0-10.5,4.2l-24,56a8,8,0,0,0,4.2,10.5l28,12A8,8,0,0,0,72,152Z", "strength": "M200,64V192a16,16,0,0,1-16,16H168a16,16,0,0,1-16-16V136H104v56a16,16,0,0,1-16,16H72a16,16,0,0,1-16-16V64A16,16,0,0,1,72,48H88a16,16,0,0,1,16,16v56h48V64a16,16,0,0,1,16-16h16A16,16,0,0,1,200,64ZM36,72H32A16,16,0,0,0,16,88v32H8.27A8.18,8.18,0,0,0,0,127.47,8,8,0,0,0,8,136h8v32a16,16,0,0,0,16,16h4a4,4,0,0,0,4-4V76A4,4,0,0,0,36,72Zm220,55.47a8.18,8.18,0,0,0-8.25-7.47H240V88a16,16,0,0,0-16-16h-4a4,4,0,0,0-4,4V180a4,4,0,0,0,4,4h4a16,16,0,0,0,16-16V136h8A8,8,0,0,0,256,127.47Z", "golf": "M175.47,197.14a8,8,0,0,1-4.61,10.33A125.91,125.91,0,0,1,136,215.68V248a8,8,0,0,1-16,0V215.68a125.91,125.91,0,0,1-34.86-8.21,8,8,0,1,1,5.72-14.94C104,197.56,116.15,200,128,200s24-2.44,37.14-7.47A8,8,0,0,1,175.47,197.14ZM216,96A88,88,0,1,1,128,8,88.1,88.1,0,0,1,216,96Zm-72,36a12,12,0,1,0-12,12A12,12,0,0,0,144,132Zm32-32a12,12,0,1,0-12,12A12,12,0,0,0,176,100Z", "rest": "M208,80H32a8,8,0,0,0-8,8v48a96.3,96.3,0,0,0,32.54,72H32a8,8,0,0,0,0,16H208a8,8,0,0,0,0-16H183.46a96.59,96.59,0,0,0,27-40.09A40,40,0,0,0,248,128v-8A40,40,0,0,0,208,80Zm24,48a24,24,0,0,1-17.2,23,95.78,95.78,0,0,0,1.2-15V97.38A24,24,0,0,1,232,120ZM112,56V24a8,8,0,0,1,16,0V56a8,8,0,0,1-16,0Zm32,0V24a8,8,0,0,1,16,0V56a8,8,0,0,1-16,0ZM80,56V24a8,8,0,0,1,16,0V56a8,8,0,0,1-16,0Z"};
  const MORE = "M138,128a10,10,0,1,1-10-10A10,10,0,0,1,138,128ZM60,118a10,10,0,1,0,10,10A10,10,0,0,0,60,118Zm136,0a10,10,0,1,0,10,10A10,10,0,0,0,196,118Z";
  window.lucyGlyph = lucyGlyph;

  let glyphs = 0;
  function glyph(d, { size = 64 } = {}) {
    const id = "lucyglyph" + ++glyphs, s = svg("svg", { class: "lucy-glyph-mark", viewBox: "0 0 256 256", width: size, height: size, "aria-hidden": "true" }), defs = svg("defs", {}, s);
    for (const [k, top, foot] of [["f", "--phg-f0", "--phg-f1"], ["s", "--phg-s0", "--phg-s1"]]) {
      const fade = svg("linearGradient", { id: id + k, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      svg("stop", { offset: 0, style: `stop-color: var(${top})` }, fade); svg("stop", { offset: 1, style: `stop-color: var(${foot})` }, fade);
    }
    // the shade inside the shape, from its top
    const f = svg("filter", { id: id + "i", x: "-25%", y: "-25%", width: "150%", height: "150%" }, defs);
    svg("feFuncA", { type: "table", tableValues: "1 0" }, svg("feComponentTransfer", { in: "SourceAlpha" }, f));
    svg("feGaussianBlur", { stdDeviation: 4 }, f); svg("feOffset", { dy: 5, result: "o" }, f);
    svg("feFlood", { style: "flood-color: var(--phg-shade)" }, f); svg("feComposite", { in2: "o", operator: "in" }, f); svg("feComposite", { in2: "SourceAlpha", operator: "in", result: "s" }, f);
    const merge = svg("feMerge", {}, f); svg("feMergeNode", { in: "SourceGraphic" }, merge); svg("feMergeNode", { in: "s" }, merge);
    svg("path", { d: lucyGlyph[d] || d, filter: `url(#${id}i)`, "vector-effect": "non-scaling-stroke", "stroke-linejoin": "round", style: `fill: url(#${id}f); stroke: url(#${id}s); stroke-width: 1` }, s);
    return s;
  }
  lucyDraw.glyph = glyph;

  // A session's steps as Lucy's Structure List: a card per part, a row per step, and the open step's facts in
  // place under its row. One step is open at a time. On a phone a step opens in a sheet from the foot.
  //   lucyPart.steps(box, { parts, open?, cap? })
  //   parts   [{ steps: [{ name, zone?: { level, color, label? }, target?, value, note?, facts?: [[label, value]] }] }]
  //           a part is one step, or the steps that go round together
  //   open    the index of the step that is open at first (counted over all parts)
  //   cap     false shows every part; as it comes, more than five parts show the first four and "Show All (7)"
  lucyPart.steps = (box, { parts, open = null, cap = true }) => {
    const MOST = 5, KEEP = 4, caret = () => { const s = svg("svg", { class: "lucy-icon", viewBox: "0 0 256 256", "aria-hidden": "true" }); svg("path", { d: lucyIcon.CaretDown }, s); return s; };
    const state = { open, all: false };
    const facts = (step) => {
      const f = node("div", "lucy-step-facts"); f.setAttribute("role", "region"); f.setAttribute("aria-label", step.name);
      if (step.note) f.append(node("p", "", step.note));
      const grid = f.appendChild(node("div"));
      for (const [label, value] of step.facts || []) { const one = grid.appendChild(node("div")); one.append(node("span", "", label), node("b", "", value)); }
      return f;
    };
    // a phone: the step in a sheet, its facts as rows of one line
    const sheet = (step) => {
      const d = document.body.appendChild(node("dialog", "lucy-dialog")), head = node("header"), body = node("div"), list = node("div", "lucy-list");
      head.append(node("h2", "", step.name));
      if (step.note) body.append(node("p", "lucy-text", step.note));
      for (const [label, value] of [...(step.target ? [[step.value, step.target]] : []), ...(step.facts || [])]) { const r = list.appendChild(node("div", "lucy-row")), w = r.appendChild(node("span", "lucy-row-body")); w.append(node("span", "", label)); r.append(node("span", "lucy-row-value", value)); }
      body.append(list); d.append(head, body);
      d.addEventListener("close", () => d.remove());
      d.tabIndex = -1; lucyPart.dialog(d); d.focus();
    };
    const draw = () => {
      const desktop = lucyOnDesktop(box), long = cap && desktop && parts.length > MOST, shown = long && !state.all ? parts.slice(0, KEEP) : parts;
      box.classList.add("lucy-steps"); box.replaceChildren();
      let n = 0;
      for (const part of shown) {
        const card = box.appendChild(node("div"));
        for (const step of part.steps) {
          const at = n++, isOpen = desktop && state.open === at, wrap = card.appendChild(node("div")), row = wrap.appendChild(node("button", "lucy-step")), words = row.appendChild(node("span")), line = node("span");
          row.type = "button"; if (desktop) row.setAttribute("aria-expanded", String(isOpen));
          words.append(node("b", "", step.name), line);
          if (step.zone) { const z = line.appendChild(node("span", "lucy-zone")); z.style.setProperty("--series", step.zone.color); if (step.zone.label) { z.setAttribute("role", "img"); z.setAttribute("aria-label", step.zone.label); } for (let k = 1; k <= 6; k++) z.append(node("i", k <= step.zone.level ? "is-lit" : "")); }
          if (step.target) line.append(node("span", "", step.target));
          row.append(node("span", "", step.value), caret());
          row.addEventListener("click", () => { if (!lucyOnDesktop(box)) { sheet(step); return; } state.open = isOpen ? null : at; draw(); box.querySelectorAll(".lucy-step")[at]?.focus({ preventScroll: true }); });
          if (isOpen) wrap.append(facts(step));
        }
      }
      if (long) {
        const card = box.appendChild(node("div")), more = card.appendChild(node("button", "lucy-steps-more")); more.type = "button"; more.setAttribute("aria-expanded", String(state.all));
        more.append(node("span", "", state.all ? "Show Less" : `Show All (${parts.length})`), caret());
        more.addEventListener("click", () => { state.all = !state.all; draw(); });
      }
    };
    draw();
  };

  // Lucy's lockup, in the text's colour: the name of a view in its sidebar and in a phone page's head.
  //   lucyPart.logo({ height = 24 })     the svg
  lucyPart.logo = ({ height = 24 } = {}) => {
    const [, , w, h] = lucyLogo.viewBox.split(" ").map(Number), s = svg("svg", { class: "lucy-logo", viewBox: lucyLogo.viewBox, width: Math.round((height * w) / h), height, role: "img", "aria-label": "Lucy", fill: "currentColor" });
    lucyLogo.paths.forEach((d, i) => svg("path", i === 1 ? { d, transform: `translate(${lucyLogo.wordX} 0)` } : { d }, s)); // the word stands lucyLogo.wordX after its place in the master
    return s;
  };

  lucyPart.session = ({ title, line, chips = [], steps, picture, sport = "ride", status, struck = false }) => {
    const card = node("article", "lucy-session" + (struck ? " is-struck" : "")), media = card.appendChild(node("div", "lucy-session-media"));
    if (steps && steps.length) { const box = media.appendChild(node("div")); box.style.cssText = "width:100%;height:100%"; lucyPart.structure(box, { steps }); }
    else media.append(picture || glyph(sport));
    if (status) media.appendChild(node("div", "lucy-session-status")).append(status);
    const body = card.appendChild(node("div", "lucy-session-body")), head = body.appendChild(node("div"));
    head.append(node("h3", "", title)); // the title stands alone on its line
    body.append(node("p", "", line || ""));
    const row = body.appendChild(node("div", "lucy-chips is-facts"));
    row.append(...chips.filter(Boolean));
    // The status has one place per device, as in Lucy's cards: on a phone on the picture (above), on a desktop
    // at the end of the heading over the card. `card.state` is the chip for that heading's end.
    card.state = null;
    if (status) { card.state = status.cloneNode(true); card.state.classList.add("lucy-session-state"); for (const el of [card.state, ...card.state.querySelectorAll("[id]")]) el.removeAttribute("id"); }
    return card;
  };

  // The Score Card of Lucy's Athlete Signature: a score with its name, the chip that says how it moved, and
  // ten small bars beside it (where it came from, where it is now, where it should go).
  //   lucyPart.score({ label, value, unit?, color, moved?, better = "up", bars?, now = 8 })     the card
  //   bars   ten heights from 0 to 1, the oldest first; `now` is the index of the bar of today (the bars
  //          before it are the way here, the ones after it what is ahead, as the goal)
  //   moved  how far the score moved, with its sign: drawn as the chip of a change
  lucyPart.score = ({ label, value, unit, color, moved, better = "up", bars, now = 8 }) => {
    const card = node("div", "lucy-score-card"), left = card.appendChild(node("div")), right = card.appendChild(node("div"));
    if (color) card.style.setProperty("--series", color);
    left.appendChild(node("div")).append(node("span", "", label));
    const figure = left.appendChild(node("div")); figure.append(value == null ? "\u2013" : String(value)); if (unit && value != null) figure.append(node("small", "", unit));
    const top = right.appendChild(node("div"));
    // the chip says the change in the value's unit: no column head says it here, and a bare figure is no fact
    if (moved != null) top.append(lucyPart.change(moved, { better, unit }));
    // the bars' row is always there, so the chip stands at the same place in every card
    const row = right.appendChild(node("div", "lucy-score-bars")); row.setAttribute("aria-hidden", "true");
    if (bars && bars.length) {
      bars.forEach((h, i) => { const bar = row.appendChild(node("i", h == null ? "" : i < now ? "is-past" : i === now ? "is-now" : "")); if (h == null) bar.style.visibility = "hidden"; else bar.style.height = Math.max(2, Math.round(Math.max(0, Math.min(1, h)) * 24)) + "px"; });
    }
    return card;
  };

  // How many days a row of days shows in a box: as many tiles of at most 120px as fill its width (8px between
  // them), ten at most; seven on a phone, where the days are rings. It follows the width: `onCount` is
  // called with the new number whenever the box's width asks for another, so the row is drawn again.
  //   lucyPart.dayCount(box, onCount?)     the number for now
  lucyPart.dayCount = (box, onCount) => {
    const count = () => { const wide = box.clientWidth; // under 566px the library draws the row in its compact form, which is made for a week: seven days there
      return !wide || wide < 566 || !lucyOnDesktop(box) ? DAY_STRIP_MEASURE.least : dayStripCount(wide, DAY_STRIP_MEASURE.most); };
    let now = count();
    if (onCount && typeof ResizeObserver === "function") {
      if (box.__lucyDays) box.__lucyDays.disconnect();
      box.__lucyDays = new ResizeObserver(() => requestAnimationFrame(() => { const next = count(); if (next !== now) { now = next; onCount(next); } }));
      box.__lucyDays.observe(box);
    }
    return now;
  };

  lucyPart.places = ({ side, bar, pages, current, onGo, more = "More" }) => {
    if (bar.__lucyEnd) bar.__lucyEnd(); // an open "More" of the navigation that was here closes with it
    if (!pages || !pages.length) { side.replaceChildren(); bar.replaceChildren(); return { go() {}, current: null }; }
    const MAX = 5, shown = pages.length > MAX ? pages.slice(0, MAX - 1) : pages, rest = pages.slice(shown.length);
    let now = null, sheet = null;
    // a place is a link to "#key": the address says the page, so Back and Forward lead through the pages
    const link = (cls, p, where) => { const a = node("a", cls); a.href = "#" + p.key; a.dataset.place = p.key; a.append(p.icon(where), node("span", "", p.name)); if (where === "side" && p.count != null) a.append(node("small", "", String(p.count))); a.addEventListener("click", (e) => { e.preventDefault(); go(p.key); }); return a; };
    const known = (key) => pages.some((p) => p.key === key), said = () => decodeURIComponent(location.hash.slice(1));
    const dots = () => { const s = svg("svg", { class: "lucy-icon", viewBox: "0 0 256 256", "aria-hidden": "true" }); svg("path", { d: MORE }, s); return s; };
    side.replaceChildren(...pages.map((p) => link("lucy-side-row", p, "side")));
    bar.replaceChildren(...shown.map((p) => link("", p, "bar")));
    bar.style.setProperty("--places", shown.length + (rest.length ? 1 : 0));
    let moreButton = null;
    if (rest.length) {
      moreButton = bar.appendChild(node("button")); moreButton.type = "button"; moreButton.append(dots(), node("span", "", more));
      moreButton.setAttribute("aria-haspopup", "menu");
      moreButton.addEventListener("click", () => {
        sheet = document.body.appendChild(node("dialog", "lucy-dialog"));
        const menu = node("div", "lucy-menu"); menu.setAttribute("role", "menu");
        for (const p of rest) {
          const item = menu.appendChild(node("button")); item.type = "button"; item.setAttribute("role", "menuitem");
          item.append(p.icon("side"), node("span", "", p.name));
          if (p.key === now) { item.setAttribute("aria-current", "true"); const tick = svg("svg", { class: "lucy-icon", viewBox: "0 0 256 256", "aria-hidden": "true" }); svg("path", { d: lucyIcon.Check }, tick); item.append(tick); }
          item.addEventListener("click", () => { sheet.close(); go(p.key); });
        }
        sheet.append(node("header"), node("div")); sheet.firstChild.append(node("h2", "", more)); sheet.lastChild.append(menu);
        const mine = sheet;
        mine.addEventListener("close", () => { mine.remove(); if (sheet === mine) sheet = null; });
        // the sheet takes the focus itself: a press that opens it marks no row as focused
        sheet.tabIndex = -1;
        lucyPart.dialog(sheet); sheet.focus();
      });
    }
    function mark() {
      for (const a of [...side.children, ...bar.children]) { if (a.dataset.place === now) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
      if (moreButton) { if (rest.some((p) => p.key === now)) moreButton.setAttribute("aria-current", "page"); else moreButton.removeAttribute("aria-current"); }
    }
    function go(key) {
      if (!known(key)) key = pages[0].key;
      // a step from one page to another is a step in the browser's history; the first page takes the address it came with
      if (said() !== key) history[known(said()) ? "pushState" : "replaceState"](null, "", "#" + key);
      now = key; mark(); onGo(key);
    }
    const back = () => { const key = said(); if (known(key) && key !== now) { now = key; mark(); onGo(key); } };
    addEventListener("hashchange", back);
    now = known(current) ? current : known(said()) ? said() : pages[0].key; mark();
    bar.__lucyEnd = () => { if (sheet) sheet.close(); removeEventListener("hashchange", back); bar.__lucyEnd = null; };
    return { go, get current() { return now; } };
  };
})();
