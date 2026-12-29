// The table of Lucy's look, and the chip of a change. Load it after chart-shapes.js, chart-draw.js and
// parts.js; its look is in lucy.css.
//
//   lucyPart.table(box, { rows, columns, order?, sub?, figure?, select?, open?, first?, locale?, onForm?, steady? })
//   lucyPart.change(moved, { better?, unit?, text? })     the chip that says how a figure moved, as a table draws it
//
// ---------- lucyPart.table ----------
// A table of Lucy's look from a declaration: what a row is, and one kind per column. The part draws the
// table where it has room and the web app's list of rows where it has not (a phone, a narrow card). A head
// that is pressed orders the table, and what is secondary stands under the pointer.
//
//   lucyPart.table(box, { rows, columns, order?, sub?, figure?, select?, first?, locale?, steady? })
//     steady    true, or a name of your own where the page draws its parts anew with every pick, for a table whose rows stay and whose values change with a pick (a night, a ride): its
//               columns keep the widths of the first drawing, so nothing moves from pick to pick
//     rows      the records, one object each
//     columns   one entry a column: { key, head, unit?, kind, value, … }
//                 head: a short name. unit: the unit of its figures; the head says it in brackets ("HRV (ms)"),
//                 so a cell holds the value alone. value(row): what the cell says, null for nothing
//     order     { key, down? }: the column the table is ordered by at first
//     sub(row)  the line under a row's title in the list; without it, the row's words (its text and chip columns)
//     figure    the key of the column a list row says at its end; without it, the one the table is ordered by
//     select    { max?, picked?, onPick }: a box at the start of each row says it can be picked; the row is pressed to pick it, and pressed again to let it go. A picked
//               row has the library's selected look (in the list: a check at its end). max: how many may be
//               picked (a further one takes the place of the first). picked(row): true for a row that is
//               picked at the start. onPick(rows): called with the picked rows, in the order they were picked.
//               What is done with the picked rows is a button of the page ("Compare", "Pin"), never a dropdown
//     open      (row) => …: a press on a row opens it (its own page: an athlete, a ride), in the table and in the
//               list; with select, the row's box then picks it, and the row is no longer pressed to pick
//     first     (row) => true for a row that stands first whatever the order (a pinned one). It carries a pin
//               beside its name
//     onForm    (form) => …: called when the part changes between "table" and "list"
//   It returns { form, ordered, order(key, down) }: on a phone the list has no column heads, so the page puts
//   a dropdown at the end of the section's heading and calls order(key).
//
//   kind      what a column holds
//     day       value: a Date or a day ("2026-12-03"). The date in the tile, as the web app's rows have it;
//               month and year under the pointer. Where the rows span several months the tile says the
//               day and its month; the list, ordered by day, is parted by month instead
//     name      value: what the row is. long: true for a name that gives way when room is short
//     text      value: words. long: true as for a name. after(row): a figure at the cell's end
//     number    value: a figure. text(row): as it is written, or [value, against] ("34", "151")
//     share     value: the share of a target (1 is reached), drawn as a bar before its figure. text(row): as
//               for a number; without it the percent. bare: true for the bar alone. A share that is reached
//               is Cypress; tone(row) says the state of one that is not
//     change    value: a figure; moved(row): how far it moved, said in a chip with an arrow, Cypress for
//               better and Rush for worse. better: "up" (as it comes) or "down". line(row): its course as
//               numbers, drawn small before the figure, every row on one scale (span: the least range the
//               scale covers). bare: true for the line and the chip alone
//     range     value: a figure; range(row): [low, high] it is measured against, drawn as a dot on that range
//               before the figure. text(row): the words beside the mark, where they are not the value (the
//               range itself, in a column that is the range's: "Your Usual"). bare: true for the mark alone.
//               The mark has a status colour always: Cypress inside the range, Warm outside it, Rush far
//               outside; tone(row) says it where one side of the range is the good one
//     chip      value: a state or a kind in one or two words
//
//   every kind
//     tone(row)   "good" (Cypress), "bad" (Rush), "watch" (Warm) or "quiet" (it stands back). A chip also
//                 takes one of the library's nine colours ("sky"). Colour is meaning, never decoration.
//                 Text and figures are primary: never make a whole column quiet. Quiet is a single value
//                 that says nothing (a zero), what a value is measured against, and a missing value
//     tip(row)    [[label, value], …]: what is secondary, under the pointer
//     none(row)   { icon?, tip? }: why a cell has nothing to say (icon: the `d` of an icon's path)
//     by(row)     what the column is ordered by, where that is not its value
// One live part per host. Drawing a part into a box again ends the part that was there: its listeners, its
// observers and the draws it has put off. A part asks `lucyHost(box)` once and hangs everything on what it gets.
//   signal        for addEventListener(…, { signal })
//   alive         false once another part has taken the box
//   watch(fn)     calls fn in the next frame after the box changed its size
//   after(p, fn)  calls fn when the promise p is done, if the part is still alive
(() => {
  const NS = "http://www.w3.org/2000/svg", DASH = "–";
  const svg = (name, attrs, parent) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.append(n); return n; };
  const node = (name, cls, text) => { const n = document.createElement(name); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  // the four arrows the part draws itself; with the part they join lucyIcon in chart-shapes.js
  Object.assign(lucyIcon, {
    ArrowUp: "M205.66,117.66a8,8,0,0,1-11.32,0L136,59.31V216a8,8,0,0,1-16,0V59.31L61.66,117.66a8,8,0,0,1-11.32-11.32l72-72a8,8,0,0,1,11.32,0l72,72A8,8,0,0,1,205.66,117.66Z",
    ArrowDown: "M205.66,149.66l-72,72a8,8,0,0,1-11.32,0l-72-72a8,8,0,0,1,11.32-11.32L120,196.69V40a8,8,0,0,1,16,0V196.69l58.34-58.35a8,8,0,0,1,11.32,11.32Z",
    ArrowUpRight: "M200,64V168a8,8,0,0,1-16,0V83.31L69.66,197.66a8,8,0,0,1-11.32-11.32L172.69,72H88a8,8,0,0,1,0-16H192A8,8,0,0,1,200,64Z",
    Check: "M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z",
    PushPin: "M235.32,81.37,174.63,20.69a16,16,0,0,0-22.63,0L98.37,74.49c-10.66-3.34-35-7.37-60.4,13.14a16,16,0,0,0-1.29,23.78L85,159.71,42.34,202.34a8,8,0,0,0,11.32,11.32L96.29,171l48.29,48.29A16,16,0,0,0,155.9,224c.38,0,.75,0,1.13,0a15.93,15.93,0,0,0,11.64-6.33c19.64-26.1,17.75-47.32,13.19-60L235.33,104A16,16,0,0,0,235.32,81.37ZM224,92.69h0l-57.27,57.46a8,8,0,0,0-1.49,9.22c9.46,18.93-1.8,38.59-9.34,48.62L48,100.08c12.08-9.74,23.64-12.31,32.48-12.31A40.13,40.13,0,0,1,96.81,91a8,8,0,0,0,9.25-1.51L163.32,32,224,92.68Z",
    ArrowDownRight: "M200,88V192a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h84.69L58.34,69.66A8,8,0,0,1,69.66,58.34L184,172.69V88a8,8,0,0,1,16,0Z",
  });
  const icon = (d) => { const s = svg("svg", { class: "lucy-icon", viewBox: "0 0 256 256", "aria-hidden": "true" }); svg("path", { d: lucyIcon[d] || d }, s); return s; };

  // ---------- what the kinds share ----------
  const INK = { good: "var(--c-cypress)", bad: "var(--c-rush)", watch: "var(--c-warm)" };
  const CHIP = { good: "cypress", bad: "rush", watch: "warm", quiet: "muted" };
  const toneOf = (c, row) => (c.tone ? c.tone(row) : null) || null;
  const reached = (v) => Math.round(v * 100) >= 100; // it reads 100 % or more
  const share = (v) => Math.max(0, Math.min(100, v * 100)).toFixed(1) + "%";
  const asDate = (v) => (v instanceof Date ? v : new Date(String(v).length === 10 ? v + "T12:00:00" : v));
  // a value that is not there is a dash in its place, never a symbol: why it is missing stands under the pointer
  const nothing = () => node("span", "lucy-cell-none", DASH);
  // a figure as it is written: the value, and what it is measured against quiet after it
  const written = (c, row, v, plain = String(v)) => { const t = c.text ? c.text(row) : plain; return Array.isArray(t) ? [node("span", "", t[0]), t[1] == null ? null : node("span", "lucy-cell-against", "/ " + t[1])] : [node("span", "", t)]; };
  const spoken = (c, row, v, plain = String(v)) => { const t = c.text ? c.text(row) : plain, words = Array.isArray(t) ? (t[1] == null ? t[0] : `${t[0]} / ${t[1]}`) : t; return c.unit ? `${words} ${c.unit}` : words; };
  const percent = (v) => `${Math.round(v * 100)} %`;

  // ---------- the marks ----------
  // a mark stands in a slot of one width, so marks start on one edge down a column
  const slot = (mark) => { const s = node("span", "lucy-cell-mark"); if (mark) s.append(mark); return s; };
  const bar = (v, tone) => { const b = node("i", "lucy-progress is-open"); b.style.setProperty("--value", share(v)); b.style.setProperty("--series", INK[tone] || "var(--fg-secondary)"); return b; };
  // How a value stands against its range, where the column says no tone of its own: inside it is good
  // (Cypress), outside it is to watch (Warm), further outside than the range is wide it is bad (Rush). A
  // column where one side of the range is the good one says so with `tone`.
  const standing = (v, range) => { if (v == null || !range || range[0] == null || range[1] == null) return null; const [lo, hi] = range, wide = hi - lo || 1, out = v < lo ? lo - v : v > hi ? v - hi : 0; return !out ? "good" : out > wide ? "bad" : "watch"; };
  // The range takes the middle third of the track, so marks of different measures compare.
  function rangeMark(v, range, tone, c) {
    if (!range || range[0] == null || range[1] == null) return null;
    const [lo, hi] = range, wide = hi - lo || 1, m = node("span", "lucy-range"), unit = c.unit ? " " + c.unit : "";
    m.setAttribute("role", "img"); m.setAttribute("aria-label", `${v == null ? "No value" : v + unit}, range ${lo} to ${hi}${unit}`);
    m.style.setProperty("--series", INK[tone] || INK.good);
    if (v != null) { const d = node("i", "lucy-dot"); d.style.setProperty("--at", Math.max(4, Math.min(96, ((v - (lo - wide)) / (3 * wide)) * 100)).toFixed(1) + "%"); m.append(d); }
    return m;
  }
  // A course as a small line with the library's area fade under it. Every row has the scale of its column,
  // so a steep line is a big change; a shorter course ends where the others end.
  let fades = 0;
  function course(values, scale, color) {
    const all = values || [], f = all.filter((v) => v != null);
    if (f.length < 2) return null;
    const W = 64, H = 24, mid = (Math.min(...f) + Math.max(...f)) / 2;
    const x = (i) => ((scale.count - all.length + i) / Math.max(1, scale.count - 1)) * (W - 2) + 1, y = (v) => 2 + (1 - (v - (mid - scale.half)) / (2 * scale.half)) * (H - 4);
    const s = svg("svg", { class: "lucy-cell-line", width: W, height: H, role: "img", "aria-label": `From ${Math.round(f[0])} to ${Math.round(f[f.length - 1])}` });
    s.style.setProperty("--series", color || "var(--fg-secondary)");
    const id = "lucytablefade" + ++fades, fade = svg("linearGradient", { id, class: "lucy-chart-fade", x1: 0, x2: 0, y1: 0, y2: 1 }, svg("defs", {}, s));
    svg("stop", { offset: 0 }, fade); svg("stop", { offset: 1 }, fade);
    // the line stops where nothing was measured: a stretch per run of values
    const runs = [[]]; all.forEach((v, i) => { if (v != null) runs[runs.length - 1].push([x(i), y(v)]); else if (runs[runs.length - 1].length) runs.push([]); });
    for (const points of runs.filter((run) => run.length > 1)) {
      const d = roundedLinePath(points, 2);
      svg("path", { d: `${d} L${points[points.length - 1][0].toFixed(1)},${H} L${points[0][0].toFixed(1)},${H} Z`, fill: `url(#${id})` }, s);
      svg("path", { class: "lucy-chart-line", d }, s);
    }
    return s;
  }
  // how a figure moved: the library's small chip with an arrow, in the colour of the direction
  const direction = (c, m) => (!m ? null : m > 0 === (c.better !== "down") ? "good" : "bad");
  function move(c, row) {
    const m = c.moved ? c.moved(row) : null;
    if (m == null) return null;
    // as it is written: whole from 10 on, one decimal under it. What is written as 0 has not moved: no
    // arrow and no colour.
    const size = Math.abs(m), shown = size >= 10 || Number.isInteger(m) ? String(Math.round(size)) : size.toFixed(1), flat = Number(shown) === 0;
    const dir = flat ? null : direction(c, m), chip = node("span", "lucy-chip is-s" + (dir ? " is-" + CHIP[dir] : ""));
    if (!flat) chip.append(icon(m > 0 ? "ArrowUpRight" : "ArrowDownRight"));
    // outside a table the chip says a unit that is a sign ("12 %"): a bare figure there reads as a count. A
    // unit that is a word (TSB, W) stands beside the value already and would make the chip long: "6".
    const sign = c.movedUnit && !/\p{L}/u.test(c.movedUnit) ? " " + c.movedUnit : "";
    chip.append(node("span", "", c.movedText ? c.movedText(row) : shown.replace(/\.0$/, "") + sign));
    return chip;
  }
  // a day's tile: the day and its weekday, as the web app's rows have it; the day and its month where the
  // rows span several months and no group names the month
  const tile = (date, lang, month) => { const t = node("span", "lucy-tile is-day"); t.append(node("b", "", String(date.getDate())), node("span", "", date.toLocaleDateString(lang, month ? { month: "short" } : { weekday: "short" }))); return t; };
  const chipOf = (words, tone) => node("span", "lucy-chip is-s" + (tone ? " is-" + (CHIP[tone] || tone) : ""), words);

  // ---------- the kinds ----------
  // figure: its numbers end on the column's right edge. lead: it belongs to the column after it (a day's
  // tile and the name), so no room is added between the two.
  // cell(c, row, at): what stands in a table's cell. inList(c, row, at): what a list row says at its end.
  // words(c, row): what it adds to the line under a list row's title.
  const KINDS = {
    day: {
      lead: true, by: (c, row) => { const v = c.value(row); return v == null ? null : asDate(v).getTime(); },
      // the tile says the day and its weekday; the month and the year stand under the pointer
      tip: (c, row, at) => { const v = c.value(row), d = v == null ? null : asDate(v); return d ? [[d.toLocaleDateString(at.lang, { weekday: "long" }), d.toLocaleDateString(at.lang, { day: "numeric", month: "long", year: "numeric" })]] : null; },
      cell: (c, row, at) => { const v = c.value(row); if (v == null) return [nothing()]; const t = tile(asDate(v), at.lang, at.month); if (!c.open || !c.open(row)) return [t];
        // a day that opens what happened on it (the ride that set a best): the tile is a button
        const b = node("button", "lucy-tile-open"); b.type = "button"; b.append(t); b.addEventListener("click", (e) => { e.stopPropagation(); c.open(row)(); }); return [b]; },
    },
    name: {
      strong: true,
      cell: (c, row) => [node("span", "lucy-cell-words", c.value(row))],
    },
    text: {
      toned: true,
      cell: (c, row) => { const v = c.value(row), after = v != null && c.after ? c.after(row) : null; return v == null ? [nothing()] : [node("span", "lucy-cell-words", v), after == null ? null : node("span", "lucy-cell-after", after)]; },
      words: (c, row) => c.value(row),
    },
    number: {
      figure: true, toned: true,
      cell: (c, row) => { const v = c.value(row); return v == null ? [nothing()] : written(c, row, v); },
      inList: (c, row) => { const v = c.value(row); return v == null ? null : node("span", "", spoken(c, row, v)); },
    },
    share: {
      figure: true,
      tone: (c, row, v) => (reached(v) ? "good" : toneOf(c, row)),
      cell(c, row) { const v = c.value(row); return v == null ? [c.bare ? null : slot(), nothing()] : [slot(bar(v, this.tone(c, row, v))), ...(c.bare ? [] : written(c, row, v, percent(v)))]; },
      inList(c, row) { const v = c.value(row); return v == null ? null : figure(spoken(c, row, v, percent(v)), bar(v, this.tone(c, row, v))); },
    },
    change: {
      cell(c, row, at) {
        const v = c.value(row);
        if (v == null) return [nothing()];
        const dir = direction(c, c.moved ? c.moved(row) : null), figure = c.bare ? null : node("span", "lucy-cell-figure", c.text ? c.text(row) : String(Math.round(v)));
        if (figure) figure.style.minWidth = at.scale.digits + "ch";
        return [c.line ? slot(course(c.line(row), at.scale, INK[dir])) : null, figure, move(c, row)];
      },
      inList(c, row) { const v = c.value(row), w = node("span", "lucy-cell"); if (v == null) return null; w.append(node("span", "", spoken(c, row, v, String(Math.round(v))))); const m = move(c, row); if (m) w.append(m); return w; },
    },
    range: {
      figure: true,
      cell(c, row) {
        const v = c.value(row);
        // the words beside the mark: the value, or what `text` says (the range itself, where the column is the range's)
        const words = c.text ? c.text(row) : v;
        const range = c.range ? c.range(row) : null;
        return [slot(rangeMark(v, range, toneOf(c, row) || standing(v, range), c)), c.bare ? null : words == null || words === "" ? nothing() : node("span", "", Array.isArray(words) ? words[0] : words)];
      },
      inList(c, row) { const v = c.value(row); return v == null ? null : figure(spoken(c, row, v), rangeMark(v, c.range ? c.range(row) : null, toneOf(c, row) || standing(v, c.range ? c.range(row) : null), c)); },
    },
    chip: {
      cell: (c, row) => { const v = c.value(row); return [v == null ? nothing() : chipOf(v, toneOf(c, row))]; },
      words: (c, row) => c.value(row),
    },
  };
  // a list row's figure with its mark: the number, and under it the mark as wide as the number
  function figure(words, mark) {
    const f = node("div", "lucy-figure is-end"), line = node("span"); f.append(node("span", "", words));
    if (mark) { line.append(mark); f.append(line); }
    return f;
  }

  // a figure written as words: a number, or two with a dash or a slash between them, and a unit of a few
  // letters at most ("9 km", "3:45 h", "12–14", "+6 %"). "2 missed" is words.
  const FIGURE = /^[+\u2212\u2013-]?\d[\d.,:'\u2032]*(\s?[\u2013\/-]\s?\d[\d.,:]*)?(\s?[^\s\d]{1,4})?$/;
  const STEADY = new WeakMap(); // the widths a steady table keeps, by the place it is drawn in
  const NAMED = {}; // the places of steady tables that are given a name
  function table(box, { rows, columns, order, sub, figure: ends, select, open: openRow, first, locale, onForm, steady = false }) {
    const host = lucyHost(box), hideTip = lucyTips(box, host.signal);
    const lang = locale || document.documentElement.lang || "en";
    const cols = columns.map((c, i) => ({ ...c, key: c.key || String(i), kind: KINDS[c.kind] ? c.kind : "text" }));
    const kindOf = (c) => KINDS[c.kind];
    // Figures end on one edge, however their column is declared: a column of words whose every value starts
    // with a digit or a sign (a range, a figure with its unit) is set as figures are.
    const counted = new Set(cols.filter((c) => c.kind === "text" && rows.some((r) => c.value(r) != null && c.value(r) !== "") && rows.every((r) => { const v = c.value(r); return v == null || v === "" || FIGURE.test(String(v).trim()) || String(v).trim() === DASH; })).map((c) => c.key));
    // such a column is ordered by its figures, not by its letters ("9 km" before "12 km")
    const amount = (v) => (v == null || v === "" ? null : parseFloat(String(v).trim().replace(/^[\u2212\u2013]/, "-").replace(",", ".")));
    const figured = (c) => (kindOf(c).figure && !c.bare) || counted.has(c.key);
    const now = { key: order ? order.key : null, down: !!(order && order.down) };
    const by = (c) => (row) => (c.by ? c.by(row) : kindOf(c).by ? kindOf(c).by(c, row) : counted.has(c.key) ? amount(c.value(row)) : c.value(row));
    // What has no value stands last, whichever way the table is ordered. Rows that stand first (pinned)
    // keep the order among themselves.
    function sorted() {
      const c = cols.find((x) => x.key === now.key), of = c ? by(c) : null, dir = now.down ? -1 : 1;
      const list = !c ? [...rows] : [...rows].sort((a, b) => { const x = of(a), y = of(b); if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1; return (typeof x === "string" ? x.localeCompare(y) : x - y) * dir; });
      return first ? [...list.filter((r) => first(r)), ...list.filter((r) => !first(r))] : list;
    }
    // the rows that are picked, in the order they were picked
    const picked = select && select.picked ? rows.filter((r) => select.picked(r)) : [];
    if (select && select.max) picked.splice(0, Math.max(0, picked.length - select.max)); // never more than may be picked
    function pick(row) {
      const at = picked.indexOf(row);
      if (at >= 0) picked.splice(at, 1);
      else { picked.push(row); if (select.max && picked.length > select.max) picked.shift(); }
      // the caller hears it first; if it drew the table anew, this one has ended and draws nothing more
      if (select.onPick) select.onPick([...picked]);
      if (host.alive) render();
    }
    // the box that says a row can be picked, and that it is. The row around it is pressed, so the box itself
    // takes no press and no focus of its own.
    const pickBox = (row) => { const b = node("span", "lucy-check is-s"), input = node("input"); input.type = "checkbox"; input.checked = picked.includes(row); input.tabIndex = -1; input.setAttribute("aria-hidden", "true"); input.style.pointerEvents = "none"; b.append(input, icon("Check")); return b; };
    // a row that is pressed: by pointer, and by Enter or Space
    const pressable = (el, row) => {
      const press = () => (openRow ? openRow(row) : pick(row));
      el.addEventListener("click", press);
      el.addEventListener("keydown", (e) => { if (e.target === el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); press(); } });
    };
    // the scale of a change column: one for all its rows
    const scales = new Map(cols.filter((c) => c.kind === "change").map((c) => {
      const lines = c.line ? rows.map((r) => c.line(r) || []) : [];
      const half = Math.max((c.span || 0) / 2, ...lines.map((line) => { const f = line.filter((v) => v != null); return f.length ? (Math.max(...f) - Math.min(...f)) / 2 : 0; })) || 1;
      const digits = Math.max(1, ...rows.map((r) => { const v = c.value(r); return v == null ? 0 : (c.text ? String(c.text(r)) : String(Math.round(v))).length; }));
      return [c.key, { half, count: Math.max(2, ...lines.map((f) => f.length)), digits }];
    }));
    const tipOf = (c, row) => { const why = c.none && c.value(row) == null ? c.none(row) : null; return (why && why.tip) || (c.tip ? c.tip(row) : kindOf(c).tip ? kindOf(c).tip(c, row, at(c)) : null); };
    // Ordered by its day, a table that spans several months is parted by month.
    const day = cols.find((c) => c.kind === "day");
    const span = day ? new Set(rows.map((r) => { const v = day.value(r); return v == null ? null : asDate(v).getFullYear() * 12 + asDate(v).getMonth(); }).filter((m) => m != null)).size : 0;
    const at = (c) => ({ lang, scale: scales.get(c.key), month: span > 1 });
    function months(list) {
      if (!day || now.key !== day.key) return [[null, list]];
      const name = (r) => { const v = day.value(r); return v == null ? null : asDate(v).toLocaleDateString(lang, { month: "long", year: "numeric" }); };
      const parts = [];
      for (const r of list) { const m = name(r); if (!parts.length || parts[parts.length - 1][0] !== m) parts.push([m, []]); parts[parts.length - 1][1].push(r); }
      return parts.length > 1 ? parts : [[null, list]];
    }

    // the column that takes the room the gaps leave: the one that names the row (the name, or the first words).
    // Where a column of long words stands beside the name (a note), that column takes the room: its words need it.
    const naming = cols.find((c) => c.kind === "text" && c.long && !counted.has(c.key)) || cols.find((c) => c.kind === "name") || cols.find((c) => c.kind === "text" && !counted.has(c.key));
    const GAP_MOST = 32; // px a gap may grow by: columns stand 64px apart at most, so a row is read as one line
    function drawTable() {
      const card = node("div", "lucy-card lucy-table-card"), t = node("table", "lucy-table" + (cols.length <= 4 ? " is-roomy" : "")), head = node("tr"), body = node("tbody");
      // A column takes the shared room before it, but not the first one and not one after a lead.
      const spread = (i) => (i > 0 && !kindOf(cols[i - 1]).lead ? "is-spread" : "");
      cols.forEach((c, i) => {
        const th = node("th", [figured(c) ? "is-number" : "", c === naming ? "is-rest" : "", spread(i)].filter(Boolean).join(" ")), press = node("button", "", c.unit ? `${c.head} (${c.unit})` : c.head);
        th.scope = "col"; press.type = "button";
        if (c.long) th.dataset.col = c.key;
        if (c.key === now.key) { th.setAttribute("aria-sort", now.down ? "descending" : "ascending"); press.append(icon(now.down ? "ArrowDown" : "ArrowUp")); }
        press.addEventListener("click", () => { now.down = c.key === now.key ? !now.down : false; now.key = c.key; render(); });
        th.append(press); head.append(th);
      });
      if (select) head.prepend(node("th", "is-check"));
      {
        // no rows between the rows: the table is equally high in every order
        for (const row of sorted()) {
          const tr = node("tr");
          if (select || openRow) { tr.dataset.interactive = ""; tr.tabIndex = 0; pressable(tr, row); }
          if (select) { tr.setAttribute("aria-selected", String(picked.includes(row))); if (picked.includes(row)) tr.dataset.selected = ""; const td = node("td", "is-check"); td.append(pickBox(row)); tr.append(td);
            // a row that opens: its box picks it, the rest of the row opens it
            if (openRow) td.addEventListener("click", (e) => { e.stopPropagation(); pick(row); }); }
          cols.forEach((c, i) => {
            const k = kindOf(c), tone = k.toned ? toneOf(c, row) : null, td = node("td", [figured(c) ? "is-number" : "", c === naming ? "is-rest" : "", k.strong ? "is-strong" : "", spread(i), tone ? "is-" + tone : ""].filter(Boolean).join(" "));
            const cell = node("span", "lucy-cell"), said = tipOf(c, row);
            if (c.long) td.dataset.col = c.key;
            cell.append(...k.cell(c, row, at(c)).filter(Boolean));
            if (k.strong && first && first(row)) cell.append(icon("PushPin"));
            if (said) cell.dataset.tip = JSON.stringify(said);
            td.append(cell); tr.append(td);
          });
          body.append(tr);
        }
      }
      const thead = node("thead"); thead.append(head); t.append(thead, body); card.append(t);
      return { card, t };
    }

    // The web app's row: the date in the tile, the title, a line of what the row is under it, and one figure
    // at its end.
    // the whole record of a row, for the list: a sheet with a row per column, its head and its full value
    function open(row) {
      const title = cols.find((c) => c.kind === "name") || cols.find((c) => c.kind === "text");
      const sheet = document.body.appendChild(node("dialog", "lucy-dialog")), head = node("header"), body = node("div"), list = node("div", "lucy-list lucy-record");
      head.append(node("h2", "", title ? String(title.value(row) ?? "") : ""));
      for (const c of cols) {
        if (c === title) continue;
        const k = kindOf(c), line = node("div", "lucy-row"), words = node("span", "lucy-row-body"), value = node("span", k.figure || counted.has(c.key) || c.kind === "chip" || c.kind === "day" ? "lucy-row-value" : "lucy-record-text");
        words.append(node("span", "", c.unit ? `${c.head} (${c.unit})` : c.head));
        const v = c.value(row);
        if (c.kind === "day" && v != null) value.append(asDate(v).toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short", year: "numeric" }));
        else if (v == null || v === "") value.append(nothing());
        else if (c.kind === "text" || c.kind === "name") value.append(String(v) + (c.after ? " · " + c.after(row) : ""));
        else value.append(...k.cell(c, row, at(c)).filter(Boolean));
        const said = tipOf(c, row);
        if (said && (v == null || v === "")) words.append(node("span", "", Array.isArray(said) ? said.map((x) => (Array.isArray(x) ? x.filter(Boolean).join(" ") : x)).join(" · ") : String(said)));
        if (value.classList.contains("lucy-record-text")) { words.append(value); line.append(words); } else line.append(words, value);
        list.append(line);
      }
      body.append(list); sheet.append(head, body);
      sheet.addEventListener("close", () => sheet.remove());
      sheet.tabIndex = -1; lucyPart.dialog(sheet); sheet.focus();
    }

    function drawList() {
      const title = cols.find((c) => c.kind === "name") || cols.find((c) => c.kind === "text");
      // without a name or words, the first column that is not the day is what a row is
      const named = title || cols.find((c) => c !== day), lineTitle = (row) => { if (!named) return ""; const v = named.value(row); return v == null || v === "" ? DASH : title ? String(v) : spoken(named, row, v); };
      const end = cols.find((c) => c.key === (ends || now.key) && kindOf(c).inList && c !== named) || cols.find((c) => kindOf(c).inList && c !== named);
      const wordy = cols.filter((c) => kindOf(c).words && c !== title);
      return months(sorted()).flatMap(([month, list]) => {
        const l = node("div", "lucy-list");
        for (const row of list) {
          const r = node("button", "lucy-row"), body = node("span", "lucy-row-body"), under = sub ? sub(row) : wordy.map((c) => kindOf(c).words(c, row)).filter((w) => w != null && w !== "").join(" · ");
          if (day && day.value(row) != null) { const lead = node("span", "lucy-row-lead"); lead.append(tile(asDate(day.value(row)), lang, span > 1 && !month)); r.append(lead); }
          body.append(node("span", "", lineTitle(row)));
          if (under) body.append(node("span", "", under));
          r.append(body);
          // the figure at the row's end; a dash where this row has none, so every row ends alike
          if (end && end !== named) { const v = node("span", "lucy-row-value"); v.append(kindOf(end).inList(end, row, at(end)) || nothing()); r.append(v); }
          // A list says less than the table: a press on the row opens the whole record, every column with its
          // value, in a sheet from the foot. (A phone has no pointer for what a table says under it.)
          r.type = "button"; r.addEventListener("click", () => (openRow ? openRow(row) : open(row)), { signal: host.signal });
          if (select) {
            // the box stands at the row's start, as in the table; it picks, the row opens
            const lead = node("span", "lucy-row-lead is-check"); lead.setAttribute("role", "checkbox"); lead.setAttribute("aria-checked", String(picked.includes(row))); lead.tabIndex = 0;
            lead.append(pickBox(row)); lead.addEventListener("click", (e) => { e.stopPropagation(); pick(row); }, { signal: host.signal });
            r.prepend(lead);
          }
          l.append(r);
        }
        return month ? [node("div", "lucy-table-group", month), l] : [l];
      });
    }

    // A table of two columns is a list (a name with its one value), and so is one that has more than three
    // columns on a phone.
    // Every column is as wide as what it holds. The room that is left is shared evenly between the columns,
    // so the gaps are the same across the table whatever it holds. Where room is short, a long column gives
    // way first.
    let form = null;
    // the caller hears of a form once the part is returned to it, so it may use the part in onForm
    const drawn = (to) => { if (to !== form) { form = to; if (onForm) queueMicrotask(() => { if (host.alive && box.isConnected) onForm(form); }); } };
    // what is drawn anew keeps the focus where it was: on the head, the row or the box that was pressed
    const FOCUS = ["thead th > button", "tbody tr[tabindex]", "button.lucy-row", ".lucy-row-lead.is-check"];
    function render() {
      hideTip();
      const held = box.contains(document.activeElement) ? FOCUS.map((q) => [q, [...box.querySelectorAll(q)].indexOf(document.activeElement)]).find(([, i]) => i >= 0) : null;
      paint();
      if (held) { const to = box.querySelectorAll(held[0])[held[1]]; if (to) to.focus({ preventScroll: true }); }
    }
    function paint() {
      box.classList.add("lucy-table-box");
      // The part asks its own box, not the window: a box narrower than a phone's landscape (480px: half a
      // tablet's column, a third of a desktop's) gets the list, as a phone does.
      const wide = lucyOnDesktop(box) && (!box.clientWidth || box.clientWidth >= 480);
      if (cols.length > 2 && (wide || cols.length <= 3)) {
        const { card, t } = drawTable();
        box.replaceChildren(card);
        // steady: the columns share the width in fixed parts, whatever the cells hold, so nothing moves when
        // the same rows are drawn with other values (a table that follows a pick)
        // steady: the columns keep the widths they had when the table was first drawn in this place and at
        // this width, so nothing moves when the same table is drawn with other values (a table that follows a
        // pick). Only where a cell would then be cut the widths are measured anew.
        const cut = () => [...t.querySelectorAll(".lucy-cell > *")].some((el) => el.scrollWidth > el.clientWidth + 1 && !(el.classList.contains("lucy-cell-words") && el.clientWidth >= 96));
        // a name (steady: "one-night") keeps the widths where the page draws its parts anew with every pick
        const place = !steady ? null : typeof steady === "string" ? (NAMED[steady] = NAMED[steady] || {}) : box.parentElement || box, keys = cols.map((c) => c.key).join("|") + "@" + card.clientWidth;
        const kept = place && STEADY.get(place);
        const keep = () => { if (place) STEADY.set(place, { keys, gap: t.style.getPropertyValue("--table-gap"), capped: t.classList.contains("is-capped"), tight: t.classList.contains("is-tight"), widths: [...t.querySelectorAll("thead th")].map((th) => (th.getBoundingClientRect().width / t.getBoundingClientRect().width) * 100) }); };
        if (kept && kept.keys === keys) {
          const heads = [...t.querySelectorAll("thead th")];
          t.classList.add("is-steady"); t.classList.toggle("is-tight", kept.tight); t.classList.toggle("is-capped", !!kept.capped); if (kept.gap) t.style.setProperty("--table-gap", kept.gap);
          heads.forEach((th, k) => (th.style.width = kept.widths[k] + "%")); // shares of the table's width: they hold whatever the cells' padding
          if (!cut()) { drawn("table"); return; }
          t.classList.remove("is-steady", "is-tight"); t.style.removeProperty("--table-gap"); heads.forEach((th) => (th.style.width = ""));
        }
        const style = getComputedStyle(card), room = card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        t.style.width = "auto";
        const needs = t.offsetWidth, gaps = t.querySelectorAll("thead th.is-spread").length;
        // the long columns, the one with the most words first: it has the most to give
        const longs = cols.filter((c) => c.long).map((c) => { const cells = [...t.querySelectorAll("[data-col]")].filter((cell) => cell.dataset.col === c.key); return { cells, wide: cells.length ? cells[0].offsetWidth : 0 }; }).sort((a, b) => b.wide - a.wide);
        t.style.width = "";
        if (needs <= room) {
          // the room that is left is shared evenly between the columns, up to 64px between two; what is left
          // then goes to the column that names the row, so the figures stay together and are read across
          const share = gaps ? Math.floor(((room - needs) / gaps) * 100) / 100 : 0, capped = !!naming && share > GAP_MOST;
          t.style.setProperty("--table-gap", (capped ? GAP_MOST : share) + "px"); t.classList.toggle("is-capped", capped);
          keep(); drawn("table"); return;
        }
        // Too wide: the long columns give way one after the other until the table fits. A name that gives way
        // keeps room to be read (96px); with less, the next column gives way too.
        t.classList.add("is-tight");
        for (const long of longs) {
          long.cells.forEach((cell) => cell.classList.add("is-give"));
          const read = [...t.querySelectorAll("tbody td.is-give .lucy-cell-words")].every((w) => w.clientWidth >= 96 || w.scrollWidth <= w.clientWidth + 1);
          if (t.offsetWidth <= room + 0.5 && read) { keep(); drawn("table"); return; }
        }
        t.querySelectorAll(".is-give").forEach((cell) => cell.classList.remove("is-give"));
        // In a wide box (768px and more) a table stays a table: one that is wider than its card scrolls
        // sideways inside it. A narrower box gets the list, whose rows open the whole record.
        // (a steady table that was a table here stays one: its form does not change from pick to pick)
        if ((wide && box.clientWidth >= 768) || (kept && kept.keys === keys)) { t.classList.remove("is-tight"); card.classList.add("is-scroll"); drawn("table"); return; }
      }
      box.replaceChildren(...drawList());
      drawn("list");
    }
    let width = box.clientWidth;
    render();
    // the widths are measured: once more when the page's fonts are there, so nothing moves later
    if (document.fonts && document.fonts.status !== "loaded") host.after(document.fonts.ready, render);
    // drawn in the next frame: drawing changes the box's height, which the observer must not see as its own doing
    // (a box that left the page has no width: it is not drawn again)
    host.watch(() => { if (box.isConnected && box.clientWidth && box.clientWidth !== width) { width = box.clientWidth; render(); } });
    // for a control outside the part (the order of the list on a phone stands at the section's heading)
    return { get form() { return form; }, get ordered() { return { ...now }; }, order(key, down = false) { now.key = key; now.down = down; render(); } };
  }

  lucyPart.table = table;
  // The chip that says how a figure moved, for a figure outside a table (a figure of the summary): the same
  // chip a table's change column draws. moved: how far, with its sign; better: "up" or "down"; unit: the
  // figure's unit, which the chip says where it is a sign ("%"); text: its words, where they are other.
  lucyPart.change = (moved, { better = "up", unit, text } = {}) => move({ moved: () => moved, better, movedUnit: unit, movedText: text == null ? null : () => text }, null);
})();
