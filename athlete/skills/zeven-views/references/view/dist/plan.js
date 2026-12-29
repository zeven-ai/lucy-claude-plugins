(() => {
// Plan structure: every planned session drawn as its blocks of effort (minutes across, %FTP up, coloured
// by zone), from the steps Lucy keeps for it (Up_Next). Week shows the whole week of sessions and the
// picked day's sessions in full; Today's session card shows today's.
dash.loader('upnext', {description: 'Turns Lucy\'s plan ahead into one row per session, with its steps.', fn: (res) => {
  const o = ZV.doc(res, 'on_plan_not_on_device'), all = [...(Array.isArray(o.planned_workouts) ? o.planned_workouts : []), ...o.on_plan_not_on_device];
  const rows = all.filter((s) => s && (s.planned_date || s.date)).map((s) => ({id: String(s.plan_session_id ?? s.id ?? ''), date: String(s.planned_date ?? s.date).slice(0, 10), sport: s.sport, name: s.name, purpose: s.purpose ?? null,
    description: s.description ?? null, steps: s.steps ? JSON.stringify(s.steps) : null, exercises: s.exercises ? JSON.stringify(s.exercises) : null, tss: s.est_tss ?? null, key: !!s.is_key_session, ftp: s.watts_ftp_w ?? null}));
  return {columns: ['id', 'date', 'sport', 'name', 'purpose', 'description', 'steps', 'exercises', 'tss', 'key', 'ftp'], rows, truncated: false};
}});
const zpRows = () => { const s = dash.data('upnext'); return s.status === 'ok' && Array.isArray(s.data) ? s.data.map((r) => ({...r, date: String(r.date ?? r.planned_date).slice(0, 10), key: r.key ?? r.is_key_session, tss: r.tss ?? r.est_tss, ftp: r.ftp ?? r.watts_ftp_w, steps: ZV.obj(r.steps), exercises: ZV.obj(r.exercises)})) : []; };
// zones by %FTP, in the page's colours
const zpZone = (p) => (p == null ? null : p < 56 ? 1 : p < 76 ? 2 : p < 91 ? 3 : p < 106 ? 4 : p < 121 ? 5 : 6);
const zpCol = (z) => ['var(--fg-quaternary)', 'color-mix(in srgb,var(--c-sage) 60%,var(--bg-surface))', 'var(--c-cypress)', 'var(--c-rise)', 'var(--c-warm)', 'var(--c-rush)', 'var(--pulse)'][z ?? 0];
const zpZn = ['', 'Z1 recovery', 'Z2 endurance', 'Z3 tempo', 'Z4 threshold', 'Z5 VO₂ max', 'Z6 anaerobic'];
// steps (with repeats) to a flat list of blocks
ZV.flatSteps = (steps) => {
  const out = [];
  const one = (s, extra) => { if (!s || !(+s.minutes > 0)) return; const lo = s.power_pct_low ?? null, hi = s.power_pct_high ?? lo; out.push({min: +s.minutes, lo, hi, mid: lo != null ? (+lo + +hi) / 2 : null, kind: s.kind, notes: s.notes ?? null, watts: s.watts ?? null, ...extra}); };
  for (const s of Array.isArray(steps) ? steps : []) {
    if (s && s.repeat) for (let i = 0; i < +s.repeat; i++) { one(s.work, {rep: `${i + 1} of ${s.repeat}`, part: 'work'}); one(s.rest, {rep: `${i + 1} of ${s.repeat}`, part: 'easy'}); }
    else one(s);
  }
  let t = 0;
  for (const b of out) { b.t0 = t; t += b.min; }
  return out;
};
const zpClock = (m) => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;
// the blocks: o {h, scale (minutes for the full width), axis, sport}
ZV.blocks = (el, steps, o = {}) => {
  const bl = ZV.flatSteps(steps), tot = d3.sum(bl, (b) => b.min);
  el.replaceChildren();
  if (!tot) return;
  const w = Math.max(160, el.clientWidth), h = o.h || 64, ax = o.axis ? 16 : 0, top = 4, H = h - ax;
  const x = d3.scaleLinear().domain([0, o.scale || tot]).range([0, w]), y = d3.scaleLinear().domain([0, 125]).range([H, top]).clamp(true);
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', h);
  const noPow = bl.every((b) => b.mid == null);
  if (!noPow) { svg.append('line').attr('class', 'ref').attr('x1', 0).attr('x2', x(tot)).attr('y1', y(100)).attr('y2', y(100)); if (o.axis) svg.append('text').attr('class', 'halo').attr('x', x(tot)).attr('y', y(100) - 3).attr('text-anchor', 'end').text('FTP'); }
  const g = svg.append('g');
  for (const b of bl) {
    const z = zpZone(b.mid), x0 = x(b.t0), bw = Math.max(1, x(b.t0 + b.min) - x0 - (x(b.min) > 3 ? 1 : 0));
    const yt = noPow ? y(45) : y(Math.max(20, +b.hi || +b.mid || 20));
    g.append('rect').attr('x', x0).attr('y', yt).attr('width', bw).attr('height', Math.max(2, H - yt)).attr('rx', Math.min(3, bw / 2))
      .style('fill', noPow ? ZV.COL[ZV.fam(o.sport)] : zpCol(z)).style('fill-opacity', noPow ? 0.35 : 1);
    if (b.notes && x(b.min) > 6 && o.axis) g.append('circle').attr('cx', x0 + bw / 2).attr('cy', yt - 5).attr('r', 2).style('fill', 'var(--pulse)');
  }
  if (o.axis) {
    const step = tot > 150 ? 60 : 30;
    svg.append('g').selectAll('text').data(d3.range(0, tot + 1, step)).join('text').attr('x', (v) => x(v)).attr('y', h - 2).attr('text-anchor', (v) => (v === 0 ? 'start' : v >= tot - step / 2 ? 'end' : 'middle')).text((v) => zpClock(v));
  }
  const t = ZV.tipper(el);
  svg.on('pointermove', (e) => { const [mx] = d3.pointer(e), m = x.invert(mx), b = bl.find((q) => m >= q.t0 && m < q.t0 + q.min); if (!b) { t.hide(); return; }
    t.show(x(b.t0 + b.min / 2), noPow ? y(45) : y(+b.hi || 20), `${zpClock(b.t0)}–${zpClock(b.t0 + b.min)} · ${b.min} min${b.rep ? ` · rep ${b.rep}` : ''}`,
      [...(b.mid != null ? [['Target', `${b.lo}–${b.hi} % FTP`], ...(b.watts ? [['Watts', `${b.watts[0]}–${b.watts[1]} W`]] : []), ['Zone', zpZn[zpZone(b.mid)]]] : [['Effort', b.kind === 'steady' ? 'steady, by feel' : String(b.kind || '')]]), ...(b.notes ? [['', b.notes]] : [])]); })
    .on('pointerleave', () => t.hide());
};

// the week's sessions, one lane each on a shared minute scale
dash.draw('l-wplan', (el) => {
  const all = zpRows();
  if (dash.data('upnext').status !== 'ok') { el.replaceChildren(); return; }
  const wk = ZV.monday(ZV.day(dash.params().wk) || ZV.today), rows = all.filter((r) => ZV.inWeek(r, wk)).sort((a, b) => a.date.localeCompare(b.date) || String(a.sport).localeCompare(String(b.sport)));
  el.replaceChildren();
  if (!rows.length) { el.append(ZV.make('p', 'note', +wk < +ZV.monday(ZV.today) ? 'The structure of past sessions isn\'t kept here: the plan shows what\'s ahead.' : 'Nothing planned with me this week yet.')); return; }
  const scale = d3.max(rows, (r) => d3.sum(ZV.flatSteps(r.steps), (b) => b.min)) || 60, sel = ZV.iso(ZV.day(dash.params().wk) || ZV.today);
  for (const r of rows) {
    const tot = d3.sum(ZV.flatSteps(r.steps), (b) => b.min), row = ZV.make('div', `wp${r.date === sel ? ' sel' : ''}`), d = ZV.day(r.date);
    const lab = ZV.make('div', 'wp-l'); lab.append(ZV.make('b', '', `${ZV.wd(d)} ${d.getUTCDate()}`), ZV.make('span', '', ZV.sport(r.sport)));
    const mid = ZV.make('div', 'wp-m'), nm = ZV.make('div', 'wp-n', String(r.name || '')), ch = ZV.make('div', 'wp-c');
    if (r.key) nm.append(ZV.make('span', 'chip key', 'Key'));
    mid.append(nm, ch);
    const val = ZV.make('div', 'wp-v'); val.append(ZV.make('b', '', tot ? `${zpClock(tot)} h` : '—'), ZV.make('span', '', r.tss != null ? `~${r.tss} TSS` : r.exercises ? `${r.exercises.length} exercises` : ''));
    row.append(lab, mid, val);
    row.addEventListener('click', () => dash.setParams({wk: r.date}));
    el.append(row);
    ZV.blocks(ch, r.steps, {h: 30, scale, sport: r.sport});
  }
});

// the picked day's sessions in full: blocks with a time axis, then each step's words
dash.draw('t-dayplan', (el) => {
  const k = ZV.iso(ZV.day(dash.params().wk) || ZV.today), rows = zpRows().filter((r) => r.date === k);
  el.replaceChildren();
  for (const r of rows) {
    const box = ZV.make('div', 'dp'), hd = ZV.make('div', 'dp-h'), bl = ZV.flatSteps(r.steps), tot = d3.sum(bl, (b) => b.min);
    hd.append(ZV.make('b', '', String(r.name || '')), ZV.make('span', '', [ZV.sport(r.sport), tot ? `${zpClock(tot)} h` : null, r.tss != null ? `~${r.tss} TSS` : null].filter(Boolean).join(' · ')));
    box.append(hd);
    if (r.purpose) box.append(ZV.make('p', 'dp-p', String(r.purpose)));
    if (bl.some((b) => b.mid != null)) { const c = ZV.make('div', 'chart dp-c'); box.append(c); el.append(box); ZV.blocks(c, r.steps, {h: 96, axis: true, sport: r.sport}); }
    else el.append(box);
    const ol = ZV.make('ol', 'dp-s');
    let t = 0;
    for (const s of Array.isArray(r.steps) ? r.steps : []) {
      const li = ZV.make('li');
      if (s.repeat) {
        const m = s.repeat * ((+s.work?.minutes || 0) + (+s.rest?.minutes || 0));
        li.append(ZV.make('span', 'dp-t', zpClock(t)), ZV.make('i', 'dp-z'), ZV.make('span', 'dp-x', `${s.repeat} × ${s.work?.minutes}′ at ${s.work?.power_pct_low}–${s.work?.power_pct_high} %, ${s.rest?.minutes}′ at ${s.rest?.power_pct_low}–${s.rest?.power_pct_high} %${s.work?.notes ? ` · ${s.work.notes}` : ''}`));
        li.querySelector('.dp-z').style.background = zpCol(zpZone(((+s.work?.power_pct_low || 0) + (+s.work?.power_pct_high || 0)) / 2));
        t += m;
      } else {
        const mid = s.power_pct_low != null ? (+s.power_pct_low + +(s.power_pct_high ?? s.power_pct_low)) / 2 : null;
        li.append(ZV.make('span', 'dp-t', zpClock(t)), ZV.make('i', 'dp-z'), ZV.make('span', 'dp-x', `${s.minutes}′${mid != null ? ` at ${s.power_pct_low}–${s.power_pct_high} %` : ''}${s.kind === 'warmup' ? ', warm-up' : s.kind === 'cooldown' ? ', cool-down' : ''}${s.notes ? ` · ${s.notes}` : ''}`));
        li.querySelector('.dp-z').style.background = mid != null ? zpCol(zpZone(mid)) : ZV.COL[ZV.fam(r.sport)];
        t += +s.minutes || 0;
      }
      ol.append(li);
    }
    if (ol.children.length > 1) box.append(ol);
    if (Array.isArray(r.exercises) && r.exercises.length) {
      const ex = ZV.make('ol', 'dp-s dp-ex');
      for (const e of r.exercises) { const li = ZV.make('li'); li.append(ZV.make('span', 'dp-x', `${e.name}${e.sets ? ` · ${e.sets} × ${e.reps ?? (e.seconds ? `${e.seconds}″` : '')}` : e.group ? ` · ${e.reps ?? (e.seconds ? `${e.seconds}″` : '')}, ${e.group.rounds} rounds` : ''}${e.notes ? ` · ${e.notes}` : ''}`)); ex.append(li); }
      box.append(ex);
    }
    if (r.description && !(Array.isArray(r.steps) && r.steps.some((s) => s.notes))) box.append(ZV.make('p', 'dp-d', String(r.description)));
  }
});

// today's session card: the blocks of each session planned today
dash.draw('t-sesblocks', (el) => {
  const k = ZV.iso(ZV.today), tp = dash.data('today_plan'), first = tp.status === 'ok' && tp.data[0] ? tp.data[0] : null, day = first && first.when === 'next' ? String(first.date).slice(0, 10) : k;
  const rows = zpRows().filter((r) => r.date === day && Array.isArray(r.steps) && ZV.flatSteps(r.steps).some((b) => b.mid != null));
  el.replaceChildren();
  for (const r of rows) { const c = ZV.make('div', 'chart'); el.append(ZV.make('div', 'sb-n', String(r.name || '')), c); ZV.blocks(c, r.steps, {h: 72, axis: true, sport: r.sport}); }
});
})();
