// The rider page, read for one of the coach's riders: the rider page's own Calendar (cal.js, with the activity
// analysis of act.js) and Form, Night, Nutrition and Goal. Loaded by rider.html after the rider page's own
// loaders (core.js, plan.js, cp.js) and before act.js and cal.js (they read window.COACH when they load). It adds
// what a coach needs and changes nothing of the rider page itself:
//   - the Overview place: the rider as their coach reads them (rider.js draws it from the squad page's data)
//   - the way back to the squad in every head, and the rider shown under Lucy's lockup in the navigation
//   - the check-in a coach cannot call for a rider: the goal and the time zone from what Lucy's answers carry
//   - the page's words that speak to the rider ("your nights"), as a coach reads them ("their nights")
// Nothing here writes to Lucy.
(() => {
  "use strict";
  const RIDER = (new URLSearchParams(location.search).get("rider") || "").toLowerCase();
  // the squad page this view stands in, when it does: same page, same origin
  const squad = (() => { try { return window.parent !== window && window.parent.CoachView ? window.parent.CoachView : null; } catch { return null; } })();
  const record = () => (squad && /^[0-9a-f-]{36}$/.test(RIDER) ? squad.find(RIDER) : null);

  // ---------- icons the rider page doesn't carry (Phosphor, as in icons.js) ----------
  Object.assign(window.ICONS.light, {
    UserCircle: "M128,26A102,102,0,1,0,230,128,102.12,102.12,0,0,0,128,26ZM71.44,198a66,66,0,0,1,113.12,0,89.8,89.8,0,0,1-113.12,0ZM94,120a34,34,0,1,1,34,34A34,34,0,0,1,94,120Zm99.51,69.64a77.53,77.53,0,0,0-40-31.38,46,46,0,1,0-51,0,77.53,77.53,0,0,0-40,31.38,90,90,0,1,1,131,0Z",
  });
  Object.assign(window.ICONS.regular, {
    UserCircle: "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24ZM74.08,197.5a64,64,0,0,1,107.84,0,87.83,87.83,0,0,1-107.84,0ZM96,120a32,32,0,1,1,32,32A32,32,0,0,1,96,120Zm97.76,66.41a79.66,79.66,0,0,0-36.06-28.75,48,48,0,1,0-59.4,0,79.66,79.66,0,0,0-36.06,28.75,88,88,0,1,1,131.52,0Z",
  });

  // ---------- the check-in: a coach cannot call it for a rider ----------
  // Every Lucy answer about a rider carries their goal on file and their day (with its time zone). The
  // check-in dataset is a small Archive call for the rider; this reads the goal out of it as the rider page's
  // own loader reads it out of the check-in, so the Goal place and the summary say the same.
  const holding = (key, ...xs) => { for (let a of xs) { if (typeof a === "string") { try { a = JSON.parse(a); } catch { continue; } } for (const o of [a, a && a.data, a && a.result]) if (o && typeof o === "object" && o[key] !== undefined) return o; } return null; };
  dash.loader("checkin", { description: "Picks the rider's goal and the days to it out of what Lucy's answer carries.", fn: ({ answer, items }) => {
    const o = holding("goal_on_file", answer, ...(Array.isArray(items) ? items : []));
    if (!o && !holding("rows", answer)) throw new Error("Lucy answered without the rider's goal");
    const g = (o && o.goal_on_file) || null;
    const d = g && g.event_date ? ZV.day(g.event_date) : null, kind = g && g.kind ? String(g.kind) : "goal";
    const r = { goal: g && g.title ? String(g.title) : null, when: g ? [g.priority ? `${g.priority} ${kind}` : kind, d ? ZV.mdy(d) : null].filter(Boolean).join(" · ") : null, days: d ? d3.utcDay.count(ZV.today, d) : null };
    return { columns: Object.keys(r), rows: [r], truncated: false };
  } });

  // ---------- the Overview: the rider as their coach reads them ----------
  // rider.js draws it from what the squad page already read (this week, plan outcomes, notebook); here it is
  // bound to this page's own document.
  if (squad) {
    const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
    window.CoachView = Object.assign({}, squad, { $: (id) => document.getElementById(id), node });
  }
  function overview(el) {
    const V = View, h = V.h, r = record();
    el.append(V.head({ title: r ? r.name : "Overview" }));
    if (!r) { el.append(V.empty("Open a rider from your squad", "This view shows one of your riders, picked on the squad page.")); return; }
    el.append(h("div", { class: "lucy-stat-cards", id: "r-stats" }));
    el.append(V.section("To Look At", h("span", { id: "r-look-count" }), h("div", { id: "r-look" })));
    el.append(V.section("This Week", h("span", { id: "r-week-count" }), h("div", { id: "r-week" })));
    el.append(V.section("Sessions Done of Plan", h("span", { id: "r-done-count" }), h("div", { class: "lucy-card r-card" }, h("div", { id: "r-done" }))));
    el.append(V.section("Notebook", h("span", { id: "r-book-count" }), h("div", { id: "r-book" })));
    V.after(() => window.CoachRider.render(r));
  }

  // ---------- the rider shown, under Lucy's lockup; another one picked here opens in place ----------
  function who() {
    const nav = document.querySelector(".lucy-sidebar"), title = document.getElementById("side-title"), r = record();
    if (!nav || !title || !r) return;
    for (const old of nav.querySelectorAll(".coach-who")) old.remove(); // one, however often the view starts
    const box = document.createElement("div");
    box.className = "coach-who";
    const riders = squad.riders.slice().sort((p, q) => p.name.localeCompare(q.name));
    if (riders.length < 2) {
      // one rider: their name, and no choice that has nothing to choose
      const name = document.createElement("div"); name.className = "lucy-label"; name.textContent = r.name; box.append(name);
    } else {
      const drop = View.h("div", { class: "lucy-dropdown" },
        View.h("button", { class: "lucy-select", type: "button" }, View.h("span", {}, r.name), View.icon("CaretDown")),
        View.h("div", { class: "lucy-menu", role: "menu" }, riders.map((x) => {
          const b = View.h("button", { type: "button", role: "menuitem", "data-value": x.rider_id }, View.h("span", {}, x.name));
          if (x.rider_id === r.rider_id) { b.setAttribute("aria-current", "true"); b.append(View.icon("Check")); }
          return b;
        })));
      box.append(drop);
      lucyPart.dropdown(drop, { onPick: (item) => { if (item.dataset.value !== r.rider_id) squad.openRider(item.dataset.value); } });
    }
    title.after(box);
  }

  // ---------- the page's words, as a coach reads them ----------
  // Only the rider page's own phrases are changed (coach-words.js lists them), never a rider's data.
  const WORDS = window.COACH_WORDS || [];
  const reword = (root) => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = root.nodeType === 3 ? root : walk.nextNode(); t; t = walk.nextNode()) {
      let s = t.data;
      if (!/you/i.test(s)) continue;
      for (const [a, b] of WORDS) if (s.includes(a)) s = s.split(a).join(b);
      if (s !== t.data) t.data = s;
    }
  };
  new MutationObserver((records) => { for (const m of records) for (const n of m.addedNodes) if (n.nodeType === 1 || n.nodeType === 3) reword(n); })
    .observe(document.body, { childList: true, subtree: true });

  // the old Overview's way lands in the Calendar (view.js sends Today, Training and one activity there itself)
  function reroute(page) {
    if (page === "coach") { View.state.act = null; return "cal"; }
    return null;
  }

  window.COACH = {
    rider: RIDER,
    pages: { coach: overview },
    way: () => ({ page: "squad", label: "Athletes", go: () => { if (squad) squad.toSquad(); else location.href = "index.html#week"; } }),
    started: who,
    reroute,
    holding,
    squad,
  };
})();
