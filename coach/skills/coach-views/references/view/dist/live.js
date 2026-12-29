// The redesigned view, live on the rider's own Lucy data.
// The pages (logic.js, view.js, own-parts.js, pages.js) were drawn against window.LUCY_DATA: one object of
// datasets, each { title, description, rows }, the five that read one ride as { byRide: { <ride id>: rows } }.
// Here that object is filled from the plugin's own host (host.js: the viewer's connectors and the page's store)
// through the plugin's own loaders (core.js, plan.js, cp.js), so every row is what the tested queries in
// datasets.json return. The pages load once the first answers are in, and draw again whenever one changes.
// Nothing here writes to Lucy: the one write is the rider's own request for a read, in the page's store.
(() => {
  for (const id of ['ride_list', 'run_bests', 'run_cs', 'run_list', 'run_months']) dash.loader(id, {description: "Turns Lucy's table into rows.", fn: ZV.table});
  dash.loader('ride_card', {description: "Turns Lucy's table into rows.", fn: ZV.table});
  dash.loader('load_days', {description: "Turns Lucy's table into rows.", fn: ZV.table});
  const SETS = ['checkin', 'pmc', 'zones', 'bests', 'acts', 'weeks', 'plan', 'plan_blocks', 'upnext', 'nights', 'food', 'fuel', 'meals', 'goal_shape', 'goal_months', 'cp_fit', 'cp_hist', 'ride_peers', 'cal', 'ride_list', 'run_bests', 'run_cs', 'run_list', 'run_months', 'load_days'];
  // the activity card's own read (ride_card) is not asked: the analysis (act.js) draws the activity from its own reads
  const RIDE = ['ride', 'ride_curve', 'ride_buckets', 'ride_profile'];
  const STORE = ['reads', 'asks'];
  const PAGES = ['logic.js', 'view.js', 'own-parts.js', 'restore.js', 'run.js', 'ride-card.js', 'pages.js'];
  const EMPTY = Object.freeze([]);
  const now = new Date();
  const D = (window.LUCY_DATA = {today: ZV.iso(ZV.today), now: now.getHours() * 60 + now.getMinutes()});

  // the rows of one ride, kept per ride once they came, so stepping back to a ride draws at once
  const rideCache = {};
  for (const id of RIDE) {
    D[id] = {title: id, description: '', byRide: new Proxy({}, {
      // every ride the page lists can be opened; its rows are empty until they came
      get: (_, ride) => (typeof ride === 'string' ? (rideCache[ride] && rideCache[ride][id]) || EMPTY : undefined),
      has: () => true,
    })};
  }

  const settled = (s) => s.status !== 'loading';
  let booted = false, sig = '', meta = {};
  const take = () => {
    for (const id of [...SETS, ...STORE]) {
      const s = dash.data(id);
      D[id] = {title: (meta[id] && meta[id].title) || id, description: (meta[id] && meta[id].description) || '', rows: s.status === 'ok' && Array.isArray(s.data) ? s.data : [], status: s.status};
    }
    combine();
    // the plan ahead keeps each session's steps and exercises as text: the pages read them as lists
    D.upnext.rows = D.upnext.rows.map((r) => ({...r, date: String(r.date ?? r.planned_date).slice(0, 10), steps: ZV.obj(r.steps), exercises: ZV.obj(r.exercises), is_key: r.key ?? r.is_key_session}));
    const p = dash.params().ride, got = RIDE.map((id) => dash.data(id));
    if (p && !/^0{8}-/.test(p) && got.every(settled)) rideCache[p] = Object.fromEntries(RIDE.map((id, i) => [id, got[i].status === 'ok' ? got[i].data : EMPTY]));
    return [...SETS, ...STORE, ...RIDE].map((id) => { const s = dash.data(id); return `${id}:${s.status}:${(s.data || []).length}:${id.startsWith('ride') ? p : ''}`; }).join('|');
  };

  // ---------- load across sports: fitness, fatigue and form over your rides and your runs ----------
  // Newer archives already count all sports. Keep their PMC, including zero days.
  // Run pace still informs planned sessions. Only older cycling archives need a sum.
  // Archive returns at most 200 rows. Each month carries compact daily arrays:
  // day, load/fitness/fatigue in tenths, then optional run tenths, hundredths of an hour, unread count.
  const unscale = (n, scale = 10) => n == null ? null : n / scale;
  function unpack(month) {
    return JSON.parse(month.days).map(([d, tss, ctl, atl, run, hours, unread]) => ({
      date: month.month_key + '-' + String(d).padStart(2, '0'), integrated: month.integrated,
      seed_ctl: month.seed_ctl, seed_atl: month.seed_atl,
      pmc_tss: unscale(tss), pmc_ctl: unscale(ctl), pmc_atl: unscale(atl),
      run_tss: unscale(run), run_h: unscale(hours, 100), runs_unread: unread,
    }));
  }
  function combine() {
    const days = (D.load_days.rows || []).flatMap(unpack), start = ZV.iso(d3.utcDay.offset(ZV.today, -420)), by = new Map(days.map((r) => [String(r.date).slice(0, 10), r]));
    const integrated = days.some((r) => r.integrated === true), all = [], seed = days.find((r) => r.seed_ctl != null) || {};
    let ctl = +seed.seed_ctl || 0, atl = +seed.seed_atl || 0;
    for (let d = start; d <= D.today; d = ZV.iso(d3.utcDay.offset(ZV.day(d), 1))) {
      const r = by.get(d) || {}, base = +r.pmc_tss || 0, run = r.run_tss != null ? +r.run_tss : 0, tss = integrated ? base : base + run;
      ctl = integrated && r.pmc_ctl != null ? +r.pmc_ctl : ctl + (tss - ctl) / 42;
      atl = integrated && r.pmc_atl != null ? +r.pmc_atl : atl + (tss - atl) / 7;
      all.push({date: d, tss: Math.round(tss), ride_tss: !integrated && r.pmc_tss != null ? Math.round(base) : null, run_tss: !integrated && r.run_tss != null ? Math.round(+r.run_tss) : null, run_h: r.run_h != null ? +r.run_h : null, unread: +r.runs_unread || 0, ctl: Math.round(ctl * 10) / 10, atl: Math.round(atl * 10) / 10, tsb: Math.round((ctl - atl) * 10) / 10});
    }
    const hasRun = days.some((r) => +r.run_tss > 0 || (integrated && +r.runs_unread > 0 && +r.pmc_tss > 0)), recent = days.filter((r) => r.date > ZV.iso(d3.utcDay.offset(ZV.today, -90)) && r.run_tss > 0 && r.run_h > 0).map((r) => r.run_tss / r.run_h).sort((a, b) => a - b);
    const rate = recent.length >= 3 ? recent[Math.floor(recent.length / 2)] : null;
    D.load_all = {title: 'Your load, every day', description: 'Daily training load', rows: days.length ? all : []};
    D.load_meta = {title: 'Your load', description: '', rows: [{has_run: hasRun, integrated, run_rate: rate ? Math.round(rate) : null, unread_90: d3.sum(all.filter((r) => r.date > ZV.iso(d3.utcDay.offset(ZV.today, -90))), (r) => r.unread)}]};
    if (hasRun && !integrated) D.pmc = {...D.pmc, rows: all.filter((r) => r.date > ZV.iso(d3.utcDay.offset(ZV.today, -121))).reverse().map((r) => ({date: r.date, ctl: Math.round(r.ctl), atl: Math.round(r.atl), tsb: Math.round(r.ctl) - Math.round(r.atl), tss: r.tss, ride_tss: r.ride_tss, run_tss: r.run_tss}))};
  }

  // the pages, once: in order, each after the one before it
  const load = (i = 0) => {
    if (i >= PAGES.length) { started(); return; }
    const s = document.createElement('script');
    s.src = PAGES[i];
    s.onload = () => load(i + 1);
    s.onerror = () => console.error('[lucy] could not load', PAGES[i]);
    document.body.append(s);
  };

  // the ride the Ride page shows: the one picked, else the newest that can be opened
  const wantRide = () => {
    if (typeof View === 'undefined' || typeof Logic === 'undefined') return null;
    if (View.state.ride) return View.state.ride;
    const list = Logic.rides();
    return list.length ? list[0].id : null;
  };
  const followRide = () => {
    const r = wantRide();
    if (r && dash.params().ride !== r && /^[0-9a-f-]{36}$/.test(r)) dash.setParams({ride: r});
  };

  function started() {
    booted = true;
    followRide();
    setInterval(followRide, 300);
  }

  fetch('datasets.json').then((r) => r.json()).then((m) => { meta = m; }).catch(() => {});
  for (const id of [...SETS, ...STORE]) dash.data(id);
  const first = Date.now();
  let loading = false; // the pages load once: an answer that comes again before they started must not load them again
  dash.onData(() => {
    const next = take();
    if (!booted) {
      // the pages start when every dataset has answered, or after 8 seconds with what is there
      if (SETS.every((id) => settled(dash.data(id))) || Date.now() - first > 8000) { sig = next; if (!loading) { loading = true; load(); } }
      return;
    }
    if (next !== sig) { sig = next; View.redraw(); }
  });
  setTimeout(() => dash.onData(() => {}), 8100);

  // ---------- Lucy's reads: what she wrote for a page, and the button that asks her for it ----------
  const of = (set, id) => (D[set] && D[set].rows ? D[set].rows.find((r) => r.id === id) || null : null);
  // A read of where the rider stands (goal, nights, form, eating) holds until a newer one is written: its id ends
  // in the day it was asked, so the newest of its kind shows, with the day it was written. A read of one day, one
  // week or one ride is that day's, week's or ride's alone.
  const newest = (set, prefix) => (D[set] && D[set].rows ? D[set].rows.filter((r) => String(r.id).startsWith(prefix) && /^\d{4}-/.test(String(r.id).slice(prefix.length))).sort((a, b) => String(b.id).localeCompare(String(a.id)))[0] || null : null);
  const readOf = (sub) => (sub.keep ? newest('reads', sub.keep) : of('reads', sub.id));
  const askOf = (sub) => (sub.keep ? newest('asks', sub.keep) : of('asks', sub.id));
  const ask = async (id, row, btn) => {
    btn.disabled = true;
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      if (!db || !user) throw new Error('no store');
      await db.doc(`data/users/${await user.id()}/lucy/asks/${id}`).set({...row, asked_at: new Date().toISOString()});
      lucyPart.toast('Asked. In the chat, say "read what I asked".', {kind: 'good'});
    } catch {
      lucyPart.toast("Couldn't save the request. Try again.", {kind: 'stop'});
    }
    btn.disabled = false;
  };
  // which read each page has, and what asking for it saves (the ids and fields the lucy-deep-read skill answers)
  const SUBJECT = {
    today: () => ({id: `day-${D.today}`, row: {kind: 'day', date: D.today}, title: "My Read of Today"}),
    goal: () => { const g = (D.checkin.rows[0] || {}).goal, sp = Run.mode(), k = `goal-${sp === 'run' ? 'run-' : ''}`; return g ? {id: `${k}${D.today}`, keep: k, row: {kind: 'goal', sport: sp, date: D.today, goal: g}, title: 'Where You Stand'} : null; },
    ride: () => { const r = View.state.ride || wantRide(), t = r && Logic.rideT(r); return t ? {id: `ride-${r}`, row: {kind: 'ride', ride: r, title: Logic.title(t), date: String(t.date).slice(0, 10)}, title: (/run/i.test(String(t.sport)) ? "My Read of This Run" : /ride|cycl|bik/i.test(String(t.sport)) ? "My Read of This Ride" : "My Read of This Session")} : null; },
    sleep: () => ({id: `night-${D.today}`, keep: 'night-', row: {kind: 'night', date: D.today}, title: "My Read of Your Nights"}),
    week: () => { const wk = Logic.monday(View.state.week.day || D.today); return {id: `week-${wk}`, row: {kind: 'week', week: wk, date: D.today}, title: wk === Logic.monday(D.today) ? "My Read of This Week" : "My Read of the Week"}; },
    form: () => { const sp = Run.mode(), k = `form-${sp === 'run' ? 'run-' : ''}`; return {id: `${k}${D.today}`, keep: k, row: {kind: 'form', sport: sp, date: D.today}, title: sp === 'run' ? 'My Read of Your Running' : 'My Read of Your Form'}; },
    fuel: () => { const sp = Run.mode(), n = Logic.nextLong(sp), k = `food-${sp === 'run' ? 'run-' : ''}`; return {id: `${k}${D.today}`, keep: k, row: {kind: 'food', sport: sp, date: D.today, session: n ? n.name : null, session_date: n ? n.date : null}, title: "My Read of Your Eating"}; },
  };
  // the Zeven mark, on every way to ask Lucy
  const SPARK = `<svg class="lucy-icon is-s" viewBox="0 0 400 400" fill="currentColor" style="stroke:none"><path d="${lucyLogo.paths[0]}"/></svg>`;
  const NOTES = {shape: 'Effort Shape', curve: 'Power Curve', dec: 'Decoupling', hrp: 'Heart Rate against Power', dist: 'Where the Watts Went', peers: 'Against Your Recent Rides'};
  const askButton = (sub, again, phone) => {
    const V = View, spark = V.h('span', {class: 'lucy-read-spark', 'aria-hidden': 'true'});
    spark.innerHTML = SPARK;
    const label = again ? 'Ask Again' : 'Ask Me';
    const btn = phone ? V.h('button', {class: 'lucy-head-button is-phone', type: 'button', 'aria-label': label}, spark)
      : V.h('button', {class: 'lucy-button is-s is-desktop', type: 'button'}, spark, V.h('span', {}, label));
    btn.addEventListener('click', () => ask(sub.id, sub.row, btn));
    return btn;
  };
  // the read, when Lucy wrote one or was asked for one; with neither, the head's button is all there is
  const readSection = (sub) => {
    const V = View, h = V.h, r = readOf(sub), q = askOf(sub);
    if (!r && !q) return null;
    const pendingAgain = r && q && q.asked_at && String(q.asked_at).slice(0, 10) > String(r.written || '').slice(0, 10);
    const head = h('div', {class: 'lucy-section'}, h('h2', {}, sub.title), h('div', {class: 'lucy-section-end'}, h('span', {}, r && r.written ? `Written ${Logic.md(r.written)}` : 'Asked')));
    let card;
    if (r) {
      const body = ZV.obj(r.body);
      card = h('div', {class: 'lucy-card lucy-read'},
        h('p', {class: 'lucy-heading'}, String(r.headline || '')),
        (Array.isArray(body) ? body : body ? [body] : []).map((p) => h('p', {class: 'lucy-text'}, String(p))),
        pendingAgain ? h('p', {class: 'lucy-caption'}, 'Asked again: say "read what I asked" in the chat to update it.') : null);
    } else {
      card = h('div', {class: 'lucy-callout'}, h('div', {class: 'lucy-tile', 'aria-hidden': 'true'}, V.icon('Clock', 'm')),
        h('div', {}, h('span', {}, `Asked ${Logic.md(String(q.asked_at).slice(0, 10))}`), h('span', {}, 'In the chat, say "read what I asked" and my read lands here.')));
    }
    return h('div', {class: 'sec lucy-read-sec'}, head, card);
  };
  // the read stands after the page's summary, else under its head
  const ghost = (el) => el.replaceChildren(View.h('div', {class: 'lucy-skeletons', 'aria-busy': 'true'}, View.h('div', {class: 'lucy-skeleton', style: 'height:48px'}), View.h('div', {class: 'lucy-skeleton', style: 'height:120px'}), View.h('div', {class: 'lucy-skeleton', style: 'height:280px'})));
  const withRead = (key, draw) => (el, way) => {
    if (key === 'ride') { const r = View.state.ride || wantRide(); if (r && !rideCache[r]) { ghost(el); return; } }
    try { draw(el, way); } catch (e) { console.error('[lucy] page', key, e); ghost(el); return; }
    try { dress(key, el); } catch (e) { console.error('[lucy] sections', key, e); }
    try { chapters(key, el); } catch (e) { console.error('[lucy] chapters', key, e); }
    const sub = SUBJECT[key] ? SUBJECT[key]() : null;
    if (!sub) return;
    const side = el.querySelector('.lucy-pagehead-side'), again = !!readOf(sub);
    // the head's button asks again once a read exists; before that the card where the read will stand is the way to ask
    if (side && again) side.append(askButton(sub, again, false), askButton(sub, again, true));
    let sec = readSection(sub);
    // nothing read yet: one quiet card where the read will stand, with the way to ask for it
    if (!sec) {
      const V = View, h = V.h, t = key === 'ride' ? Logic.rideT(View.state.ride) || {} : {}, kind = /run/i.test(String(t.sport)) ? 'run' : /ride|cycl|bik/i.test(String(t.sport)) ? 'ride' : 'session';
      const WORDS = {
        ride: [`I haven't read this ${kind} yet`, 'My read, and a note under each chart, against what it was for.'],
        today: ["I haven't read today yet", 'How last night and your form fit today, and what I would do with the day.'],
        goal: ["I haven't read where you stand yet", 'Against the race: what is going well, what is not, what to work on.'],
        sleep: ["I haven't read your nights yet", 'Last night against your usual, what moves your HRV, and what to change.'],
        week: ["I haven't read this week yet", 'Planned against done, what the week means for your goal, and what I would change.'],
        form: Run.mode() === 'run' ? ["I haven't read your running yet", 'What kind of runner you are now, where your speed stands, and what your weeks are building.'] : ["I haven't read your form yet", 'What kind of rider you are now, where your power stands, and what your training is building.'],
        fuel: Run.mode() === 'run' ? ["I haven't read your eating yet", 'How your eating matches your running, on the run and off it, and my plan for your next long run.'] : ["I haven't read your eating yet", 'How your eating matches your training, on the bike and off it, and my plan for your next long ride.'],
      }[key];
      if (WORDS) {
        const pending = !!askOf(sub), btn = h('button', {type: 'button', class: 'lucy-button is-s'}, h('span', {class: 'lucy-read-spark', 'aria-hidden': 'true'}), h('span', {}, pending ? 'Asked' : 'Ask Me'));
        btn.querySelector('.lucy-read-spark').innerHTML = SPARK;
        if (pending) btn.disabled = true; else btn.addEventListener('click', () => ask(sub.id, sub.row, btn));
        const mark = h('span', {class: 'lucy-read-spark read-ask-mark', 'aria-hidden': 'true'}); mark.innerHTML = SPARK;
        sec = h('div', {class: 'sec lucy-read-sec'}, h('div', {class: 'lucy-section'}, h('h2', {}, sub.title)),
          h('div', {class: 'lucy-card read-ask'}, mark, h('div', {}, h('span', {class: 'read-ask-title'}, pending ? 'Asked: say "read what I asked" in the chat' : WORDS[0]), h('span', {class: 'read-ask-line'}, WORDS[1])), btn));
      }
    }
    if (!sec) return;
    // the fuelling read stands under the ride it is for; every other read under the summary
    let at = (key === 'ride' ? [...el.querySelectorAll('.sec')].find((x) => (x.querySelector('h2') || {}).textContent === 'Your Activities') : null) || el.querySelector('.lucy-stat-cards') || el.querySelector('.lucy-pagehead');
    while (at && at.parentElement && at.parentElement !== el) at = at.parentElement;
    if (at) at.after(sec); else el.prepend(sec);
  };

  // ---------- chapters: a quiet title over each part of a page, so a page reads in an order that makes sense ----------
  const CHAPTERS = {
    week: [['Days', 'The Week', 'What was planned, and what you did'], [['Hours This Week', 'Hours in the Week'], 'Patterns', 'How your training falls across days and hours']],
    sleep: [['Stages', 'Nights', 'Each night against your own usual'], ['Sleep Window', 'Patterns', 'Your nights over weeks, read against your own usual']],
    fuel: [['Last Days', 'Every Day', 'What you eat, day after day'], ['Next Long Ride', 'Fuel for Training', 'Eating for the work you ride'], ['Next Long Run', 'Fuel for Training', 'Eating for the running you do']],
    form: [['Your Power Profile', 'Strengths', 'What kind of rider you are right now'], ['Power Curve', 'Power', 'What you can hold, and for how long'], ['Fitness and Fatigue', 'Load', 'The training that builds it'], ['Your Running Profile', 'Strengths', 'What kind of runner you are right now'], ['Pace Curve', 'Speed', 'How fast, and for how far'], [['Critical Speed Model', 'Critical Speed'], 'Critical Speed', 'The pace you can hold, and the reserve above it'], ['Aerobic Efficiency', 'Engine', 'How far each heartbeat carries you']],
    goal: [['The Road to the Race', 'The Road', 'Eight weeks back, to race day'], ['Your Shape', 'Readiness', 'Against what the race asks, and your own best']],
    ride: [[['What It Was For', 'Planned and Done'], 'The Session', 'What it was for, and what happened'], ['Analysis', 'The Analysis', 'Every channel, lap and zone: drag across it to read any stretch'], ['Power Curve', 'The Effort', 'How hard, and for how long'], ['Decoupling', 'Did You Hold Up', 'How your heart and power stayed together'], ['Against Your Recent Rides', 'Against You', 'This one beside your recent rides'], [['Kilometre by Kilometre', 'Pace and Heart Rate'], 'The Run', 'How it went, kilometre by kilometre'], ['Against Your Recent Runs', 'Against You', 'This one beside your recent runs']],
  };
  function chapters(page, el) {
    for (const [first, title, line] of CHAPTERS[page] || []) {
      const firsts = [].concat(first); let sec = [...el.querySelectorAll('.sec')].find((x) => firsts.includes((x.querySelector('h2') || {}).textContent));
      if (!sec) continue;
      while (sec.parentElement && sec.parentElement !== el) sec = sec.parentElement;
      sec.before(View.h('div', {class: 'lucy-chapter'}, View.h('h3', {}, title), View.h('p', {}, line)));
    }
  }
  // ---------- each section: what its numbers mean, Lucy's note on its chart, and the button that asks for one ----------
  // ask: the chart's key as the lucy-deep-read skill knows it; note: the key of a ride read's note; info: the definition
  const SECTIONS = {
    today: {
      'Your Day': {info: ['Your day as a calendar: last night, your calendar, what you did and what is planned.', 'The plan has no clock time, so I place today\'s session in your first free stretch that holds it, ending by 21:00, and your usual meals at the time you usually eat them.']},
      'Last Rides': {info: ['Your newest rides with a recording. Open one for its analysis: what it was for, whether you held up, how the effort was spread, and the ride against your usual.']},
      'Last Night': {info: ['Every number is read against your own previous 28 nights, never against other people. The usual range is your average ± one spread, and it needs 10 nights before it shows.', 'Deep, REM and light are your watch\'s totals for the night, not a timeline.']},
    },
    goal: {
      'The Road to the Race': {ask: 'road', info: ['The season on one line of weeks. On top, the phases: the blocks your plan holds, solid, and after them my outline back from the race (base, build, peak, taper), hatched until each block is planned.', 'Under them, the work week by week: the load you did, filled, and the load planned, outlined, with your fitness over the weeks done. Rides count the TSS I keep for them; runs count an estimated TSS (rTSS): the run\'s hours × (grade-adjusted pace ÷ your Critical Speed on the day)² × 100. A planned run counts its minutes at your usual rTSS an hour, so it reads "about". Hover a week for its numbers, sport by sport, and what it is for.']},
      'Your Shape': {ask: 'shape', info: ['Each spoke is one thing the race asks for, as a share of your own best of the last 12 months: fitness, hours a week, your longest ride, and your best 20 minutes, 5 minutes and 15 seconds. The dotted outline is where you stood six weeks before.', 'What the race itself asks for, its climbs and its length, isn\'t on file here: ask me where you stand and I weigh it.']},
      'What to Work On': {info: ['The spokes of your shape furthest from your own best, a falling one first, each with the kind of work that builds it. What the race itself asks for weighs in my read of where you stand.']},
    },
    week: {
      'Days': {info: ['Each tile is a day: the bar is the hours, in the tone of how hard the day was (easy, moderate, hard), and the word under it is the session your plan with me holds. Pick a day to see its session and its steps, each with its target against your FTP, or what you did.', 'Sessions planned on another platform don\'t show here, and TSS counts rides with power only.']},
      'Week Clock': {ask: 'patterns', info: ['The picked week on a 24-hour clock, a ring per day from Monday inside to Sunday outside: sleep where it fell, each session from its start. The red hand is now. Times are your local clock.']},
      'When You Train': {ask: 'patterns', info: ['Ten weeks of sessions by weekday and start hour. The bigger the square, the more hours started there; its colour is the sport that took most of them.']},
      'Ten Weeks': {ask: 'patterns', info: ['A row a week, a square a day: the stronger the colour, the more hours that day. Pick a week to open it.']},
    },
    form: {
      'Your Power Profile': {ask: 'power-profile', info: ['Six domains of power, each from the durations it is made of: Sprint (5, 10, 15 s), Anaerobic (30 s, 1, 2 min), VO2 Max (3, 5, 8 min), Threshold (10, 20, 30 min), Tempo (40, 60 min), Endurance (90 min, 2 h). Each is your best of the last 90 days as a share of your best of 12 months; the dotted outline is the 90 days before.', 'The higher the spoke, the closer you are to your best there now. Hover a spoke for the watts of each duration.']},
      'Your Running Profile': {ask: 'run-profile', info: ['Your best times grouped the way a runner trains them: speed (400 and 800 m), the mile, 5 km, 10 km, the half and the marathon. Each is your last 90 days as a share of your best of 12 months; the dotted outline is the 90 days before.']},
      'Pace Curve': {ask: 'pace-curve', info: ['Your best pace at every distance from 400 m to the marathon, faster up, on a scale of distance that gives the short ones room: the last 90 days filled, your best of 12 months, your best ever dashed, and your last run dotted.', 'Hover for each time and the day it was set; press to open the run that set the 90-day best.']},
      'Every Distance': {info: ['Your fastest time at each distance: the last 90 days with its pace and the day it was set (press it to open the run), your last run, your best of 12 months, and ever.']},
      'Critical Speed': {ask: 'cs', info: ['The running twin of critical power: the fastest pace you can hold for a long time, near your one-hour race pace, and D′, the distance you can run above it before it is spent. Fitted from your best efforts; R² says how well they sit on the model.']},
      'Critical Speed over Time': {info: ['Your critical speed and D′ at the end of each month, faster up.']},
      'Running Weeks': {ask: 'run-weeks', info: ['Your running week by week over 26 weeks: kilometres when your runs carry distance, else hours, with the longest run as a dot. This week is in colour.']},
      'Kilometre by Kilometre': {info: ['Each whole kilometre of the run: its pace, your average heart rate and the climb in it.']},
      'Pace and Heart Rate': {ask: 'run-drift', info: ['The runner\'s decoupling: how far each heartbeat carried you in the first half against the second. Under 5 % the heart and the pace stayed together.']},
      'Against Your Recent Runs': {ask: 'run-peers', info: ['This run among your runs of the last 6 months: speed across, average heart rate up. Further right at the same height is more running for the same heart.']},
      'Duration and Carbs': {info: ['Each run with carbs logged on it: how long it was against the carbs you ate per hour.']},
      'Every Run': {info: ['Every run of 30 minutes or more, with its heart rate and the carbs logged on it.']},
      'Carbs per Hour, Every Run': {info: ['Every run of 30 minutes or more in the last 90 days, on its day: the bar is the carbs you logged on it per hour; a small grey mark is a run with nothing logged.']},
      'Every Duration': {info: ['Your best average power at each duration: the last 90 days and the day it was set (press the day to open that ride), your last ride with power, your best of 12 months, and ever.']},
      'Twelve Months': {ask: 'months', info: ['Every number is yours, month by month: fitness at month end, your best 20 minutes, 5 minutes and 15 seconds, and hours. The month still running shows its best powers only after its 20th day.']},
      'Fitness and Fatigue': {ask: 'fitness', info: ['Fitness (CTL) is your training load averaged over about six weeks, fatigue (ATL) over about one week, and form (TSB) is fitness minus fatigue.', 'They count every ride with power by its TSS and, when you run, every run with grade-adjusted pace by an estimated TSS (rTSS): its hours × (grade-adjusted pace ÷ your Critical Speed on the day)² × 100. Both go into one load, the way a training platform adds them up. A run without pace (a treadmill without a footpod, a run without GPS) carries none.']},
      'Critical Speed Model': {ask: 'cs-model', info: ['The model is distance = CS × time + D′: your best efforts from about 2 to 20 minutes, distance against time, sit on a straight line whose slope is your Critical Speed and whose start is D′, the distance you can run above it. As pace, the curve is CS + D′ ÷ time.', 'The dots are your bests of the last 90 days at each distance, coloured by how far each sits from the model: above it an effort ran faster than the model says you can, below it one that was not all-out. Short of 2 minutes the model promises too much; past 20 minutes it slowly overshoots, and how far your long bests fall under it is your durability.']},
      'Aerobic Efficiency': {ask: 'run-ef', info: ['Every run with grade-adjusted pace and heart rate: how many metres each heartbeat carried you, on flat-equivalent pace. The line is the middle of your runs over six weeks. Rising, your engine is growing; a run far under it was hot, tired or hard.', 'Easy runs read best: an interval session mixes fast stretches with slow ones and its average says less.']},
      'Power Curve': {ask: 'best-power', info: ['Your best average power at every duration from 1 second to 2 hours, on a scale of time that gives the short efforts room: the last 90 days filled, your best of 12 months, your best ever dashed, and your last ride dotted.', 'Hover for each best and the day it was set; press to open the ride that set the 90-day best. The scale follows the last 12 months, so a best of years ago can run off the top.']},
      'Critical Power Model': {ask: 'cp', info: ['The model is power = CP + W′ ÷ time. Your best work (power × time) at each duration from 3 to 20 minutes is fitted with a straight line against time: its slope is CP, and where it meets zero time is W′. Fitting power against 1 ÷ time gives the other fit: the closer the two, the firmer the numbers.', 'The model holds best inside the shaded window. Under 3 minutes it promises more than anyone can ride; past 20 minutes it slowly overshoots, and how far your hour falls short of it is your durability.', 'A fit is good when W′ is known within a tenth of itself, the pair is one I keep (CP 80–500 W, W′ 5–40 kJ) and the 90 days hold 10 rides with power. CP is only as good as the efforts behind it: if your best 3 to 20 minutes are old or weren\'t all-out, CP drifts up and W′ shrinks. That comes from the efforts, not from your fitness.']},
      'Critical Power over Time': {ask: 'cp-history', info: ['The same 90-day fit at every month since your first ride with power. The lines join good fits only; a weak month (under 10 rides with power, W′ not pinned, or a pair outside what I keep) is in the tooltip but not on the line, because there CP and W′ can\'t be told apart.', 'The band around W′ is ± its standard error. The last lane is that error as a share of W′: under 10 % it is firm, above it the month is weak.']},
    },
    sleep: {
      'One Night': {info: ['Every colour compares a night with your own previous 28, never with other people. The usual range needs 10 nights before it shows.']},
      'Sleep Window': {info: ['Each row is a night from bed to waking, oldest on top; the dashed lines are your average bed and wake times. A night 45 minutes or more short of your usual is Warm.']},
      'Stages': {info: ['Deep, REM and light are your watch\'s totals for the night, not a timeline. Each row\'s small number is the average of your last seven nights.']},
      'Night by Night': {info: ['A square a night, coloured when it sits more than one spread from your own 28-night usual: Warm on the side that counts as worse, Cypress on the better side. It needs 10 nights before it colours.']},
      'What Moves Your HRV': {info: ['Each night\'s HRV against what came before it, picked with the tabs: the load of the day before (a ride\'s TSS, a run\'s estimated rTSS; days without either are left out), the time you went to bed, or the hours you slept. The dashed line is your usual; Warm nights sat more than one spread under it.', 'It shows how they went together on your own nights; it can\'t say one caused the other. A pattern only counts once it holds over many nights.']},
      'Trends': {info: ['HRV and resting heart rate against their usual range (your previous 28 nights, from 10 nights on), hours asleep and oxygen over every night on file.']},
    },
    ride: {
      'What It Was For': {info: ['The session your plan with me held for this day, beside what you rode. A ride is judged against what it was for, not against an ideal.']},
      'Planned and Done': {info: ['The session your plan held for this day beside what you did: the time against the time planned, the load against the load planned, and the structure against the one planned where your laps show it.', 'Planned time comes from the session\'s steps, else its name; planned load is the plan\'s estimate for a ride with power targets, and for a run its minutes at your usual rTSS an hour, so both read "about". A run\'s load is its estimated TSS: its hours × (grade-adjusted pace ÷ your Critical Speed on the day)² × 100.']},
      'Analysis': {note: 'shape', info: ['Every channel your device recorded, in a lane each or all in one (Overlay), over time or distance, smoothed or not; and what is worked out of them: W′ or D′ balance, grade, vertical speed, torque, pedal force and aerobic efficiency. Channels picks which show, and remembers your pick for each sport.', 'Move along it to read every lane at one moment. Drag across it to read that stretch (its time, distance, power or pace, heart rate, climb and more) and pull either edge to adjust it; Zoom In draws only that stretch. A lap picked under it, or in the table of laps, selects that lap.', 'A ride reads in watts against your FTP, with W′ balance from your CP model; a run reads in pace with its grade-adjusted pace dashed, with D′ balance from your Critical Speed on the day.']},
      'Laps': {note: 'laps', info: ['Each lap as your device or you marked it, with what the samples say of it. Pick one to select it on the chart above.']},
      'Power': {note: 'zones', info: ['Time in each power zone, against the FTP I used that day.']},
      'Grade-Adjusted Pace': {note: 'zones', info: ['Time in each pace zone, on grade-adjusted pace (what the pace would be on the flat) against your Critical Speed on the day.']},
      'Heart Rate': {info: ['Time in each heart rate zone, as shares of your highest heart rate in the year before the activity.']},
      'Force and Pedal Speed': {info: ['Each stretch of the ride by how hard you pushed on the pedals (average effective force) against how fast they turned (pedal speed), split at your FTP and 85 rpm: hard and fast, hard and slow, easy and fast, easy and slow. The curve is every pair that makes your FTP.']},
      'Run Profile': {note: 'shape', info: ['The run as my activity card draws it: the elevation coloured by how steep the road is (blue down, pale flat, orange to red up), then a lane for each thing the device recorded: speed, heart rate and cadence. Each lane\'s heading holds its highest value and its average.', 'Move along it to read every lane at one moment. Drag across it (on a phone, tap its start and then its end) to see that stretch\'s numbers; let go and every lane zooms to it. The cross at the top right, or a click on the chart, brings the whole run back.']},
      'Profile': {note: 'shape', info: ['The session as my activity card draws it: the elevation coloured by how steep the road is (blue down, pale flat, orange to red up), then a lane for each thing the device recorded. Each lane\'s heading holds its highest value and its average.', 'Move along it to read every lane at one moment. Drag across it (on a phone, tap its start and then its end) to see that stretch\'s numbers; let go and every lane zooms to it.']},
      'Ride Profile': {note: 'shape', info: ['The ride as my activity card draws it: the elevation coloured by how steep the road is (blue down, pale flat, orange to red up), then a lane for each thing the device recorded: power with its peaks as a faint line, speed, heart rate, cadence and torque (worked out from power and cadence). Each lane\'s heading holds its highest value and its average. Outdoors it runs over distance, indoors over time.', 'Move along it to read every lane at one moment. Drag across it (on a phone, tap its start and then its end) to see that stretch\'s numbers; let go and every lane zooms to it. The cross at the top right, or a click on the chart, brings the whole ride back.', 'A lane is missing when the device did not record it, and a line breaks where the recording stopped.']},
      'Power Curve': {note: 'curve', info: ['This ride\'s best average power for each duration from 5 seconds to 2 hours, against your best of the last 90 days and your best ever.']},
      'Decoupling': {note: 'dec', info: ['Watts per heartbeat along the ride. The heading\'s figure is how much it fell from the first half to the second: under about 5 % on a steady ride means your aerobic engine held. It needs power and heart rate together.']},
      'Heart Rate against Power': {note: 'hrp', info: ['A dot per stretch, coloured from the start of the ride to its end. When the later dots sit higher for the same power, your heart worked harder as the ride went on: that is drift.']},
      'Where the Watts Went': {note: 'dist', info: ['Minutes in each 50 W band, coloured by zone against the FTP I used that day.']},
      'Against Your Recent Rides': {note: 'peers', info: ['Your rides with power of the last six months: across is how hard (IF, NP against FTP), up is watts per beat (NP against average heart rate). Higher for the same IF means more power for each heartbeat.']},
      'This Ride and Your Usual': {info: ['Your usual is the median of your rides with power of the last six months, your best the highest of them.']},
    },
    fuel: {
      'Last Days': {info: ['Every number is an estimate from what you logged. A day counts as complete once three meals are logged; faded days are partly logged.']},
      'Energy per Day': {info: ['Every number is an estimate. The bars are energy from carbs, protein and fat on complete days (three meals or more); the whisker is the estimate\'s range. Faded days are partly logged and stay out of the averages.']},
      'When You Eat': {info: ['Every meal of the last six weeks counted by the hour it was eaten in.']},
      'Your Average Day': {info: ['The average of complete days only, three meals or more, with the estimate\'s range.']},
      'Carbs and the Work You Rode': {info: ['Carbs per kilo of body weight on each complete day, against the work you rode that day (kJ, rides with power). Sky days had carbs logged on the bike.']},
      'Carbs per Hour, Every Ride': {info: ['Every ride with power of 30 minutes or more in the last 90 days, on the day it was ridden: the bar is the carbs you logged on it per hour; a small grey mark is a ride with nothing logged. Press one to open the ride.']},
      'Intensity and Carbs': {info: ['How hard each ride was (IF: normalized power against your FTP) against how much you ate on it per hour. Each dot is a ride with carbs logged, sized by its hours; the hollow marks on the floor are rides with nothing logged. The harder and longer a ride, the more it asks to be fuelled.']},
      'Every Ride': {info: ['Every ride with power of 30 minutes or more, with its intensity and the carbs logged on it. Sort by any column.']},
      'Carbs per Hour, Long Rides': {info: ['Carbs logged on each ride of 90 minutes or more, per hour ridden.']},
    },
  };
  const INFO = '<svg class="lucy-icon is-s" viewBox="0 0 256 256" aria-hidden="true"><path d="' + (window.ICONS && ICONS.regular.Info) + '"/></svg>';
  const smallButton = (svgHtml, label, onclick) => { const b = View.h('button', {type: 'button', class: 'lucy-mini-button', 'aria-label': label, title: label, onclick}); b.innerHTML = svgHtml; return b; };
  const openInfo = (title, paras) => {
    const V = View, dlg = V.h('dialog', {class: 'lucy-dialog', 'aria-label': title}, V.h('header', {}, V.h('h2', {}, title), V.h('button', {type: 'button', class: 'lucy-close', 'aria-label': 'Close'}, V.icon('X', 'm'))), V.h('div', {class: 'lucy-info-body'}, paras.map((p) => V.h('p', {class: 'lucy-text'}, p))));
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg); lucyPart.dialog(dlg);
  };
  const noteEl = (head, text, quiet) => View.h('div', {class: 'lucy-chart-note' + (quiet ? ' is-quiet' : '')}, View.h('span', {class: 'lucy-read-spark', 'aria-hidden': 'true'}), View.h('div', {}, View.h('b', {}, head), ' ', text));
  function dress(page, el) {
    const map = SECTIONS[page] || {}, used = new Set();
    const rideRead = page === 'ride' ? (() => { const r = View.state.ride || wantRide(); return r ? of('reads', `ride-${r}`) : null; })() : null, rideNotes = rideRead ? ZV.obj(rideRead.notes) || {} : {};
    for (const sec of el.querySelectorAll('.sec')) {
      if (sec.parentElement && sec.parentElement.closest('.sec')) continue;
      const head = sec.querySelector(':scope > .lucy-section'), title = head && head.querySelector('h2') ? head.querySelector('h2').textContent.trim() : '', cfg = map[title];
      if (!cfg) continue;
      let end = head.querySelector(':scope > .lucy-section-end');
      if (!end) { end = View.h('div', {class: 'lucy-section-end'}); head.append(end); }
      const tools = View.h('span', {class: 'lucy-section-tools'});
      if (cfg.info) tools.append(smallButton(INFO, `What ${title} shows`, () => openInfo(title, cfg.info)));
      let note = null;
      if (cfg.ask && !used.has(cfg.ask)) {
        used.add(cfg.ask);
        const id = `chart-${cfg.ask}`, r = of('reads', id), q = of('asks', id), pending = q && (!r || String(q.asked_at).slice(0, 10) > String(r.written || '').slice(0, 10));
        const row = {kind: 'chart', chart: cfg.ask, title, page, date: D.today, ride: page === 'ride' ? String(View.state.ride || '') : null, wk: page === 'week' ? String(View.state.week.day || '') : null};
        const btn = smallButton(SPARK, pending ? 'Asked me about this chart' : `Ask me about ${title}`, () => ask(id, row, btn));
        if (pending) btn.setAttribute('aria-pressed', 'true');
        tools.append(btn);
        if (r) { const body = ZV.obj(r.body); note = noteEl('My read:', [String(r.headline || ''), ...(Array.isArray(body) ? body : body ? [body] : []).map(String)].join(' ')); }
        else if (q) note = noteEl('Asked.', 'In the chat, say "read what I asked" and my explanation lands here.', true);
      }
      if (cfg.note && rideNotes[cfg.note]) note = noteEl('My read:', String(rideNotes[cfg.note]));
      end.append(tools);
      if (note) { note.querySelector('.lucy-read-spark').innerHTML = SPARK; sec.append(note); }
    }
  }

  window.LucyReads = {wrap: (pages) => Object.fromEntries(Object.entries(pages).map(([k, f]) => [k, withRead(k, f)]))};
})();
