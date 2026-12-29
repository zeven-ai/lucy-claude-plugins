// The coach's Library beside one rider's Calendar, as TrainingPeaks has it: under the places in the sidebar,
// the coach's workouts by folder, each one dragged onto a day of the rider's Calendar (or pressed, then a day
// picked). A drop asks first ("Add Torque 6×2′ to Sat 19 Dec?") and then saves the session on the rider's
// Lucy plan through Draft_Workout, for a rider who lets their coach change the plan. Nothing reaches a device.
// The workouts are the squad page's own (library.js, window.parent.CoachLibrary): one library, two ways in.
// Loaded by rider.html after cal.js; it changes nothing of the rider page itself.
(() => {
  "use strict";
  const parentWin = (() => { try { return window.parent !== window ? window.parent : null; } catch { return null; } })();
  const L = parentWin && parentWin.CoachLibrary;
  if (!L || !window.COACH) return;
  const RIDER = (new URLSearchParams(location.search).get("rider") || "").toLowerCase();
  const rider = (() => { try { const d = parentWin.ZEVEN_DATA.datasets.riders.rows; return d.find((r) => String(r.rider_id).toLowerCase() === RIDER) || null; } catch { return null; } })();
  const TODAY = (() => { try { return parentWin.ZEVEN_DATA.today; } catch { return new Date().toISOString().slice(0, 10); } })();
  const OPEN = "zeven-coach-library-panel";
  const NS = "http://www.w3.org/2000/svg";
  const P = {
    Books: "M104,34H56A14,14,0,0,0,42,48V208a14,14,0,0,0,14,14h48a14,14,0,0,0,14-14V48A14,14,0,0,0,104,34ZM54,78h52V178H54Zm2-32h48a2,2,0,0,1,2,2V66H54V48A2,2,0,0,1,56,46Zm48,164H56a2,2,0,0,1-2-2V190h52v18A2,2,0,0,1,104,210Zm125.7-15L196.51,37.16a14,14,0,0,0-16.63-10.85L133.07,36.37A14.09,14.09,0,0,0,122.3,53l33.19,157.81a14,14,0,0,0,6.1,8.9,13.85,13.85,0,0,0,7.57,2.26,13.55,13.55,0,0,0,3-.32l46.81-10.05A14.09,14.09,0,0,0,229.7,195Zm-82.81-83.32,50.73-10.9,14.12,67.16L161,178.81Zm-6.63-31.56L191,69.19,195.15,89l-50.73,10.9Zm-4.66-32,46.8-10.05a2.18,2.18,0,0,1,.42,0,1.89,1.89,0,0,1,1.05.32,2,2,0,0,1,.89,1.31l3.75,17.82L137.79,68.34l-3.74-17.78A2.07,2.07,0,0,1,135.6,48.1Zm80.81,151.8L169.6,210a1.92,1.92,0,0,1-1.47-.27,2,2,0,0,1-.89-1.31l-3.75-17.82,50.72-10.9L218,197.43A2.07,2.07,0,0,1,216.41,199.9Z",
    CaretDown: "M212.24,100.24l-80,80a6,6,0,0,1-8.48,0l-80-80a6,6,0,0,1,8.48-8.48L128,167.51l75.76-75.75a6,6,0,0,1,8.48,8.48Z",
    CaretRight: "M180.24,132.24l-80,80a6,6,0,0,1-8.48-8.48L167.51,128,91.76,52.24a6,6,0,0,1,8.48-8.48l80,80A6,6,0,0,1,180.24,132.24Z",
    Search: "M228.24,219.76l-51.38-51.38a86.15,86.15,0,1,0-8.48,8.48l51.38,51.38a6,6,0,0,0,8.48-8.48ZM38,112a74,74,0,1,1,74,74A74.09,74.09,0,0,1,38,112Z",
    X: "M204.24,195.76a6,6,0,1,1-8.48,8.48L128,136.49,60.24,204.24a6,6,0,0,1-8.48-8.48L119.51,128,51.76,60.24a6,6,0,0,1,8.48-8.48L128,119.51l67.76-67.75a6,6,0,0,1,8.48,8.48L136.49,128Z",
  };
  const icon = (name, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("class", "lucy-icon" + (cls ? " " + cls : "")); s.setAttribute("viewBox", "0 0 256 256"); s.setAttribute("aria-hidden", "true"); const p = document.createElementNS(NS, "path"); p.setAttribute("d", P[name]); s.append(p); return s; };
  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k === "class") n.className = v; else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) n.append(c instanceof Node ? c : String(c));
    return n;
  }
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const asDay = (s) => new Date(s + "T12:00:00");
  const dayName = (s) => { const d = asDay(s); return `${WD[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
  const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const name = rider ? rider.name : "the rider";
  const canWrite = () => L.canWrite() && rider && rider.plan_changes !== false;
  const fam = (s) => { const k = String(s || "").toLowerCase(); return /run/.test(k) ? "run" : /ride|cycl|bik/.test(k) ? "ride" : /strength|gym|weight/.test(k) ? "strength" : k; };

  // ---------- the panel, under the places ----------
  const state = { open: true, q: "", folders: {} };
  try { Object.assign(state, JSON.parse(localStorage.getItem(OPEN)) || {}); } catch { /* a fresh panel */ }
  const keepState = () => { try { localStorage.setItem(OPEN, JSON.stringify({ open: state.open, folders: state.folders })); } catch { /* nowhere to keep it */ } };
  const panel = h("div", { class: "cl-panel" });
  function draw() {
    const lib = L.all(), q = state.q.toLowerCase();
    const head = h("button", { type: "button", class: "lucy-side-row cl-head", "aria-expanded": String(state.open), onclick: () => { state.open = !state.open; keepState(); draw(); } },
      icon("Books"), h("span", {}, "Library"), icon(state.open ? "CaretDown" : "CaretRight", "cl-caret"));
    if (!state.open) { panel.replaceChildren(head); return; }
    const search = h("label", { class: "lucy-field is-m cl-search" }, icon("Search"), h("input", { type: "search", placeholder: "Search", value: state.q, "aria-label": "Search the library", oninput: (e) => { state.q = e.target.value; drawList(); } }));
    const list = h("div", { class: "cl-list" });
    const hint = h("p", { class: "lucy-caption cl-hint" }, canWrite() ? `Drag a workout onto a day of ${name}'s Calendar.` : rider && rider.plan_changes === false ? `${name} doesn't let you change their plan: a workout is copied for Lucy instead.` : `Drag a workout onto a day of ${name}'s Calendar: it is copied as a request for Lucy, to paste in the chat.`);
    panel.replaceChildren(head, search, hint, list);
    function drawList() {
      const match = (w) => !q || [w.name, w.purpose, L.folderName(w.folder_id)].some((s) => s && String(s).toLowerCase().includes(state.q.toLowerCase()));
      const groups = lib.folders.map((f) => [f, lib.workouts.filter((w) => w.folder_id === f.id && match(w))]).filter(([, ws]) => ws.length);
      list.replaceChildren(...groups.map(([f, ws]) => {
        const open = state.q ? true : !!state.folders[f.id];
        const row = h("button", { type: "button", class: "cl-folder", "aria-expanded": String(open), onclick: () => { state.folders[f.id] = !open; keepState(); drawList(); } }, icon(open ? "CaretDown" : "CaretRight", "cl-caret"), h("span", {}, f.name), h("span", { class: "cl-n" }, String(ws.length)));
        return h("div", {}, row, open ? h("div", { class: "cl-items" }, ws.map(item)) : null);
      }));
      if (!groups.length) list.append(h("p", { class: "lucy-caption cl-hint" }, "No workouts match."));
    }
    drawList();
  }
  // one workout: its structure small, its name and length; dragged onto a day, or pressed to pick one
  function item(w) {
    const mins = L.minutesOf(w), chart = h("span", { class: "cl-bars" });
    const b = w.sport === "strength" ? [] : L.bars(w);
    // small enough that Lucy's structure part has no room: the same bars, plain
    for (const x of b) { const bar = h("i", {}); bar.style.flex = `${x.span} 1 0`; bar.style.height = `${Math.round(x.level * 100)}%`; bar.style.background = x.color; chart.append(bar); }
    const el = h("button", { type: "button", class: "cl-item", draggable: "true", title: w.purpose || w.name, onclick: () => pickDay(w) },
      chart, h("span", { class: "cl-words" }, h("span", { class: "cl-name" }, w.name), h("span", { class: "lucy-caption" }, [w.sport === "strength" ? `${(w.exercises || []).length} exercises` : null, mins ? L.clock(mins) : null, L.tssOf(w) != null ? `${L.tssOf(w)} TSS` : null].filter(Boolean).join(" · "))));
    el.addEventListener("dragstart", (e) => { dragging = w; e.dataTransfer.effectAllowed = "copy"; try { e.dataTransfer.setData("text/plain", w.name); } catch { /* fine */ } document.body.classList.add("cl-dragging"); });
    el.addEventListener("dragend", () => { dragging = null; document.body.classList.remove("cl-dragging"); for (const c of document.querySelectorAll(".cl-over")) c.classList.remove("cl-over"); });
    return el;
  }

  // ---------- the Calendar's days take a drop ----------
  let dragging = null;
  const dayOf = (el) => { const c = el && el.closest && el.closest(".cal-day[data-date]"); return c && !c.classList.contains("is-out") ? c : null; };
  document.addEventListener("dragover", (e) => {
    const c = dayOf(e.target);
    if (!dragging || !c) return;
    if (c.dataset.date < TODAY) { e.dataTransfer.dropEffect = "none"; return; }
    e.preventDefault(); e.dataTransfer.dropEffect = "copy";
    for (const o of document.querySelectorAll(".cl-over")) if (o !== c) o.classList.remove("cl-over");
    c.classList.add("cl-over");
  });
  document.addEventListener("dragleave", (e) => { const c = dayOf(e.target); if (c && !c.contains(e.relatedTarget)) c.classList.remove("cl-over"); });
  document.addEventListener("drop", (e) => {
    const c = dayOf(e.target), w = dragging;
    if (!c || !w) return;
    e.preventDefault(); c.classList.remove("cl-over");
    if (c.dataset.date >= TODAY) confirmAdd(w, c.dataset.date);
  });

  // ---------- the question before anything is saved ----------
  // what the rider's plan already holds that day, from the Calendar's own read: a session of the same sport
  // not yet sent to a device is replaced by Lucy, so the question says so
  function holds(date) {
    const rows = [];
    for (const id of ["cal_a", "cal_b"]) { try { const s = dash.data(id); if (s && s.status === "ok" && s.data && s.data.rows) rows.push(...s.data.rows); } catch { /* not read yet */ } }
    const seen = new Set();
    return rows.filter((r) => r.k === "s" && r.date === date && !seen.has(r.id) && seen.add(r.id));
  }
  function dialog(title, body, actions) {
    const dlg = h("dialog", { class: "lucy-dialog cl-dialog", "aria-label": title });
    dlg.append(h("header", {}, h("h2", {}, title), h("button", { type: "button", class: "lucy-close", "aria-label": "Close", onclick: () => dlg.close() }, icon("X"))), h("div", { class: "cl-body" }, body, h("div", { class: "cl-actions" }, actions(dlg))));
    document.body.append(dlg);
    dlg.addEventListener("close", () => dlg.remove());
    lucyPart.dialog(dlg);
    return dlg;
  }
  function confirmAdd(w, date) {
    const same = holds(date).filter((s) => fam(s.sport) === w.sport && s.status !== "pushed" && s.status !== "completed");
    let note = "";
    const out = h("div", { class: "cl-out" });
    const facts = h("div", { class: "lucy-chips is-facts" }, ...[L.minutesOf(w) ? L.clock(L.minutesOf(w)) : null, L.tssOf(w) != null ? `≈ ${L.tssOf(w)} TSS` : null, L.folderName(w.folder_id)].filter(Boolean).map((t) => h("span", { class: "lucy-chip is-fact" }, h("span", {}, t))));
    const bars = h("div", { class: "cl-big" }); const b = w.sport === "strength" ? [] : L.bars(w); if (b.length) lucyPart.structure(bars, { steps: b });
    const body = h("div", { class: "cl-body-in" },
      b.length ? bars : null, facts,
      same.length ? h("p", { class: "lucy-text cl-warn" }, `It replaces ${same.map((s) => `"${String(s.name).trim()}"`).join(" and ")}, ${name}'s ${w.sport === "ride" ? "ride" : w.sport === "run" ? "run" : "session"} that day (kept in the plan's history).`) : null,
      h("label", { class: "lucy-field is-m" }, h("input", { type: "text", placeholder: `A note for ${name} this time (optional)`, oninput: (e) => { note = e.target.value; } })),
      h("p", { class: "lucy-caption" }, canWrite() ? "Saved on their Lucy plan. Nothing is sent to their watch." : "Copied as a request for Lucy, to paste in the chat."),
      out);
    dialog(`Add "${w.name}" to ${dayName(date)}?`, body, (dlg) => {
      const cancel = h("button", { type: "button", class: "lucy-button", onclick: () => dlg.close() }, h("span", {}, "Cancel"));
      const go = h("button", { type: "button", class: "lucy-button is-primary", onclick: async () => {
        go.disabled = true;
        if (!canWrite()) {
          const text = `Lucy, from my workout library: put "${w.name}" on ${name}'s plan on ${dayName(date)} (${date}). Draft it and show me before you change anything.\n${JSON.stringify(L.toDraft(w, date, note))}`;
          try { await navigator.clipboard.writeText(text); lucyPart.toast("Copied for Lucy", { kind: "good", small: true }); dlg.close(); } catch { out.replaceChildren(h("textarea", { class: "cl-copy", rows: 5, readonly: true }, text)); go.disabled = false; }
          return;
        }
        go.querySelector("span").textContent = "Saving…";
        try {
          await L.addToPlan(rider.rider_id, w, date, note);
          dlg.close();
          lucyPart.toast(`"${w.name}" on ${dayName(date)}`, { kind: "good", small: true });
          // the Calendar reads Lucy again, so the new session stands on its day
          for (const id of ["cal_a", "cal_b", "cal_acts"]) try { dash.refresh(id); } catch { /* the next open reads it */ }
          setTimeout(() => { try { dash.setParams({ cl: Date.now() }); } catch { /* fine */ } }, 50);
        } catch (e) {
          out.replaceChildren(h("p", { class: "lucy-caption cl-warn" }, `Not saved: ${String((e && e.message) || e).slice(0, 200)}`));
          go.disabled = false; go.querySelector("span").textContent = "Add to Plan";
        }
      } }, h("span", {}, canWrite() ? "Add to Plan" : "Copy for Lucy"));
      return [cancel, go];
    });
  }
  // pressed instead of dragged (a keyboard, a touch screen): the day first, then the same question
  function pickDay(w) {
    const cal = h("div");
    let date = null;
    const dlg = dialog(`Which day for "${w.name}"?`, cal, (d) => [h("button", { type: "button", class: "lucy-button", onclick: () => d.close() }, h("span", {}, "Cancel"))]);
    lucyPart.calendar(cal, { value: null, min: asDay(TODAY), locale: "en-GB", weekStartsOn: 1, onPick: (d) => { date = typeof d === "string" ? d : isoOf(d); dlg.close(); confirmAdd(w, date); } });
  }

  // ---------- in place: under the places, once the sidebar is drawn ----------
  const style = h("style", {}, `
    .cl-panel { width: 100%; box-sizing: border-box; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-2); margin-top: var(--space-4); padding-top: var(--space-4); border-top: 1px solid var(--border-light); min-height: 0; }
    .lucy-sidebar:has(.cl-panel) { display: flex; flex-direction: column; height: 100vh; box-sizing: border-box; }
    .cl-head { width: 100%; }
    .cl-head .cl-caret { margin-left: auto; width: 14px; height: 14px; }
    .cl-search { box-sizing: border-box; width: 100%; display: flex; align-items: center; gap: var(--space-2); }
    .cl-search > .lucy-icon { width: 16px; height: 16px; color: var(--fg-tertiary); flex-shrink: 0; }
    .cl-search > input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font: inherit; color: inherit; }
    .cl-hint { padding: 0 var(--space-1); }
    .cl-list { display: grid; gap: 2px; overflow-y: auto; max-height: calc(100vh - 460px); min-height: 120px; padding-right: 2px; }
    .cl-folder { display: flex; align-items: center; gap: var(--space-2); width: 100%; padding: 6px var(--space-1); border: 0; background: transparent; color: var(--fg-primary); font: inherit; font-size: var(--type-note); font-weight: 600; text-align: left; cursor: pointer; border-radius: 6px; }
    .cl-folder:hover { background: color-mix(in srgb, var(--fg-primary) 5%, transparent); }
    .cl-folder .cl-caret { width: 12px; height: 12px; color: var(--fg-tertiary); flex-shrink: 0; }
    .cl-folder > span:first-of-type { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cl-n { color: var(--fg-tertiary); font-weight: 500; }
    .cl-items { display: grid; gap: 4px; padding: 2px 0 6px var(--space-4); }
    .cl-item { box-sizing: border-box; display: grid; grid-template-columns: 44px minmax(0, 1fr); align-items: center; gap: var(--space-2); width: 100%; padding: 6px; border: 1px solid var(--border-light); border-radius: 8px; background: var(--bg-surface); color: var(--fg-primary); font: inherit; text-align: left; cursor: grab; }
    .cl-item:hover { border-color: var(--border-strong); }
    .cl-item:active { cursor: grabbing; }
    .cl-bars { height: 24px; width: 44px; display: flex; align-items: flex-end; gap: 1px; overflow: hidden; }
    .cl-bars > i { min-width: 1px; border-radius: 1px; opacity: .85; }
    .cl-words { display: grid; min-width: 0; }
    .cl-name { font-size: var(--type-note); line-height: 1.3; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cl-words > .lucy-caption { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cl-dragging .cal-day[data-date]:not(.is-out) { transition: box-shadow 120ms ease; }
    .cal-day.cl-over { box-shadow: inset 0 0 0 2px var(--pulse); background: color-mix(in srgb, var(--pulse) 8%, transparent); }
    .cl-dialog { width: min(460px, calc(100vw - 32px)); }
    .cl-body { display: grid; gap: var(--space-4); padding: 0 var(--card-pad) var(--card-pad); }
    .cl-body-in { display: grid; gap: var(--space-3); }
    .cl-big { height: 72px; width: 100%; }
    .cl-warn { color: var(--c-warm); }
    .cl-actions { display: flex; justify-content: flex-end; gap: var(--space-2); }
    .cl-copy { width: 100%; font: 12px/1.4 var(--font-mono, monospace); }
    .cl-out:empty { display: none; }
  `);
  document.head.append(style);
  const place = () => {
    const nav = document.querySelector(".lucy-sidebar");
    if (!nav || nav.contains(panel)) return;
    nav.append(panel); draw();
  };
  new MutationObserver(place).observe(document.body, { childList: true, subtree: true });
  place();
  // a workout saved in the squad page's Library shows here the next time the panel draws
  const sig = () => { const l = L.all(); return `${l.folders.length}:${l.workouts.map((w) => w.id + w.updated_at + w.name).join("|")}`; };
  let seen = sig();
  addEventListener("focus", () => { const now = sig(); if (panel.isConnected && now !== seen) { seen = now; draw(); } });
})();
