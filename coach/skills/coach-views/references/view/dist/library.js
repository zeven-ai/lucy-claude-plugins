// The coach's Library: the workouts a coach builds once and gives to their riders, each with its structure,
// what it is for, the words the rider reads (in the rider's language where the coach wrote them), the coach's
// own notes and the videos that show how to do it. Four views, one address each:
//   #library               the library: search, sport and folder, the workouts as Lucy's session cards
//   #library/<id>          one workout: its structure, steps or exercises, words for the rider, coach notes, videos
//   #library/new, <id>/edit   the editor
//   #library/import        from a TrainingPeaks calendar (read through Lucy) or from .zwo files
// Until Lucy keeps the library herself, the coach's workouts live in this browser (library-data.js is the
// sample and the shape). Giving a workout to an athlete is the coach's request to Lucy in the chat: the page
// writes nothing to Lucy.
(() => {
  "use strict";
  const ICON = {"Books":"M104,34H56A14,14,0,0,0,42,48V208a14,14,0,0,0,14,14h48a14,14,0,0,0,14-14V48A14,14,0,0,0,104,34ZM54,78h52V178H54Zm2-32h48a2,2,0,0,1,2,2V66H54V48A2,2,0,0,1,56,46Zm48,164H56a2,2,0,0,1-2-2V190h52v18A2,2,0,0,1,104,210Zm125.7-15L196.51,37.16a14,14,0,0,0-16.63-10.85L133.07,36.37A14.09,14.09,0,0,0,122.3,53l33.19,157.81a14,14,0,0,0,6.1,8.9,13.85,13.85,0,0,0,7.57,2.26,13.55,13.55,0,0,0,3-.32l46.81-10.05A14.09,14.09,0,0,0,229.7,195Zm-82.81-83.32,50.73-10.9,14.12,67.16L161,178.81Zm-6.63-31.56L191,69.19,195.15,89l-50.73,10.9Zm-4.66-32,46.8-10.05a2.18,2.18,0,0,1,.42,0,1.89,1.89,0,0,1,1.05.32,2,2,0,0,1,.89,1.31l3.75,17.82L137.79,68.34l-3.74-17.78A2.07,2.07,0,0,1,135.6,48.1Zm80.81,151.8L169.6,210a1.92,1.92,0,0,1-1.47-.27,2,2,0,0,1-.89-1.31l-3.75-17.82,50.72-10.9L218,197.43A2.07,2.07,0,0,1,216.41,199.9Z","Plus":"M222,128a6,6,0,0,1-6,6H134v82a6,6,0,0,1-12,0V134H40a6,6,0,0,1,0-12h82V40a6,6,0,0,1,12,0v82h82A6,6,0,0,1,222,128Z","Search":"M228.24,219.76l-51.38-51.38a86.15,86.15,0,1,0-8.48,8.48l51.38,51.38a6,6,0,0,0,8.48-8.48ZM38,112a74,74,0,1,1,74,74A74.09,74.09,0,0,1,38,112Z","Pencil":"M225.9,74.78,181.21,30.09a14,14,0,0,0-19.8,0L38.1,153.41a13.94,13.94,0,0,0-4.1,9.9V208a14,14,0,0,0,14,14H92.69a13.94,13.94,0,0,0,9.9-4.1L225.9,94.58a14,14,0,0,0,0-19.8ZM94.1,209.41a2,2,0,0,1-1.41.59H48a2,2,0,0,1-2-2V163.31a2,2,0,0,1,.59-1.41L136,72.48,183.51,120ZM217.41,86.1,192,111.51,144.49,64,169.9,38.58a2,2,0,0,1,2.83,0l44.68,44.69a2,2,0,0,1,0,2.83Z","CalendarPlus":"M208,34H182V24a6,6,0,0,0-12,0V34H86V24a6,6,0,0,0-12,0V34H48A14,14,0,0,0,34,48V208a14,14,0,0,0,14,14H208a14,14,0,0,0,14-14V48A14,14,0,0,0,208,34ZM48,46H74V56a6,6,0,0,0,12,0V46h84V56a6,6,0,0,0,12,0V46h26a2,2,0,0,1,2,2V82H46V48A2,2,0,0,1,48,46ZM208,210H48a2,2,0,0,1-2-2V94H210V208A2,2,0,0,1,208,210Zm-50-58a6,6,0,0,1-6,6H134v18a6,6,0,0,1-12,0V158H104a6,6,0,0,1,0-12h18V128a6,6,0,0,1,12,0v18h18A6,6,0,0,1,158,152Z","Upload":"M222,144v64a6,6,0,0,1-6,6H40a6,6,0,0,1-6-6V144a6,6,0,0,1,12,0v58H210V144a6,6,0,0,1,12,0ZM92.24,76.24,122,46.49V144a6,6,0,0,0,12,0V46.49l29.76,29.75a6,6,0,0,0,8.48-8.48l-40-40a6,6,0,0,0-8.48,0l-40,40a6,6,0,0,0,8.48,8.48Z","Play":"M128,26A102,102,0,1,0,230,128,102.12,102.12,0,0,0,128,26Zm0,192a90,90,0,1,1,90-90A90.1,90.1,0,0,1,128,218Zm47.18-95.09-64-40A6,6,0,0,0,102,88v80a6,6,0,0,0,9.18,5.09l64-40a6,6,0,0,0,0-10.18ZM114,157.17V98.83L160.68,128Z","Trash":"M216,50H174V40a22,22,0,0,0-22-22H104A22,22,0,0,0,82,40V50H40a6,6,0,0,0,0,12H50V208a14,14,0,0,0,14,14H192a14,14,0,0,0,14-14V62h10a6,6,0,0,0,0-12ZM94,40a10,10,0,0,1,10-10h48a10,10,0,0,1,10,10V50H94ZM194,208a2,2,0,0,1-2,2H64a2,2,0,0,1-2-2V62H194ZM110,104v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Zm48,0v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Z","Copy":"M216,34H88a6,6,0,0,0-6,6V82H40a6,6,0,0,0-6,6V216a6,6,0,0,0,6,6H168a6,6,0,0,0,6-6V174h42a6,6,0,0,0,6-6V40A6,6,0,0,0,216,34ZM162,210H46V94H162Zm48-48H174V88a6,6,0,0,0-6-6H94V46H210Z","FileUp":"M212.24,83.76l-56-56A6,6,0,0,0,152,26H56A14,14,0,0,0,42,40V216a14,14,0,0,0,14,14H200a14,14,0,0,0,14-14V88A6,6,0,0,0,212.24,83.76ZM158,46.48,193.52,82H158ZM200,218H56a2,2,0,0,1-2-2V40a2,2,0,0,1,2-2h90V88a6,6,0,0,0,6,6h50V216A2,2,0,0,1,200,218Zm-43.76-78.24a6,6,0,1,1-8.48,8.48L134,134.49V184a6,6,0,0,1-12,0V134.49l-13.76,13.75a6,6,0,0,1-8.48-8.48l24-24a6,6,0,0,1,8.48,0Z","Clock":"M128,26A102,102,0,1,0,230,128,102.12,102.12,0,0,0,128,26Zm0,192a90,90,0,1,1,90-90A90.1,90.1,0,0,1,128,218Zm62-90a6,6,0,0,1-6,6H128a6,6,0,0,1-6-6V72a6,6,0,0,1,12,0v50h50A6,6,0,0,1,190,128Z","Lightning":"M213.84,118.63a6,6,0,0,0-3.73-4.25L150.88,92.17l15-75a6,6,0,0,0-10.27-5.27l-112,120a6,6,0,0,0,2.28,9.71l59.23,22.21-15,75a6,6,0,0,0,3.14,6.52A6.07,6.07,0,0,0,96,246a6,6,0,0,0,4.39-1.91l112-120A6,6,0,0,0,213.84,118.63ZM106,220.46l11.85-59.28a6,6,0,0,0-3.77-6.8l-55.6-20.85,91.46-98L138.12,94.82a6,6,0,0,0,3.77,6.8l55.6,20.85Z","Barbell":"M248,122H238V88a14,14,0,0,0-14-14H206V64a14,14,0,0,0-14-14H168a14,14,0,0,0-14,14v58H102V64A14,14,0,0,0,88,50H64A14,14,0,0,0,50,64V74H32A14,14,0,0,0,18,88v34H8a6,6,0,0,0,0,12H18v34a14,14,0,0,0,14,14H50v10a14,14,0,0,0,14,14H88a14,14,0,0,0,14-14V134h52v58a14,14,0,0,0,14,14h24a14,14,0,0,0,14-14V182h18a14,14,0,0,0,14-14V134h10a6,6,0,0,0,0-12ZM32,170a2,2,0,0,1-2-2V88a2,2,0,0,1,2-2H50v84Zm58,22a2,2,0,0,1-2,2H64a2,2,0,0,1-2-2V64a2,2,0,0,1,2-2H88a2,2,0,0,1,2,2Zm104,0a2,2,0,0,1-2,2H168a2,2,0,0,1-2-2V64a2,2,0,0,1,2-2h24a2,2,0,0,1,2,2Zm32-24a2,2,0,0,1-2,2H206V86h18a2,2,0,0,1,2,2Z","Bike":"M208,114a45.88,45.88,0,0,0-17.8,3.58L162.45,70H192a10,10,0,0,1,10,10,6,6,0,0,0,12,0,22,22,0,0,0-22-22H152a6,6,0,0,0-5.18,9l13.4,23H98.11L81.18,61A6,6,0,0,0,76,58H48a6,6,0,0,0,0,12H72.55l15,25.64L70,119.62a46.22,46.22,0,1,0,9.68,7.09L94.11,107,126.82,163a6,6,0,0,0,5.19,3,5.91,5.91,0,0,0,3-.82,6,6,0,0,0,2.16-8.2l-32.07-55h62.11l12.63,21.66A46,46,0,1,0,208,114ZM82,160a34,34,0,1,1-19.13-30.57l-19.72,27a6,6,0,0,0,9.7,7.08l19.7-27A33.88,33.88,0,0,1,82,160Zm126,34a34,34,0,0,1-22-59.86L202.82,163a6,6,0,0,0,5.19,3,5.91,5.91,0,0,0,3-.82,6,6,0,0,0,2.16-8.2l-16.86-28.91A34,34,0,1,1,208,194Z","Run":"M152,86a30,30,0,1,0-30-30A30,30,0,0,0,152,86Zm0-48a18,18,0,1,1-18,18A18,18,0,0,1,152,38Zm66.49,100.86c-.59.27-7.17,3.13-18.88,3.13-13.86,0-34.9-4-61.73-21a165.89,165.89,0,0,1-17.43,36.51c9.43,2.78,22,7.72,33.19,16.26C172.46,188.05,182,207.65,182,232a6,6,0,0,1-12,0c0-44-37.23-59.18-56.91-64.11q-1.2,1.55-2.46,3.09c-19.25,23.31-43.34,35.45-70.11,35.45A90.72,90.72,0,0,1,31.4,206,6,6,0,0,1,32.6,194c26.63,2.66,49.77-7.66,68.77-30.69,13.16-15.94,21.94-35.51,26.08-49.15-40.51-24.52-66.59-4.78-67.72-3.89a6,6,0,0,1-7.48-9.38c.37-.3,9.39-7.43,24.76-10,13.86-2.31,35.92-1.3,62.36,16.67,47.14,32,73.88,20.47,74.14,20.35a6,6,0,1,1,5,10.92Z","Out":"M222,104a6,6,0,0,1-12,0V54.49l-69.75,69.75a6,6,0,0,1-8.48-8.48L201.51,46H152a6,6,0,0,1,0-12h64a6,6,0,0,1,6,6Zm-38,26a6,6,0,0,0-6,6v72a2,2,0,0,1-2,2H48a2,2,0,0,1-2-2V80a2,2,0,0,1,2-2h72a6,6,0,0,0,0-12H48A14,14,0,0,0,34,80V208a14,14,0,0,0,14,14H176a14,14,0,0,0,14-14V136A6,6,0,0,0,184,130Z","Folder":"M216,74H130L101.73,52.8a14,14,0,0,0-8.4-2.8H40A14,14,0,0,0,26,64V200a14,14,0,0,0,14,14H216.89A13.12,13.12,0,0,0,230,200.89V88A14,14,0,0,0,216,74Zm2,126.89a1.11,1.11,0,0,1-1.11,1.11H40a2,2,0,0,1-2-2V64a2,2,0,0,1,2-2H93.33a2,2,0,0,1,1.2.4L124.4,84.8A6,6,0,0,0,128,86h88a2,2,0,0,1,2,2Z","X":"M204.24,195.76a6,6,0,1,1-8.48,8.48L128,136.49,60.24,204.24a6,6,0,0,1-8.48-8.48L119.51,128,51.76,60.24a6,6,0,0,1,8.48-8.48L128,119.51l67.76-67.75a6,6,0,0,1,8.48,8.48L136.49,128Z","CaretDown":"M212.24,100.24l-80,80a6,6,0,0,1-8.48,0l-80-80a6,6,0,0,1,8.48-8.48L128,167.51l75.76-75.75a6,6,0,0,1,8.48,8.48Z","Check":"M228.24,76.24l-128,128a6,6,0,0,1-8.48,0l-56-56a6,6,0,0,1,8.48-8.48L96,191.51,219.76,67.76a6,6,0,0,1,8.48,8.48Z","Arrow":"M222,128a6,6,0,0,1-6,6H54.49l61.75,61.76a6,6,0,1,1-8.48,8.48l-72-72a6,6,0,0,1,0-8.48l72-72a6,6,0,0,1,8.48,8.48L54.49,122H216A6,6,0,0,1,222,128Z","Translate":"M245.37,213.32l-56-112a6,6,0,0,0-10.74,0l-22.3,44.6A90,90,0,0,1,105,127.19,101.73,101.73,0,0,0,133.82,62H160a6,6,0,0,0,0-12H102V32a6,6,0,0,0-12,0V50H32a6,6,0,0,0,0,12h89.79A89.71,89.71,0,0,1,96,119.23,89.81,89.81,0,0,1,75.11,86,6,6,0,1,0,63.8,90,101.66,101.66,0,0,0,87,127.2,89.56,89.56,0,0,1,32,146a6,6,0,0,0,0,12,101.55,101.55,0,0,0,64-22.63,102.11,102.11,0,0,0,54.53,22.17l-27.89,55.78a6,6,0,0,0,10.74,5.36L147.71,190h72.58l14.34,28.68A6,6,0,0,0,240,222a5.87,5.87,0,0,0,2.68-.64A6,6,0,0,0,245.37,213.32ZM153.71,178,184,117.42,214.29,178Z","Note":"M90,96a6,6,0,0,1,6-6h64a6,6,0,0,1,0,12H96A6,6,0,0,1,90,96Zm6,38h64a6,6,0,0,0,0-12H96a6,6,0,0,0,0,12Zm32,20H96a6,6,0,0,0,0,12h32a6,6,0,0,0,0-12ZM222,48V156.69a13.94,13.94,0,0,1-4.1,9.9L166.59,217.9a13.94,13.94,0,0,1-9.9,4.1H48a14,14,0,0,1-14-14V48A14,14,0,0,1,48,34H208A14,14,0,0,1,222,48ZM48,210H154V160a6,6,0,0,1,6-6h50V48a2,2,0,0,0-2-2H48a2,2,0,0,0-2,2V208A2,2,0,0,0,48,210Zm153.52-44H166v35.52Z","Lock":"M208,82H174V56a46,46,0,0,0-92,0V82H48A14,14,0,0,0,34,96V208a14,14,0,0,0,14,14H208a14,14,0,0,0,14-14V96A14,14,0,0,0,208,82ZM94,56a34,34,0,0,1,68,0V82H94ZM210,208a2,2,0,0,1-2,2H48a2,2,0,0,1-2-2V96a2,2,0,0,1,2-2H208a2,2,0,0,1,2,2Z","Repeat":"M26,128A70.08,70.08,0,0,1,96,58H209.51L195.76,44.24a6,6,0,0,1,8.48-8.48l24,24a6,6,0,0,1,0,8.48l-24,24a6,6,0,0,1-8.48-8.48L209.51,70H96a58.07,58.07,0,0,0-58,58,6,6,0,0,1-12,0Zm198-6a6,6,0,0,0-6,6,58.07,58.07,0,0,1-58,58H46.49l13.75-13.76a6,6,0,0,0-8.48-8.48l-24,24a6,6,0,0,0,0,8.48l24,24a6,6,0,0,0,8.48-8.48L46.49,198H160a70.08,70.08,0,0,0,70-70A6,6,0,0,0,224,122Z","ArrowUp":"M204.24,116.24a6,6,0,0,1-8.48,0L134,54.49V216a6,6,0,0,1-12,0V54.49L60.24,116.24a6,6,0,0,1-8.48-8.48l72-72a6,6,0,0,1,8.48,0l72,72A6,6,0,0,1,204.24,116.24Z","ArrowDown":"M204.24,148.24l-72,72a6,6,0,0,1-8.48,0l-72-72a6,6,0,0,1,8.48-8.48L122,201.51V40a6,6,0,0,1,12,0V201.51l61.76-61.75a6,6,0,0,1,8.48,8.48Z"};
  const STORE = "zeven-coach-library";
  const LANGS = [["en", "English"], ["de", "Deutsch"], ["fr", "Français"], ["it", "Italiano"]];
  const SPORTS = [["all", "All"], ["ride", "Ride"], ["run", "Run"], ["strength", "Strength"]];
  const KINDS = [["warmup", "Warm-Up"], ["steady", "Steady"], ["interval", "Interval"], ["recovery", "Recovery"], ["cooldown", "Cool-Down"]];
  const ZONES = ["", "Recovery", "Endurance", "Tempo", "Threshold", "VO2max", "Anaerobic"];

  // ---------- small helpers ----------
  const NS = "http://www.w3.org/2000/svg";
  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k.startsWith("--")) n.style.setProperty(k, v);
      else if (k === "value") n.value = v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) n.append(c instanceof Node ? c : String(c));
    return n;
  }
  const icon = (name, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("class", "lucy-icon" + (cls ? " " + cls : "")); s.setAttribute("viewBox", "0 0 256 256"); s.setAttribute("aria-hidden", "true"); const p = document.createElementNS(NS, "path"); p.setAttribute("d", ICON[name] || (window.lucyIcon || {})[name] || ""); s.append(p); return s; };
  const button = (label, { iconName, primary, quiet, onclick, cls } = {}) => h("button", { type: "button", class: "lucy-button" + (primary ? " is-primary" : "") + (quiet ? " is-quiet" : "") + (cls ? " " + cls : ""), onclick }, iconName ? icon(iconName) : null, h("span", {}, label));
  const chip = (text, cls) => h("span", { class: "lucy-chip" + (cls ? " " + cls : "") }, text);
  const fact = (iconName, text) => h("span", { class: "lucy-chip is-fact" }, icon(iconName), h("span", {}, text));
  const section = (title, end, ...part) => h("section", { class: "section" }, h("div", { class: "lucy-section" }, h("h2", {}, title), end == null ? null : h("div", { class: "lucy-section-end" }, end)), ...part);
  const empty = (title, what, action) => h("div", { class: "lucy-card" }, h("div", { class: "lucy-empty" }, h("div", {}, h("div", {}, title), what ? h("div", {}, what) : null, action ? h("div", {}, action) : null)));
  const uid = () => "w-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const todayIso = () => (window.ZEVEN_DATA && window.ZEVEN_DATA.today) || new Date().toISOString().slice(0, 10);
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const asDay = (s) => new Date(s + "T12:00:00");
  const dayName = (s) => { const d = asDay(s); return `${WD[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
  const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const plusDays = (s, n) => { const d = asDay(s); d.setDate(d.getDate() + n); return isoOf(d); };
  const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);

  // ---------- a workout's numbers ----------
  // steps (repeats opened out) to a flat list of blocks, each with its minutes and its power band
  function flat(steps) {
    const out = [];
    const one = (s, extra) => { if (!s || !(+s.minutes > 0)) return; const lo = num(s.power_pct_low), hi = num(s.power_pct_high) ?? lo; out.push({ ...s, min: +s.minutes, lo, hi, mid: lo != null ? (lo + hi) / 2 : null, ...extra }); };
    for (const s of steps || []) { if (s && s.repeat) for (let i = 0; i < +s.repeat; i++) { one(s.work, { part: "work" }); one(s.rest, { part: "rest" }); } else one(s); }
    return out;
  }
  const minutesOf = (w) => w.sport === "strength" ? null : flat(w.steps).reduce((t, b) => t + b.min, 0) || null;
  // the plan's own estimate: each step's hours × its intensity² × 100, as Lucy prices a planned ride (Coggan step IF²)
  const tssOf = (w) => { if (w.sport !== "ride") return null; const bl = flat(w.steps); if (!bl.length || bl.some((b) => b.mid == null)) return null; return Math.round(bl.reduce((t, b) => t + (b.min / 60) * Math.pow(b.mid / 100, 2) * 100, 0)); };
  const zoneOf = (p) => (p == null ? null : p < 56 ? 1 : p < 76 ? 2 : p < 91 ? 3 : p < 106 ? 4 : p < 121 ? 5 : 6);
  const zoneColour = (z) => (z == null ? "var(--fg-tertiary)" : z <= 1 ? "var(--c-sky)" : z === 2 ? "var(--c-cypress)" : z <= 4 ? "var(--c-warm)" : "var(--c-rush)");
  const KIND_LEVEL = { warmup: 0.32, steady: 0.45, interval: 0.85, recovery: 0.22, cooldown: 0.28 };
  // a step's bar for lucyPart.structure: its length, how hard (power where it has one, else its kind)
  const bars = (w) => flat(w.steps).map((b) => {
    const z = zoneOf(b.mid);
    return { span: b.min, level: b.mid != null ? Math.max(0.12, Math.min(1, (b.hi ?? b.mid) / 125)) : KIND_LEVEL[b.kind] || 0.4, color: b.mid != null ? zoneColour(z) : b.kind === "interval" ? "var(--c-warm)" : "var(--c-cypress)", label: `${clock(b.min)}${b.lo != null ? ` · ${b.lo}–${b.hi} % FTP` : ""}` };
  });
  const clock = (m) => { if (m == null) return "–"; if (m < 1) return `${Math.round(m * 60)} s`; const s = Math.round(m * 60), hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60; return hh ? `${hh}:${String(mm).padStart(2, "0")} h` : ss ? `${mm}:${String(ss).padStart(2, "0")} min` : `${mm} min`; };
  const short = (m) => (m < 1 ? `${Math.round(m * 60)}"` : Number.isInteger(m) ? `${m}'` : `${Math.floor(m)}'${String(Math.round((m % 1) * 60)).padStart(2, "0")}"`);
  const band = (s) => (s && s.power_pct_low != null ? `${s.power_pct_low}–${s.power_pct_high ?? s.power_pct_low} % FTP` : null);
  const SPORT_NAME = { ride: "Ride", run: "Run", strength: "Strength" };
  const SPORT_ICON = { ride: "Bike", run: "Run", strength: "Barbell" };
  const reps = (e) => [e.sets ? `${e.sets} ×` : null, e.reps ? `${e.reps}` : e.seconds ? `${e.seconds} s` : null].filter(Boolean).join(" ");

  // ---------- the library: the sample until the coach changes it, then theirs in this browser ----------
  let lib;
  try { lib = JSON.parse(localStorage.getItem(STORE)); } catch (e) { lib = null; }
  if (!lib || !Array.isArray(lib.workouts)) lib = clone(window.LUCY_LIBRARY_SEED || { folders: [], workouts: [] });
  const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(lib)); return true; } catch (e) { return false; } };
  const byId = (id) => lib.workouts.find((w) => w.id === id) || null;
  const folderName = (id) => (lib.folders.find((f) => f.id === id) || {}).name || "No Folder";
  const view = { q: "", sport: "all", folder: "all", lang: null };
  let route = { view: "list" };

  // the words of a workout in a language: the translation where the coach wrote one, else the workout's own
  const words = (w, lang) => { const t = (lang && lang !== w.lang && w.translations && w.translations[lang]) || null; return { name: (t && t.name) || w.name, purpose: (t && t.purpose) || w.purpose, rider_notes: (t && t.rider_notes) || w.rider_notes }; };
  const langsOf = (w) => [w.lang || "en", ...Object.keys(w.translations || {}).filter((k) => k !== w.lang && w.translations[k] && (w.translations[k].name || w.translations[k].rider_notes || w.translations[k].purpose))];
  const langName = (k) => (LANGS.find(([c]) => c === k) || [k, k.toUpperCase()])[1];

  // ---------- a workout as Lucy's session card ----------
  function card(w) {
    const steps = w.sport === "strength" ? null : bars(w), mins = minutesOf(w), tss = tssOf(w);
    const c = lucyPart.session({
      title: w.name, line: w.purpose, steps: steps && steps.length ? steps : null, sport: w.sport,
      chips: [mins ? fact("Clock", clock(mins)) : null, tss != null ? fact("Lightning", `${tss} TSS`) : null, w.exercises && w.exercises.length ? fact("Barbell", `${w.exercises.length} Exercises`) : null, (w.videos || []).length || (w.exercises || []).some((e) => e.video) ? fact("Play", "Video") : null],
    });
    if (!(steps && steps.length)) c.classList.add("is-plain");
    return h("a", { class: "lib-card", href: `#library/${encodeURIComponent(w.id)}`, "aria-label": w.name }, c);
  }

  // ---------- #library ----------
  function matches(w) {
    if (view.sport !== "all" && w.sport !== view.sport) return false;
    if (view.folder !== "all" && w.folder_id !== view.folder) return false;
    if (!view.q) return true;
    const q = view.q.toLowerCase();
    return [w.name, w.purpose, w.rider_notes, w.coach_notes, folderName(w.folder_id), ...Object.values(w.translations || {}).flatMap((t) => [t.name, t.purpose, t.rider_notes]), ...(w.exercises || []).map((e) => e.name)].some((s) => s && String(s).toLowerCase().includes(q));
  }
  function tabs(list, current, onPick, label) {
    return h("div", { class: "lucy-tabs", role: "tablist", "aria-label": label }, list.map(([k, name]) => h("button", { type: "button", class: "lucy-tab", role: "tab", "aria-selected": String(k === current), onclick: () => onPick(k) }, h("span", { "data-label": name }, name))));
  }
  function select(choices, current, onChange, label, cls) {
    return h("label", { class: "lucy-field lib-select" + (cls ? " " + cls : "") }, h("span", { class: "lib-visually-hidden" }, label),
      h("select", { "aria-label": label, onchange: (e) => onChange(e.target.value) }, choices.map(([v, name]) => { const o = h("option", { value: v }, name); if (v === current) o.selected = true; return o; })), icon("CaretDown"));
  }
  function renderList(box) {
    const search = h("label", { class: "lucy-search" }, icon("Search"), h("input", { type: "search", placeholder: "Search workouts, notes, exercises", value: view.q, "aria-label": "Search the library", oninput: (e) => { view.q = e.target.value; drawResults(); } }));
    const folderChoices = [["all", "All Folders"], ...lib.folders.map((f) => [f.id, f.name])];
    const controls = h("div", { class: "lib-controls" }, search,
      h("div", { class: "lib-filters" }, tabs(SPORTS, view.sport, (k) => { view.sport = k; render(); }, "Sport"), select(folderChoices, view.folder, (v) => { view.folder = v; drawResults(); }, "Folder")));
    const results = h("div", { class: "lib-results" });
    box.replaceChildren(controls, results);
    function drawResults() {
      const list = lib.workouts.filter(matches);
      if (!lib.workouts.length) { results.replaceChildren(empty("No workouts yet", "Build your first one, or bring yours over from TrainingPeaks.", h("div", { class: "lib-actions" }, button("Import", { iconName: "Upload", onclick: () => go("import") }), button("New Workout", { iconName: "Plus", primary: true, onclick: () => go("new") })))); return; }
      if (!list.length) { results.replaceChildren(empty("No workouts match", view.q ? `Nothing in the library says "${view.q}".` : "No workout in this folder for this sport.", button("Show All Workouts", { onclick: () => { view.q = ""; view.sport = "all"; view.folder = "all"; render(); } }))); return; }
      const folders = [...lib.folders.map((f) => f.id), ...new Set(list.map((w) => w.folder_id).filter((id) => !lib.folders.some((f) => f.id === id)))];
      results.replaceChildren(...folders.map((fid) => {
        const mine = list.filter((w) => w.folder_id === fid).sort((a, b) => (b.used || 0) - (a.used || 0) || a.name.localeCompare(b.name));
        if (!mine.length) return null;
        return section(folderName(fid), `${mine.length} ${mine.length === 1 ? "Workout" : "Workouts"}`, h("div", { class: "lib-grid" }, mine.map(card)));
      }).filter(Boolean));
      setCount(`${list.length} of ${lib.workouts.length}`);
    }
    drawResults();
  }

  // ---------- #library/<id> ----------
  function stepRows(w) {
    return (w.steps || []).map((s) => {
      const part = s.repeat ? s.work : s, z = zoneOf(part.power_pct_low != null ? (+part.power_pct_low + +(part.power_pct_high ?? part.power_pct_low)) / 2 : null);
      const name = s.repeat ? `${s.repeat} × ${short(+s.work.minutes)}` : (KINDS.find(([k]) => k === s.kind) || [, "Steady"])[1];
      const total = s.repeat ? s.repeat * ((+s.work.minutes || 0) + (+(s.rest || {}).minutes || 0)) : +s.minutes;
      const target = [band(part), part.cadence_rpm ? `${part.cadence_rpm} rpm` : null].filter(Boolean).join(" · ") || null;
      return {
        steps: [{
          name, value: clock(total), target, note: part.notes || null,
          zone: z ? { level: z, color: zoneColour(z), label: `Zone ${z} of 6` } : null,
          facts: [z ? ["Zone", ZONES[z]] : null, s.repeat ? ["Each", clock(+s.work.minutes)] : null, s.repeat && s.rest ? ["Between", `${clock(+s.rest.minutes)}${band(s.rest) ? ` at ${band(s.rest)}` : ""}`] : null, part.cadence_rpm ? ["Cadence", `${part.cadence_rpm} rpm`] : null, s.repeat && s.rest && s.rest.notes ? ["Between, how", s.rest.notes] : null].filter(Boolean),
        }],
      };
    });
  }
  function renderDetail(box, w) {
    const mins = minutesOf(w), tss = tssOf(w), langs = langsOf(w);
    if (!view.lang || !langs.includes(view.lang)) view.lang = w.lang || "en";
    const said = words(w, view.lang);
    const facts = h("div", { class: "lucy-chips is-facts" },
      fact(SPORT_ICON[w.sport] || "Bike", SPORT_NAME[w.sport] || w.sport), mins ? fact("Clock", clock(mins)) : null, tss != null ? fact("Lightning", `≈ ${tss} TSS`) : null,
      fact("Folder", folderName(w.folder_id)), w.source && w.source.kind === "trainingpeaks" ? chip("From TrainingPeaks", "is-sky") : w.source && w.source.kind === "zwo" ? chip("From a .zwo file", "is-sky") : null,
      w.used ? chip(`Given ${w.used} ${w.used === 1 ? "time" : "times"}`, "is-muted") : null);
    const parts = [facts];
    if (w.sport !== "strength" && (w.steps || []).length) {
      const chart = h("div", { class: "lib-structure" }), list = h("div");
      lucyPart.structure(chart, { steps: bars(w) });
      lucyPart.steps(list, { parts: stepRows(w), cap: false });
      parts.push(section("Structure", mins ? clock(mins) : null, h("div", { class: "lucy-card lib-pad" }, chart), list));
    }
    if ((w.exercises || []).length) {
      parts.push(section("Exercises", `${w.exercises.length}`, h("div", { class: "lucy-list" }, w.exercises.map((e) => {
        const sub = [reps(e), e.rest_s ? `${e.rest_s} s rest` : null, e.notes].filter(Boolean).join(" · ");
        return e.video
          ? h("a", { class: "lucy-row", href: e.video, target: "_blank", rel: "noopener" }, h("span", { class: "lucy-row-body" }, h("span", {}, e.name), sub ? h("span", {}, sub) : null), h("span", { class: "lucy-row-end" }, icon("Play")))
          : h("div", { class: "lucy-row" }, h("span", { class: "lucy-row-body" }, h("span", {}, e.name), sub ? h("span", {}, sub) : null));
      }))));
    }
    const forRider = h("div", { class: "lucy-card lib-pad lib-words" },
      said.purpose ? h("p", { class: "lucy-text" }, said.purpose) : null,
      said.rider_notes ? h("p", { class: "lucy-text lib-quiet" }, said.rider_notes) : null,
      !said.purpose && !said.rider_notes ? h("p", { class: "lucy-caption" }, "Nothing written for the athlete yet.") : null);
    parts.push(section("For the Athlete", langs.length > 1 ? tabs(langs.map((k) => [k, langName(k)]), view.lang, (k) => { view.lang = k; render(); }, "Language") : langName(langs[0]), forRider));
    parts.push(section("Coach Notes", h("span", { class: "lib-private" }, icon("Lock"), h("span", {}, "Only You")),
      h("div", { class: "lucy-card lib-pad" }, w.coach_notes ? h("p", { class: "lucy-text" }, w.coach_notes) : h("p", { class: "lucy-caption" }, "No notes."))));
    const vids = w.videos || [];
    parts.push(section("Videos", vids.length ? `${vids.length}` : null, vids.length
      ? h("div", { class: "lucy-list" }, vids.map((v) => h("a", { class: "lucy-row", href: v.url, target: "_blank", rel: "noopener" }, h("span", { class: "lucy-row-lead" }, h("span", { class: "lucy-tile" }, icon("Play", "m"))), h("span", { class: "lucy-row-body" }, h("span", {}, v.title || hostOf(v.url)), h("span", {}, hostOf(v.url))), h("span", { class: "lucy-row-end" }, icon("Out")))))
      : h("div", { class: "lucy-card lib-pad lib-row" }, h("p", { class: "lucy-caption" }, "No videos yet: a link shows how a drill or an exercise is done."), button("Add a Video", { iconName: "Plus", onclick: () => go(`${w.id}/edit`) }))));
    box.replaceChildren(...parts);
  }
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };

  // ---------- Give to an athlete: the coach's request, for Lucy in the chat ----------
  function riders() { const d = window.ZEVEN_DATA && window.ZEVEN_DATA.datasets; return d && d.riders ? d.riders.rows.map((r) => ({ id: r.rider_id, name: r.name, plan: r.plan_changes !== false })).filter((r) => r.name).sort((a, b) => a.name.localeCompare(b.name)) : []; }
  // what Lucy needs to draft it: the session whole, as her own steps, since she can't read this library yet
  function request(w, rider, date, note) {
    const said = words(w, null), lines = [
      `Lucy, from my workout library: put "${w.name}" on ${rider}'s plan on ${dayName(date)} (${date}). Draft it and show me before you change anything.`,
      `Sport: ${SPORT_NAME[w.sport] || w.sport}${minutesOf(w) ? `, ${clock(minutesOf(w))}` : ""}.`,
      said.purpose ? `Purpose: ${said.purpose}` : null,
      said.rider_notes ? `For ${rider}: ${said.rider_notes}` : null,
      note ? `This time: ${note}` : null,
      (w.videos || []).length ? `Videos: ${w.videos.map((v) => `${v.title || "video"} ${v.url}`).join(" · ")}` : null,
      w.sport !== "strength" && (w.steps || []).length ? `Steps (Lucy's own form): ${JSON.stringify(w.steps)}` : null,
      (w.exercises || []).length ? `Exercises: ${JSON.stringify(w.exercises)}` : null,
    ];
    return lines.filter(Boolean).join("\n");
  }
  function giveDialog(w) {
    const list = riders(), first = plusDays(todayIso(), 1);
    let rider = list.length ? list[0].id : null, date = first, note = "";
    const dlg = h("dialog", { class: "lucy-dialog lib-dialog", "aria-label": "Give to an Athlete" });
    const close = h("button", { type: "button", class: "lucy-close", "aria-label": "Close" }, icon("X", "m"));
    const cal = h("div"), out = h("div", { class: "lib-out" }), whenLine = h("span", { class: "lucy-caption" }, dayName(date));
    lucyPart.calendar(cal, { value: asDay(date), min: asDay(todayIso()), locale: "en-GB", weekStartsOn: 1, onPick: (d) => { date = typeof d === "string" ? d : isoOf(d); whenLine.textContent = dayName(date); } });
    const copyIt = async () => {
      const r = list.find((x) => x.id === rider), text = request(w, r ? r.name : "the athlete", date, note);
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { ok = false; }
      const area = h("textarea", { class: "lib-copy", readonly: true, rows: 6, "aria-label": "The request" }); area.value = text;
      out.replaceChildren(h("p", { class: "lucy-caption" }, ok ? "Copied. Paste it in the chat: Lucy drafts it and asks before anything changes." : "Copy this and paste it in the chat: Lucy drafts it and asks before anything changes."), h("div", { class: "lucy-field lib-area" }, area));
      if (!ok) { area.focus(); area.select(); }
      if (ok) lucyPart.toast("Copied for Lucy", { kind: "good", small: true });
    };
    // Add to Plan saves it on the rider's Lucy plan (nothing reaches a device); where Lucy isn't here or the
    // rider doesn't let their coach change the plan, the request is copied for the chat instead
    const save = button("Add to Plan", { iconName: "CalendarPlus", primary: true, onclick: async () => {
      const r = list.find((x) => x.id === rider);
      if (!r) return;
      save.disabled = true;
      try {
        await addToPlan(r.id, w, date, note);
        lucyPart.toast(`On ${r.name}'s plan, ${dayName(date)}`, { kind: "good", small: true });
        dlg.close();
      } catch (e) {
        out.replaceChildren(h("p", { class: "lucy-caption" }, `Not saved: ${String((e && e.message) || e).slice(0, 200)}`));
        save.disabled = false;
      }
    } });
    const copy = button("Copy for Lucy", { iconName: "Copy", onclick: copyIt });
    const which = () => { const r = list.find((x) => x.id === rider); const can = false; /* plugin build: as canWrite (was: !!window.CoachLucy && r && r.plan) */ save.hidden = !can; copy.className = "lucy-button" + (can ? "" : " is-primary"); };
    dlg.append(h("header", {}, h("h2", {}, `Give "${w.name}"`), close),
      h("div", { class: "lib-dialog-body" },
        list.length ? h("div", { class: "lib-field" }, h("span", { class: "lucy-label" }, "Athlete"), select(list.map((r) => [r.id, r.name]), rider, (v) => { rider = v; which(); }, "Athlete")) : h("p", { class: "lucy-caption" }, "No athletes yet."),
        h("div", { class: "lib-field" }, h("span", { class: "lib-row" }, h("span", { class: "lucy-label" }, "Day"), whenLine), cal),
        h("div", { class: "lib-field" }, h("span", { class: "lucy-label" }, "A note for this time"), h("label", { class: "lucy-field" }, h("input", { type: "text", placeholder: "Optional", oninput: (e) => { note = e.target.value; } }))),
        out,
        h("div", { class: "lib-actions" }, copy, save)));
    which();
    document.body.append(dlg);
    dlg.addEventListener("close", () => dlg.remove());
    lucyPart.dialog(dlg);
  }


  // ---------- a library workout as Lucy's Draft_Workout input, for one rider and day ----------
  // Lucy's steps take half a minute at least: a shorter effort (an 8" sprint) keeps its length in its note and
  // gives the rest of the half minute back from the recovery after it, so the session lasts what it did.
  const SPORT_LUCY = { ride: "cycling", run: "running", strength: "strength" };
  const cap = (t, n) => (t == null ? t : String(t).length > n ? String(t).slice(0, n - 1) + "…" : String(t));
  function lucyStep(s) {
    const o = { kind: s.kind || "steady", minutes: Math.round((+s.minutes || 0) * 100) / 100 };
    if (s.power_pct_low != null) { o.power_pct_low = +s.power_pct_low; o.power_pct_high = +(s.power_pct_high ?? s.power_pct_low); }
    if (s.cadence_rpm) o.cadence_rpm = Math.min(140, Math.max(30, Math.round(+s.cadence_rpm)));
    if (s.notes) o.notes = cap(s.notes, 200);
    return o;
  }
  function stepsForLucy(steps) {
    const out = [];
    for (const s of steps || []) {
      if (s && s.repeat) {
        const work = lucyStep(s.work), rest = s.rest && +s.rest.minutes > 0 ? lucyStep(s.rest) : null;
        if (work.minutes < 0.5) {
          const secs = Math.round(work.minutes * 60), give = 0.5 - work.minutes;
          work.notes = cap(`${secs} s ${work.kind === "interval" ? "hard" : ""}, then easy to the end of the 30 s${work.notes ? ". " + work.notes : ""}`.replace(/\s+,/, ","), 200);
          work.minutes = 0.5;
          if (rest) rest.minutes = Math.max(0.5, Math.round((rest.minutes - give) * 100) / 100);
        }
        if (rest && rest.minutes < 0.5) rest.minutes = 0.5;
        out.push(rest ? { repeat: Math.min(30, +s.repeat || 1), work, rest } : { repeat: Math.min(30, +s.repeat || 1), work });
      } else if (s && +s.minutes > 0) {
        const one = lucyStep(s);
        if (one.minutes < 0.5) { one.notes = cap(`${Math.round(one.minutes * 60)} s${one.notes ? ". " + one.notes : ""}`, 200); one.minutes = 0.5; }
        out.push(one);
      }
    }
    return out;
  }
  function toDraft(w, date, note) {
    const said = words(w, null);
    const vids = [...(w.videos || []).filter((v) => v.url).map((v) => `${v.title || "Video"}: ${v.url}`), ...(w.exercises || []).filter((e) => e.video).map((e) => `${e.name}: ${e.video}`)];
    const input = {
      planned_date: date, name: cap(said.name, 80), sport: SPORT_LUCY[w.sport] || "other",
      description: cap([note, said.rider_notes, vids.length ? "Videos\n" + vids.join("\n") : null].filter(Boolean).join("\n\n"), 1000) || undefined,
      purpose: cap(said.purpose, 200) || undefined,
    };
    if (w.sport === "strength") {
      const ex = (w.exercises || []).filter((e) => e.name).slice(0, 30).map((e) => { const o = { name: cap(e.name, 80) }; if (e.sets) o.sets = Math.round(e.sets); if (e.reps) o.reps = Math.round(e.reps); if (e.seconds) o.seconds = +e.seconds; if (e.rest_s) o.rest_s = +e.rest_s; if (e.notes) o.notes = cap(e.notes, 200); return o; });
      if (ex.length) input.exercises = ex;
      input.minutes = 45;
    } else {
      const st = stepsForLucy(w.steps);
      if (st.length) input.steps = st.slice(0, 40); else input.minutes = Math.max(1, Math.round(minutesOf(w) || 60));
    }
    for (const k of Object.keys(input)) if (input[k] === undefined) delete input[k];
    return input;
  }
  // saved on the rider's plan through Lucy (Draft_Workout: the plan only, nothing reaches a device)
  async function addToPlan(riderId, w, date, note) {
    const lucy = window.CoachLucy;
    if (!lucy) throw new Error("Open this page in Claude, with Lucy connected, to add to a plan.");
    const a = await lucy.call("Draft_Workout", { kind: "athlete", id: riderId, input: toDraft(w, date, note) });
    if (a && (a.status === "refused" || a.error)) throw new Error(String(a.reason || a.error || "Lucy refused it"));
    const at = lib.workouts.findIndex((x) => x.id === w.id);
    if (at >= 0) { lib.workouts[at].used = (lib.workouts[at].used || 0) + 1; keep(); }
    return a;
  }

  // ---------- the editor ----------
  const BLANK = { warmup: [50, 60], steady: [56, 65], interval: [95, 105], recovery: [45, 55], cooldown: [45, 55] };
  function blankStep(kind = "steady", sport = "ride") { const [lo, hi] = BLANK[kind] || BLANK.steady; return sport === "ride" ? { kind, minutes: 10, power_pct_low: lo, power_pct_high: hi } : { kind, minutes: 10 }; }
  function renderEditor(box, original) {
    const w = original ? clone(original) : { id: uid(), folder_id: view.folder !== "all" ? view.folder : (lib.folders[0] || {}).id, sport: view.sport !== "all" ? view.sport : "ride", name: "", purpose: "", rider_notes: "", coach_notes: "", lang: "en", translations: {}, steps: [], exercises: [], videos: [], source: { kind: "lucy" }, used: 0 };
    if (!w.steps) w.steps = []; if (!w.exercises) w.exercises = []; if (!w.videos) w.videos = []; if (!w.translations) w.translations = {};
    if (!original && w.sport !== "strength" && !w.steps.length) w.steps = [blankStep("warmup", w.sport), blankStep("steady", w.sport), blankStep("cooldown", w.sport)];
    let lang = w.lang || "en";
    const preview = h("div", { class: "lib-structure" }), total = h("span", { class: "lucy-caption" });
    const field = (label, input, hint) => h("div", { class: "lib-field" }, h("span", { class: "lucy-label" }, label), input, hint ? h("span", { class: "lucy-caption" }, hint) : null);
    const text = (value, onInput, placeholder, size) => h("label", { class: "lucy-field" + (size ? " " + size : "") }, h("input", { type: "text", value: value || "", placeholder: placeholder || "", oninput: (e) => onInput(e.target.value) }));
    const numberIn = (value, onInput, label, unit, step) => h("label", { class: "lucy-field is-m lib-num" }, h("input", { type: "number", inputmode: "decimal", min: 0, step: step || 1, value: value ?? "", "aria-label": label, placeholder: "–", oninput: (e) => onInput(num(e.target.value)) }), unit ? h("span", { class: "lucy-caption" }, unit) : null);
    const area = (value, onInput, placeholder, rows = 3) => h("label", { class: "lucy-field lib-area" }, h("textarea", { rows, placeholder: placeholder || "", oninput: (e) => onInput(e.target.value) }, value || ""));
    const small = (iconName, label, onclick) => h("button", { type: "button", class: "lucy-head-button", "aria-label": label, title: label, onclick }, icon(iconName));

    function redrawPreview() {
      const b = bars(w), m = minutesOf(w), t = tssOf(w);
      if (b.length) lucyPart.structure(preview, { steps: b }); else preview.replaceChildren();
      total.textContent = [m ? clock(m) : null, t != null ? `≈ ${t} TSS` : null].filter(Boolean).join(" · ");
    }
    // one step's inputs: its kind, minutes, power band and cadence (a ride), what to do
    function stepInputs(s, onChange, { kind = true } = {}) {
      return h("div", { class: "lib-step-in" },
        kind ? select(KINDS, s.kind || "steady", (v) => { s.kind = v; onChange(); }, "Kind", "is-m") : null,
        numberIn(s.minutes, (v) => { s.minutes = v; onChange(); }, "Minutes", "min", 0.25),
        w.sport === "ride" ? numberIn(s.power_pct_low, (v) => { s.power_pct_low = v; onChange(); }, "From", "%", 1) : null,
        w.sport === "ride" ? numberIn(s.power_pct_high, (v) => { s.power_pct_high = v; onChange(); }, "To", "% FTP", 1) : null,
        w.sport === "ride" ? numberIn(s.cadence_rpm, (v) => { s.cadence_rpm = v || undefined; onChange(); }, "Cadence", "rpm", 1) : null,
        h("label", { class: "lucy-field is-m lib-grow" }, h("input", { type: "text", value: s.notes || "", placeholder: w.sport === "run" ? "Pace or effort, what to do" : "What to do", "aria-label": "Notes", oninput: (e) => { s.notes = e.target.value || undefined; } })));
    }
    const stepsBox = h("div", { class: "lib-steps" });
    function drawSteps() {
      stepsBox.replaceChildren(...w.steps.map((s, i) => {
        const tools = h("div", { class: "lib-tools" },
          small("ArrowUp", "Move up", () => { if (i) { [w.steps[i - 1], w.steps[i]] = [w.steps[i], w.steps[i - 1]]; drawSteps(); } }),
          small("ArrowDown", "Move down", () => { if (i < w.steps.length - 1) { [w.steps[i + 1], w.steps[i]] = [w.steps[i], w.steps[i + 1]]; drawSteps(); } }),
          small("Trash", "Remove", () => { w.steps.splice(i, 1); drawSteps(); }));
        if (s.repeat) {
          return h("div", { class: "lucy-card lib-step is-repeat" },
            h("div", { class: "lib-step-head" }, icon("Repeat"), h("span", { class: "lucy-label" }, "Repeat"), numberIn(s.repeat, (v) => { s.repeat = Math.max(1, Math.round(v || 1)); redrawPreview(); }, "Times", "×", 1), tools),
            h("div", { class: "lib-step-sub" }, h("span", { class: "lucy-caption" }, "Work"), stepInputs(s.work, redrawPreview, { kind: false })),
            h("div", { class: "lib-step-sub" }, h("span", { class: "lucy-caption" }, "Between"), stepInputs(s.rest, redrawPreview, { kind: false })));
        }
        return h("div", { class: "lucy-card lib-step" }, h("div", { class: "lib-step-head" }, stepInputs(s, redrawPreview), tools));
      }));
      redrawPreview();
    }
    const exBox = h("div", { class: "lib-steps" });
    function drawExercises() {
      exBox.replaceChildren(...w.exercises.map((e, i) => h("div", { class: "lucy-card lib-step" },
        h("div", { class: "lib-step-head" },
          h("label", { class: "lucy-field is-m lib-grow" }, h("input", { type: "text", value: e.name || "", placeholder: "Exercise", "aria-label": "Exercise", oninput: (ev) => { e.name = ev.target.value; } })),
          numberIn(e.sets, (v) => { e.sets = v || undefined; }, "Sets", "sets", 1), numberIn(e.reps, (v) => { e.reps = v || undefined; }, "Reps", "reps", 1), numberIn(e.seconds, (v) => { e.seconds = v || undefined; }, "Seconds", "s", 5), numberIn(e.rest_s, (v) => { e.rest_s = v || undefined; }, "Rest", "s rest", 5),
          h("div", { class: "lib-tools" }, small("ArrowUp", "Move up", () => { if (i) { [w.exercises[i - 1], w.exercises[i]] = [w.exercises[i], w.exercises[i - 1]]; drawExercises(); } }), small("Trash", "Remove", () => { w.exercises.splice(i, 1); drawExercises(); }))),
        h("div", { class: "lib-step-head" },
          h("label", { class: "lucy-field is-m lib-grow" }, h("input", { type: "text", value: e.notes || "", placeholder: "How to do it", "aria-label": "Notes", oninput: (ev) => { e.notes = ev.target.value || undefined; } })),
          h("label", { class: "lucy-field is-m lib-grow" }, h("input", { type: "url", value: e.video || "", placeholder: "Video link", "aria-label": "Video link", oninput: (ev) => { e.video = ev.target.value || undefined; } }))))));
    }
    const vidBox = h("div", { class: "lib-steps" });
    function drawVideos() {
      vidBox.replaceChildren(...w.videos.map((v, i) => h("div", { class: "lucy-card lib-step" }, h("div", { class: "lib-step-head" },
        h("label", { class: "lucy-field is-m lib-grow" }, h("input", { type: "text", value: v.title || "", placeholder: "Title", "aria-label": "Video title", oninput: (e) => { v.title = e.target.value; } })),
        h("label", { class: "lucy-field is-m lib-grow2" }, h("input", { type: "url", value: v.url || "", placeholder: "https://", "aria-label": "Video link", oninput: (e) => { v.url = e.target.value; } })),
        h("div", { class: "lib-tools" }, small("Trash", "Remove", () => { w.videos.splice(i, 1); drawVideos(); }))))));
    }
    // the words for the athlete, a language at a time: the workout's own language, then its translations
    const wordsBox = h("div", { class: "lib-words-in" });
    function drawWords() {
      const own = lang === (w.lang || "en"), t = own ? w : (w.translations[lang] ||= { name: "", purpose: "", rider_notes: "" });
      wordsBox.replaceChildren(...[
        h("div", { class: "lib-row" }, tabs(LANGS, lang, (k) => { lang = k; drawWords(); }, "Language"), own ? h("span", { class: "lucy-caption" }, "The workout's own language") : h("span", { class: "lucy-caption" }, "Empty fields read as the workout's own words")),
        own ? null : field("Name", text(t.name, (v) => { t.name = v; }, w.name)),
        field("What It's For", area(t.purpose, (v) => { t.purpose = v; }, own ? "The purpose, in a sentence" : w.purpose, 2)),
        field("How to Do It", area(t.rider_notes, (v) => { t.rider_notes = v; }, own ? "What the athlete reads before and during the session" : w.rider_notes, 4))].filter(Boolean));
    }
    const sportTabs = () => tabs(SPORTS.slice(1), w.sport, (k) => { if (k === w.sport) return; w.sport = k; if (k === "strength") { if (!w.exercises.length) w.exercises = [{ name: "", sets: 3, reps: 10 }]; } else { if (!w.steps.length) w.steps = [blankStep("warmup", k), blankStep("steady", k), blankStep("cooldown", k)]; if (k === "run") for (const b of flat(w.steps)) { delete b.power_pct_low; delete b.power_pct_high; delete b.cadence_rpm; } } drawAll(); }, "Sport");
    const folderPick = () => {
      const choices = [...lib.folders.map((f) => [f.id, f.name]), ["__new", "New Folder…"]];
      return select(choices, w.folder_id, (v) => { if (v === "__new") { const name = (prompt("Name of the new folder") || "").trim(); if (name) { const f = { id: "f-" + uid().slice(2), name }; lib.folders.push(f); w.folder_id = f.id; } drawAll(); } else w.folder_id = v; }, "Folder");
    };
    const save = () => {
      if (!String(w.name || "").trim()) { lucyPart.toast("Give the workout a name"); box.querySelector("input")?.focus(); return; }
      w.name = w.name.trim();
      if (w.sport === "strength") w.steps = []; else w.exercises = w.exercises.filter((e) => e.name);
      w.exercises = w.exercises.filter((e) => e.name); w.videos = w.videos.filter((v) => v.url);
      for (const [k, t] of Object.entries(w.translations)) if (!t.name && !t.purpose && !t.rider_notes) delete w.translations[k];
      w.updated_at = todayIso();
      const at = lib.workouts.findIndex((x) => x.id === w.id);
      if (at >= 0) lib.workouts[at] = w; else lib.workouts.unshift(w);
      keep();
      lucyPart.toast(original ? "Saved" : "Added to your library", { kind: "good", small: true });
      go(w.id);
    };
    function drawAll() {
      const isStrength = w.sport === "strength";
      box.replaceChildren(
        section("Workout", null, h("div", { class: "lucy-card lib-pad lib-form" },
          field("Name", text(w.name, (v) => { w.name = v; setTitle(v || "New Workout"); }, "Threshold 3×12'")),
          h("div", { class: "lib-two" }, field("Sport", sportTabs()), field("Folder", folderPick())))),
        isStrength
          ? section("Exercises", button("Add Exercise", { iconName: "Plus", onclick: () => { w.exercises.push({ name: "", sets: 3, reps: 10 }); drawExercises(); } }), exBox)
          : section("Steps", total, h("div", { class: "lucy-card lib-pad" }, preview), stepsBox,
            h("div", { class: "lib-actions is-start" }, button("Add Step", { iconName: "Plus", onclick: () => { w.steps.splice(Math.max(0, w.steps.length - 1), 0, blankStep("steady", w.sport)); drawSteps(); } }), button("Add Repeat", { iconName: "Repeat", onclick: () => { w.steps.splice(Math.max(0, w.steps.length - 1), 0, { repeat: 4, work: blankStep("interval", w.sport), rest: { ...blankStep("recovery", w.sport), minutes: 3, ...(w.sport === "ride" ? { power_pct_low: 45, power_pct_high: 55 } : {}) } }); drawSteps(); } }))),
        section("For the Athlete", null, h("div", { class: "lucy-card lib-pad lib-form" }, wordsBox)),
        section("Coach Notes", h("span", { class: "lib-private" }, icon("Lock"), h("span", {}, "Only You")), h("div", { class: "lucy-card lib-pad lib-form" }, area(w.coach_notes, (v) => { w.coach_notes = v; }, "What you want to remember: who it suits, what to check afterwards", 3))),
        section("Videos", button("Add Video", { iconName: "Plus", onclick: () => { w.videos.push({ title: "", url: "" }); drawVideos(); } }), vidBox),
        h("div", { class: "lib-actions lib-save" },
          original ? button("Delete", { iconName: "Trash", cls: "is-warning", onclick: () => { if (!confirm(`Delete "${original.name}" from your library?`)) return; lib.workouts = lib.workouts.filter((x) => x.id !== original.id); keep(); lucyPart.toast("Deleted", { small: true }); go(""); } }) : null,
          h("span", { class: "lib-grow" }),
          button("Cancel", { onclick: () => go(original ? original.id : "") }), button(original ? "Save" : "Add to Library", { primary: true, onclick: save })));
      if (isStrength) drawExercises(); else drawSteps();
      drawWords(); drawVideos();
    }
    drawAll();
  }

  // ---------- import: TrainingPeaks calendar through Lucy, or .zwo files ----------
  // TrainingPeaks' own step line, as Lucy reads it from the calendar:
  //   "30' warmup @ 50-60% FTP · 4x(0.13' active @ 200-300% FTP + 4' rest @ 50-60% FTP/85-100 rpm) · 71.93' active @ 56-65% FTP/85-100 rpm"
  function fromTpStep(text) {
    const m = String(text).trim().match(/^([\d.]+)'\s*([a-z]+)?\s*(?:@\s*([\d.]+)(?:\s*-\s*([\d.]+))?\s*%\s*FTP)?(?:\s*\/\s*([\d.]+)(?:\s*-\s*([\d.]+))?\s*rpm)?/i);
    if (!m) return null;
    const word = (m[2] || "").toLowerCase(), lo = num(m[3]), hi = num(m[4]) ?? lo, cad = m[5] ? Math.round(((+m[5]) + (+(m[6] || m[5]))) / 2) : undefined;
    const kind = word.startsWith("warm") ? "warmup" : word.startsWith("cool") ? "cooldown" : word === "rest" || word === "recovery" ? "recovery" : lo != null && lo >= 76 ? "interval" : "steady";
    const s = { kind, minutes: Math.round(+m[1] * 100) / 100 };
    if (lo != null) { s.power_pct_low = lo; s.power_pct_high = hi; }
    if (cad) s.cadence_rpm = cad;
    return s;
  }
  function fromTpLine(line) {
    const out = [];
    for (const seg of String(line || "").split(/\s+·\s+/)) {
      const rep = seg.match(/^(\d+)\s*x\s*\((.*)\)$/i);
      if (rep) { const [a, b] = rep[2].split(/\s+\+\s+/); const work = fromTpStep(a), rest = b ? fromTpStep(b) : null; if (work) out.push(rest ? { repeat: +rep[1], work, rest } : { repeat: +rep[1], work, rest: { kind: "recovery", minutes: 0 } }); }
      else { const s = fromTpStep(seg); if (s) out.push(s); }
    }
    return out;
  }
  // a Zwift workout file: its blocks to Lucy's steps (a ride's power is a share of FTP; a run's is of threshold pace, kept as a note)
  function fromZwo(xmlText, fileName) {
    const doc = new DOMParser().parseFromString(xmlText, "application/xml");
    if (doc.querySelector("parsererror")) return null;
    const run = /run/i.test((doc.querySelector("sportType") || {}).textContent || "");
    const p = (el, a) => { const v = el.getAttribute(a); return v == null ? null : Math.round(parseFloat(v) * 100); };
    const mins = (s) => Math.round((parseFloat(s) / 60) * 100) / 100;
    const target = (lo, hi) => (run ? (lo != null ? { notes: `${lo === hi || hi == null ? lo : `${lo}–${hi}`} % threshold pace` } : {}) : lo != null ? { power_pct_low: Math.min(lo, hi ?? lo), power_pct_high: Math.max(lo, hi ?? lo) } : {});
    const steps = [];
    for (const el of [...((doc.querySelector("workout") || {}).children || [])]) {
      const tag = el.tagName, cad = el.getAttribute("Cadence") ? { cadence_rpm: Math.round(+el.getAttribute("Cadence")) } : {};
      if (tag === "IntervalsT") {
        const work = { kind: "interval", minutes: mins(el.getAttribute("OnDuration")), ...target(p(el, "OnPower") ?? p(el, "PowerOnLow"), p(el, "OnPower") ?? p(el, "PowerOnHigh")), ...cad };
        const rest = { kind: "recovery", minutes: mins(el.getAttribute("OffDuration")), ...target(p(el, "OffPower") ?? p(el, "PowerOffLow"), p(el, "OffPower") ?? p(el, "PowerOffHigh")) };
        steps.push({ repeat: +el.getAttribute("Repeat") || 1, work, rest });
      } else if (el.getAttribute("Duration")) {
        const kind = tag === "Warmup" ? "warmup" : tag === "Cooldown" ? "cooldown" : tag === "FreeRide" ? "steady" : null;
        const lo = p(el, "PowerLow") ?? p(el, "Power"), hi = p(el, "PowerHigh") ?? p(el, "Power");
        const mid = lo != null ? (lo + (hi ?? lo)) / 2 : null;
        steps.push({ kind: kind || (mid != null && mid >= 76 ? "interval" : mid != null && mid < 56 ? "recovery" : "steady"), minutes: mins(el.getAttribute("Duration")), ...target(lo, hi), ...cad, ...(tag === "FreeRide" ? { notes: "Free ride" } : {}) });
      }
    }
    const name = ((doc.querySelector("name") || {}).textContent || fileName.replace(/\.zwo$/i, "")).trim();
    return { name, sport: run ? "run" : "ride", purpose: ((doc.querySelector("description") || {}).textContent || "").trim(), steps };
  }
  function renderImport(box) {
    const found = [];
    let folder = lib.folders[0] ? lib.folders[0].id : null;
    const listBox = h("div"), addBar = h("div", { class: "lib-actions lib-add" });
    function drawFound() {
      if (!found.length) { listBox.replaceChildren(); addBar.replaceChildren(); return; }
      listBox.replaceChildren(section("Found", `${found.filter((f) => f.pick).length} of ${found.length} Picked`, h("div", { class: "lucy-list" }, found.map((f) => {
        const mins = minutesOf(f.w), chart = h("span", { class: "lib-mini" });
        const b = bars(f.w); if (b.length) lucyPart.structure(chart, { steps: b });
        const box2 = h("input", { type: "checkbox", "aria-label": `Import ${f.w.name}`, onchange: (e) => { f.pick = e.target.checked; drawFound(); } }); box2.checked = f.pick;
        const twin = twinOf(f.w);
        return h("label", { class: "lucy-row lib-pick" }, h("span", { class: "lucy-row-lead is-check" }, h("span", { class: "lucy-check" }, box2, icon("Check"))),
          h("span", { class: "lucy-row-body" }, h("span", {}, f.w.name), h("span", {}, [f.from, SPORT_NAME[f.w.sport], mins ? clock(mins) : null, twin ? "Already in the library" : null].filter(Boolean).join(" · "))), chart);
      }))));
      const n = found.filter((f) => f.pick).length;
      addBar.replaceChildren(h("div", { class: "lib-field lib-grow" }, h("span", { class: "lucy-label" }, "Into Folder"), select(lib.folders.map((f) => [f.id, f.name]), folder, (v) => { folder = v; }, "Into folder")),
        button(n ? `Add ${n} to Library` : "Pick Workouts to Add", { primary: true, iconName: "Plus", onclick: () => {
          const picks = found.filter((f) => f.pick);
          if (!picks.length) return;
          for (const f of picks) lib.workouts.unshift({ ...f.w, id: uid(), folder_id: folder, updated_at: todayIso(), used: 0 });
          keep();
          lucyPart.toast(`${picks.length} ${picks.length === 1 ? "workout" : "workouts"} added`, { kind: "good", small: true });
          view.folder = folder; view.sport = "all"; view.q = ""; go("");
        } }));
    }
    const same = (a, b) => String(a).toLowerCase().replace(/[×x]/g, "x").replace(/\s+/g, " ").trim() === String(b).toLowerCase().replace(/[×x]/g, "x").replace(/\s+/g, " ").trim();
    const twinOf = (w) => lib.workouts.find((x) => same(x.name, w.name));
    // a workout already in the library is found but not picked: the coach adds it again only on purpose
    const add = (w, from) => { if (!found.some((f) => same(f.w.name, w.name) && JSON.stringify(f.w.steps) === JSON.stringify(w.steps))) found.push({ w, from, pick: !twinOf(w) }); };

    // From TrainingPeaks: an athlete's TrainingPeaks calendar, as Lucy reads it (Up_Next, read only)
    const list = riders();
    let who = list.length ? list[0].id : null;
    const tpNote = h("div");
    const readTp = button("Read Their Calendar", { iconName: "CalendarPlus", onclick: async () => {
      const lucy = window.CoachLucy;
      if (!lucy || !who) { tpNote.replaceChildren(h("p", { class: "lucy-caption" }, "Open this page in Claude, with Lucy connected, to read a TrainingPeaks calendar.")); return; }
      tpNote.replaceChildren(h("p", { class: "lucy-caption" }, "Reading…"));
      try {
        const a = await lucy.call("Up_Next", { kind: "athlete", id: who, input: {} });
        const doc = (a && a.planned_on_platform) ? a : Object.values(a || {}).find((x) => x && x.planned_on_platform) || a || {};
        const rows = (doc.planned_on_platform || []).filter((r) => r && /trainingpeaks/i.test(r.platform || ""));
        const clean = (s) => String(s || "").replace(/<\/?untrusted[^>]*>/g, "").trim();
        let n = 0;
        for (const r of rows) {
          const sport = /cycl|bike|ride/i.test(r.sport) ? "ride" : /run/i.test(r.sport) ? "run" : /strength/i.test(r.sport) ? "strength" : null;
          if (!sport) continue;
          const steps = sport === "strength" ? [] : fromTpLine(r.steps);
          if (sport !== "strength" && !steps.length) continue;
          add({ name: clean(r.name), sport, purpose: "", rider_notes: clean(r.description || ""), coach_notes: "", lang: "en", translations: {}, steps, exercises: [], videos: [], source: { kind: "trainingpeaks", ref: clean(r.name), imported_at: todayIso() } }, `TrainingPeaks, ${dayName(r.planned_date)}`);
          n++;
        }
        tpNote.replaceChildren(h("p", { class: "lucy-caption" }, n ? `${n} structured ${n === 1 ? "workout" : "workouts"} on their TrainingPeaks calendar, from yesterday to four weeks ahead.` : "No structured workouts on their TrainingPeaks calendar from yesterday to four weeks ahead. Drag the ones you want from your TrainingPeaks library onto their calendar, then read it again."));
        drawFound();
      } catch (e) {
        tpNote.replaceChildren(h("p", { class: "lucy-caption" }, `Lucy didn't answer: ${String((e && e.message) || e).slice(0, 160)}`));
      }
    } });
    // From .zwo files: dropped or picked, as many at once as the coach likes
    const zwoNote = h("span", { class: "lucy-caption lib-strong" });
    const readFiles = async (files) => {
      let ok = 0, bad = [];
      for (const f of files) { if (!/\.zwo$/i.test(f.name)) { bad.push(f.name); continue; } const w = fromZwo(await f.text(), f.name); if (!w || !w.steps.length) { bad.push(f.name); continue; } add({ ...w, rider_notes: "", coach_notes: "", lang: "en", translations: {}, exercises: [], videos: [], source: { kind: "zwo", ref: f.name, imported_at: todayIso() } }, f.name); ok++; }
      zwoNote.replaceChildren(h("span", {}, [ok ? `${ok} read` : null, bad.length ? `${bad.length} not read (${bad.slice(0, 3).join(", ")}${bad.length > 3 ? "…" : ""})` : null].filter(Boolean).join(" · ")));
      drawFound();
    };
    const input = h("input", { type: "file", accept: ".zwo", multiple: true, class: "lib-visually-hidden", onchange: (e) => readFiles([...e.target.files]) });
    const drop = h("label", { class: "lucy-card lib-drop" }, input, h("span", { class: "lucy-tile" }, icon("FileUp", "m")), h("span", { class: "lib-drop-words" }, h("span", { class: "lucy-label" }, "Drop .zwo files here"), h("span", { class: "lucy-caption" }, "or press to pick them. In TrainingPeaks: open a workout on the calendar, Export, .zwo."), zwoNote));
    for (const ev of ["dragover", "dragenter"]) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("is-over"); });
    for (const ev of ["dragleave", "drop"]) drop.addEventListener(ev, () => drop.classList.remove("is-over"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); readFiles([...(e.dataTransfer.files || [])]); });

    box.replaceChildren(
      h("div", { class: "lucy-pair" },
        section("From TrainingPeaks", null, h("div", { class: "lucy-card lib-pad lib-form" },
          h("p", { class: "lucy-text lib-quiet" }, "Lucy reads the structured workouts on an athlete's TrainingPeaks calendar, with their steps and descriptions. Put a whole plan or a folder's workouts on one athlete's calendar, then read it here."),
          list.length ? h("div", { class: "lib-field" }, h("span", { class: "lucy-label" }, "Athlete"), select(list.map((r) => [r.id, r.name]), who, (v) => { who = v; }, "Athlete")) : h("p", { class: "lucy-caption" }, "No athletes yet."),
          h("div", { class: "lib-actions is-start" }, readTp), tpNote)),
        section("From .zwo Files", null, drop)),
      listBox, addBar);
  }

  // ---------- the head and the way in ----------
  let headEls = null, countEl = null;
  const setTitle = (t) => { const el = document.getElementById("title"); if (el) el.textContent = t; };
  const setCount = (t) => { if (countEl) { countEl.textContent = t; countEl.hidden = !t; } };
  function head() {
    if (headEls) return headEls;
    const side = document.querySelector(".lucy-pagehead-side");
    const imp = button("Import", { iconName: "Upload", cls: "is-desktop", onclick: () => go("import") }), neu = button("New Workout", { iconName: "Plus", primary: true, cls: "is-desktop", onclick: () => go("new") });
    const give = button("Give to Athlete", { iconName: "CalendarPlus", primary: true, cls: "is-desktop", onclick: () => { const w = byId(route.id); if (w) giveDialog(w); } }), edit = button("Edit", { iconName: "Pencil", cls: "is-desktop", onclick: () => go(`${route.id}/edit`) });
    const pImp = h("button", { type: "button", class: "lucy-head-button is-phone", "aria-label": "Import", onclick: () => go("import") }, icon("Upload")), pNew = h("button", { type: "button", class: "lucy-head-button is-phone", "aria-label": "New Workout", onclick: () => go("new") }, icon("Plus"));
    const pGive = h("button", { type: "button", class: "lucy-head-button is-phone", "aria-label": "Give to Athlete", onclick: () => { const w = byId(route.id); if (w) giveDialog(w); } }, icon("CalendarPlus")), pEdit = h("button", { type: "button", class: "lucy-head-button is-phone", "aria-label": "Edit", onclick: () => go(`${route.id}/edit`) }, icon("Pencil"));
    countEl = h("span", { class: "ph-count", hidden: true });
    headEls = { list: [countEl, imp, neu, pImp, pNew], detail: [edit, give, pEdit, pGive] };
    for (const el of [...headEls.list, ...headEls.detail]) { el.dataset.lib = "1"; el.hidden = true; }
    side.prepend(countEl, imp, neu, edit, give, pImp, pNew, pEdit, pGive);
    return headEls;
  }
  function go(to) { location.hash = to ? `#library/${to}` : "#library"; }
  function parse(rest) {
    const [a, b] = rest.map(decodeURIComponent);
    if (!a) return { view: "list" };
    if (a === "new") return { view: "edit", id: null };
    if (a === "import") return { view: "import" };
    if (b === "edit") return { view: "edit", id: a };
    return { view: "detail", id: a };
  }
  let box = null;
  function render() {
    if (!box) return;
    const els = head();
    for (const el of [...els.list, ...els.detail]) el.hidden = true;
    setCount("");
    const w = route.id ? byId(route.id) : null;
    if ((route.view === "detail" || (route.view === "edit" && route.id)) && !w) { box.replaceChildren(empty("Not in your library", "This workout was deleted or never saved in this browser.", button("Back to Library", { onclick: () => go("") }))); return; }
    if (route.view === "list") { for (const el of els.list) el.hidden = el === countEl; renderList(box); }
    else if (route.view === "detail") { for (const el of els.detail) el.hidden = false; renderDetail(box, w); }
    else if (route.view === "edit") renderEditor(box, w);
    else if (route.view === "import") renderImport(box);
  }
  window.CoachLibrary = {
    // squad.js asks these when the address is #library…
    set(rest) { const next = parse(rest || []); if (next.view !== route.view || next.id !== route.id) view.lang = null; route = next; },
    open(rest, el) { this.set(rest); box = el; render(); },
    leave() { if (headEls) for (const el of [...headEls.list, ...headEls.detail]) el.hidden = true; },
    title() { const w = route.id ? byId(route.id) : null; return route.view === "list" ? "Library" : route.view === "import" ? "Import Workouts" : route.view === "edit" ? (w ? `Edit ${w.name}` : "New Workout") : w ? w.name : "Library"; },
    back() { return route.view === "list" ? null : route.view === "edit" && route.id ? `library/${route.id}` : "library"; },
    // the rider view's Library panel (coach-library.js) reads these: the same workouts, and one way to a plan
    all() { return lib; }, folderName, flat, bars, minutesOf, tssOf, clock, toDraft, addToPlan, card,
    canWrite: () => false, // plugin build: the page only reads; a workout reaches a plan as a request for Lucy in the chat (was: !!window.CoachLucy)
    // for a check outside Claude
    _parse: { fromTpLine, fromZwo },
  };
})();
