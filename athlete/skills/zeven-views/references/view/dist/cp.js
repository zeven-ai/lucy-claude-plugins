(() => {
// Critical Power and W′: the 2-parameter model P = CP + W′/t, fitted on the rider's own best 3–20 min of the last
// 90 days (work against time, least squares), drawn against every best from 1 min to 1 h, with how far each sits
// above or below it; and the same fit at each month over their whole history. Each fit carries its own standard
// errors, and it is good when W′ is pinned within a tenth of itself, the pair is one Lucy keeps (CP 80–500 W,
// W′ 5–40 kJ) and the 90 days hold 10 rides with power.
// All fitting is in Lucy's SQL: this file only draws.
dash.loader('cp_fit', {description: "Turns Lucy's table into rows.", fn: ZV.table});
dash.loader('cp_hist', {description: "Turns Lucy's table into rows.", fn: ZV.table});
const zcIn = (r) => r.in_fit === true || r.in_fit === 'true';
const zcGood = (r) => r.fit === 'good';
const zcWhy = (r) => (zcGood(r) ? 'good fit' : `weak fit: ${{rides: 'under 10 rides with power', range: 'outside what Lucy keeps'}[r.why] || 'W′ not pinned'}`);
const zcN = (v) => (v != null && v !== '' ? +v : null);
const zcW = (v) => `${Math.round(+v)} W`;
const zcDur = (s) => (s < 3600 ? `${Math.round(s / 60)} min` : `${+(s / 3600).toFixed(1)} h`);
const zcTicks = [60, 120, 180, 300, 600, 1200, 1800, 3600];
const zcTick = (s) => (s < 3600 ? `${Math.round(s / 60)}′` : '1 h');
// the newest effort in the fit counts as old past six weeks: the window then leans on its first half
const zcOld = 42;

dash.calc('cp_head', {inputs: ['cp_fit'], title: 'Critical Power in short', description: 'Your CP and W′ now with how sure each is, whether the fit is good, how CP compares with the FTP Lucy uses, your best hour against the model, and how old the newest effort in the fit is.', fn: (fit) => {
  const r = fit[0];
  if (!r) return [];
  const hour = fit.find((q) => +q.duration_s === 3600);
  return [{cp: +r.cp, wp: +r.wp_kj, se_cp: zcN(r.se_cp_w), se_wp: zcN(r.se_wp_kj), good: zcGood(r), why: zcWhy(r), rides: zcN(r.nride), n: zcN(r.fit_n),
    age: zcN(r.effort_age_d), newest: r.newest_effort || null, ftp: zcN(r.ftp_now), hour: hour && hour.res_w != null ? +hour.res_w : null, hour_w: hour ? +hour.power_w : null,
    cp_inv: zcN(r.cp_inv), wp_inv: zcN(r.wp_inv_kj), alt: r.cp_inv != null ? `${Math.round(+r.cp_inv)} W and ${ZV.num(r.wp_inv_kj)} kJ` : null}];
}});

// the headline: CP and W′ large, how firm the fit is, then three comparisons
const zcStat = (label, value, unit, sub) => {
  const d = ZV.make('div', 'cp-stat'), b = ZV.make('b', '', value);
  if (unit) b.append(ZV.make('small', '', unit));
  d.append(ZV.make('span', '', label), b);
  if (sub) d.append(ZV.make('em', '', sub));
  return d;
};
const zcChip = (t, cls) => { const s = ZV.make('span', `chip ${cls || ''}`); s.append(ZV.make('span', '', t)); return s; };
dash.draw('cp-hero', (el) => {
  const data = ZV.rows(el, 'cp_head');
  if (!data) return;
  const r = data[0], top = ZV.make('div', 'cp-top'), chips = ZV.make('div', 'chips cp-chips');
  top.append(zcStat('Critical Power', String(Math.round(r.cp)), 'W', r.se_cp != null ? `± ${ZV.num(r.se_cp)} W` : null),
    zcStat('W′', ZV.num(r.wp), 'kJ', r.se_wp != null ? `± ${ZV.num(r.se_wp)} kJ` : null));
  chips.append(zcChip(r.why, r.good ? 'ok' : 'mid'));
  if (r.n != null) chips.append(zcChip(`bests from ${r.n} ${r.n === 1 ? 'ride' : 'rides'}`));
  if (r.newest) chips.append(zcChip(`newest ${ZV.md(ZV.day(r.newest))} · ${r.age} d ago`, r.age > zcOld ? 'mid' : ''));
  top.append(chips);
  const cmp = ZV.make('div', 'cp-cmp');
  const one = (label, v, sub, cls) => { const d = ZV.make('div', 'cp-c'); d.append(ZV.make('span', '', label), ZV.make('b', cls || '', v)); if (sub) d.append(ZV.make('em', '', sub)); cmp.append(d); };
  if (r.ftp != null) one('Against FTP', `${ZV.sg(Math.round(r.cp - r.ftp))} W`, `the FTP Lucy uses, ${r.ftp} W`);
  if (r.hour != null) one('Your hour vs the model', `${ZV.sg(Math.round(r.hour))} W`, `${r.hour_w} W held for 60 min`, r.hour < 0 ? 'lo' : '');
  if (r.cp_inv != null) one('The other fit', `${Math.round(r.cp_inv)} W · ${ZV.num(r.wp_inv)} kJ`, 'power against 1/time');
  el.replaceChildren(top, cmp);
});
dash.draw('v-cp-alt', (el) => { const s = dash.data('cp_head'), r = s.status === 'ok' ? s.data[0] : null; el.textContent = r && r.alt ? r.alt : '—'; });

// the curve: your bests and the model over 1 min to 1 h, the fitted window shaded, CP as its floor; below it,
// how far each best sits above or below the model
dash.draw('c-cp-curve', (el) => {
  const data = ZV.rows(el, 'cp_fit');
  if (!data) return;
  el.replaceChildren();
  const rows = data.filter((r) => r.power_w != null).map((r) => ({...r, x: +r.duration_s, p: +r.power_w, m: +r.model_w, e: +r.res_w}));
  if (!rows.length) return;
  const cp = +rows[0].cp, wp = +rows[0].wp_kj * 1000;
  const w = Math.max(280, el.clientWidth), ml = 34, mr = 8, H = 210, gap = 26, RH = 64, AX = 18, h = H + gap + RH + AX;
  const x = d3.scaleLog().domain([60, 3600]).range([ml, w - mr]);
  const pMax = d3.max(rows, (r) => r.p), y = d3.scaleLinear().domain([Math.min(cp, d3.min(rows, (r) => r.p)) - 12, pMax * 1.06]).nice().range([H, 8]);
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', h);
  const cid = `cpclip${Math.random().toString(36).slice(2, 8)}`;
  svg.append('defs').append('clipPath').attr('id', cid).append('rect').attr('x', ml).attr('y', 0).attr('width', w - ml - mr).attr('height', H);
  // the fitted window
  svg.append('rect').attr('x', x(180)).attr('y', 0).attr('width', x(1200) - x(180)).attr('height', H).attr('rx', 6).style('fill', 'var(--pulse-5)');
  svg.append('text').attr('class', 'cp-lab').attr('x', (x(180) + x(1200)) / 2).attr('y', 14).attr('text-anchor', 'middle').text('fitted: 3–20 min');
  // y grid and labels
  for (const v of y.ticks(4)) {
    svg.append('line').attr('x1', ml).attr('x2', w - mr).attr('y1', y(v)).attr('y2', y(v)).style('stroke', 'var(--border-light)');
    svg.append('text').attr('x', ml - 6).attr('y', y(v) + 3).attr('text-anchor', 'end').text(v);
  }
  // CP: the floor the curve flattens onto
  svg.append('line').attr('class', 'ref').attr('x1', ml).attr('x2', w - mr).attr('y1', y(cp)).attr('y2', y(cp));
  svg.append('text').attr('class', 'b halo').attr('x', ml + 4).attr('y', y(cp) + 14).text(`CP ${Math.round(cp)} W`);
  // the model, smooth, clipped where it runs off the top
  const xs = d3.range(0, 121).map((i) => 60 * 60 ** (i / 120));
  svg.append('path').attr('clip-path', `url(#${cid})`).datum(xs).attr('fill', 'none').style('stroke', 'var(--pulse)').attr('stroke-width', 2).attr('stroke-linecap', 'round')
    .attr('d', d3.line().x((s) => x(s)).y((s) => y(cp + wp / s)));
  // W′ made visible: at 5 min, the store spent over the effort lifts it this far above CP
  const s5 = 300, top5 = cp + wp / s5;
  if (y(top5) > 4) {
    const bx = x(s5);
    svg.append('line').attr('x1', bx).attr('x2', bx).attr('y1', y(cp)).attr('y2', y(top5)).style('stroke', 'var(--c-warm)').attr('stroke-width', 2).attr('stroke-linecap', 'round');
    svg.append('text').attr('class', 'cp-wp halo').attr('x', bx - 7).attr('y', (y(cp) + y(top5)) / 2 + 4).attr('text-anchor', 'end').text(`W′ adds ${Math.round(wp / s5)} W at 5′`);
  }
  // your bests
  svg.append('g').selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(r.x)).attr('cy', (r) => y(r.p)).attr('r', (r) => (zcIn(r) ? 3.6 : 3.2))
    .style('fill', (r) => (zcIn(r) ? 'var(--fg-primary)' : 'var(--bg-elevated-1)')).style('stroke', 'var(--fg-primary)').attr('stroke-width', 1.3);
  // above or below the model
  const y0 = H + gap, ext = Math.ceil(Math.max(10, d3.max(rows.filter((r) => r.x >= 120), (r) => Math.abs(r.e)) || 10) / 5) * 5, yr = d3.scaleLinear().domain([-ext, ext]).range([y0 + RH, y0]).clamp(true);
  svg.append('rect').attr('x', x(180)).attr('y', y0).attr('width', x(1200) - x(180)).attr('height', RH).attr('rx', 6).style('fill', 'var(--pulse-5)');
  svg.append('line').attr('x1', ml).attr('x2', w - mr).attr('y1', yr(0)).attr('y2', yr(0)).style('stroke', 'var(--border-strong)');
  for (const v of [-ext, ext]) svg.append('text').attr('x', ml - 6).attr('y', yr(v) + (v > 0 ? 8 : 0)).attr('text-anchor', 'end').text(`${v > 0 ? '+' : '−'}${Math.round(Math.abs(v))}`);
  const bw = Math.max(3, Math.min(9, (w - ml - mr) / rows.length - 4));
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.x) - bw / 2).attr('width', bw)
    .attr('y', (r) => Math.min(yr(r.e), yr(0))).attr('height', (r) => Math.max(1, Math.abs(yr(r.e) - yr(0)))).attr('rx', Math.min(2, bw / 2))
    .style('fill', (r) => (r.e >= 0 ? 'var(--c-cypress)' : 'var(--c-rush)')).style('fill-opacity', (r) => (zcIn(r) ? 1 : 0.55));
  // bars past the scale stop at its edge, with a notch; the lane's title says how far they go
  const cut = rows.filter((q) => Math.abs(q.e) > ext);
  svg.append('g').selectAll('rect').data(cut).join('rect').attr('x', (r) => x(r.x) - bw / 2 - 1).attr('width', bw + 2).attr('height', 2).attr('y', (r) => (r.e < 0 ? y0 + RH - 7 : y0 + 5)).style('fill', 'var(--bg-elevated-1)');
  const worst = cut.length ? cut.reduce((a, b) => (Math.abs(b.e) > Math.abs(a.e) ? b : a)) : null;
  svg.append('text').attr('class', 'cp-lab').attr('x', ml).attr('y', y0 - 8).text('Your best against the model (W)');
  if (worst) svg.append('text').attr('x', w - mr).attr('y', y0 - 8).attr('text-anchor', 'end').text(`under ${zcDur(d3.max(cut, (r) => r.x) + 1).replace(' min', '′')} cut, to ${ZV.sg(Math.round(worst.e))}`);
  // the time axis
  for (const s of zcTicks) {
    const anchor = s === 60 ? 'start' : s === 3600 ? 'end' : 'middle';
    svg.append('text').attr('x', x(s)).attr('y', h - 3).attr('text-anchor', anchor).text(zcTick(s));
  }
  // one crosshair over both
  const cross = svg.append('line').attr('class', 'cross').attr('y1', 0).attr('y2', y0 + RH).style('visibility', 'hidden');
  const ring = svg.append('circle').attr('r', 6).style('fill', 'none').style('stroke', 'var(--pulse)').attr('stroke-width', 2).style('visibility', 'hidden');
  const t = ZV.tipper(el);
  svg.on('pointermove', (e) => {
    const [mx, my] = d3.pointer(e), r = rows[d3.minIndex(rows, (q) => Math.abs(x(q.x) - mx))];
    if (!r) return;
    cross.attr('x1', x(r.x)).attr('x2', x(r.x)).style('visibility', 'visible');
    ring.attr('cx', x(r.x)).attr('cy', y(r.p)).style('visibility', 'visible');
    t.show(x(r.x), Math.min(my, y(r.p)), `${zcDur(r.x)} · ${zcIn(r) ? 'in the fit' : 'outside the fit'}`, [['Your best', zcW(r.p)], ['The model', zcW(r.m)], ['Against it', `${ZV.sg(Math.round(r.e))} W`], ['Set', `${ZV.md(ZV.day(r.date))} · ${ZV.title(r)}`]]);
  }).on('pointerleave', () => { cross.style('visibility', 'hidden'); ring.style('visibility', 'hidden'); t.hide(); });
});

// the history in short: now, a year ago, the highest good fit
dash.draw('cp-hist-head', (el) => {
  const data = ZV.rows(el, 'cp_hist');
  if (!data) return;
  const good = data.filter(zcGood), last = data[data.length - 1], out = [];
  const ago = d3.utcDay.offset(ZV.day(last.date), -365);
  const yearAgo = d3.least(good.filter((r) => Math.abs(ZV.day(r.date) - ago) <= 42 * 864e5), (r) => Math.abs(ZV.day(r.date) - ago));
  const peak = good.length ? good.reduce((a, b) => (+b.cp > +a.cp ? b : a)) : null;
  out.push(zcChip(`now ${last.cp} W${zcGood(last) ? '' : ', weak fit'}`, 'v'));
  if (yearAgo) out.push(zcChip(`a year before ${yearAgo.cp} W · ${ZV.sg(+last.cp - +yearAgo.cp)} W`, 'v'));
  if (peak) out.push(zcChip(`highest good fit ${peak.cp} W · ${new Intl.DateTimeFormat(ZV.L, {month: 'short', year: 'numeric', timeZone: 'UTC'}).format(ZV.day(peak.date))}`, 'v'));
  out.push(zcChip(`${good.length} of ${data.length} months fit well`));
  el.replaceChildren(...out);
});

// the history: three lanes over one time axis, the line joining good fits only, every window a dot
dash.draw('c-cp-hist', (el) => {
  const data = ZV.rows(el, 'cp_hist');
  if (!data) return;
  el.replaceChildren();
  const rows = data.map((r) => ({...r, x: ZV.day(r.date), good: zcGood(r), cp: +r.cp, wp: +r.wp_kj, se_cp: zcN(r.se_cp_w), se_wp: zcN(r.se_wp_kj), pm: zcN(r.wp_pm_pct), ftp: zcN(r.ftp)})).filter((r) => r.x);
  if (rows.length < 2) return;
  const good = rows.filter((r) => r.good), w = Math.max(280, el.clientWidth), ml = 34, mr = 8;
  const x = d3.scaleUtc().domain(d3.extent(rows, (r) => r.x)).range([ml, w - mr]);
  const L = [{k: 'cp', label: 'Critical Power and FTP (W)', h: 120, c: 'var(--pulse)', also: 'ftp'}, {k: 'wp', label: 'W′ (kJ), with how sure each is', h: 76, c: 'var(--c-warm)', err: 'se_wp'}, {k: 'pm', label: 'How sure W′ is, ± % · weak above the dashed 10 %', h: 44, c: 'var(--fg-quaternary)', bars: true}];
  const GAP = 30, AX = 18, h = d3.sum(L, (l) => l.h + GAP) + AX;
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', h);
  let top = 0;
  const ys = [];
  for (const l of L) {
    const vals = rows.map((r) => r[l.k]).concat(l.also ? rows.map((r) => r[l.also]) : [], l.err ? rows.flatMap((r) => (r[l.err] != null ? [r[l.k] - r[l.err], r[l.k] + r[l.err]] : [])) : []).filter((v) => v != null);
    const y = d3.scaleLinear().domain(l.bars ? [0, Math.max(12, d3.max(vals) || 0)] : d3.extent(vals)).nice().range([top + GAP + l.h, top + GAP + 4]);
    ys.push(y);
    svg.append('text').attr('class', 'cp-lab').attr('x', ml).attr('y', top + GAP - 8).text(l.label);
    for (const v of y.ticks(l.bars ? 2 : 3)) {
      svg.append('line').attr('x1', ml).attr('x2', w - mr).attr('y1', y(v)).attr('y2', y(v)).style('stroke', 'var(--border-light)');
      svg.append('text').attr('x', ml - 6).attr('y', y(v) + 3).attr('text-anchor', 'end').text(v);
    }
    if (l.bars) {
      const bw = Math.max(2, Math.min(8, (w - ml - mr) / rows.length - 3));
      svg.append('line').attr('class', 'ref').attr('x1', ml).attr('x2', w - mr).attr('y1', y(10)).attr('y2', y(10));
      svg.append('g').selectAll('rect').data(rows.filter((r) => r.pm != null)).join('rect').attr('x', (r) => x(r.x) - bw / 2).attr('width', bw).attr('y', (r) => y(r.pm)).attr('height', (r) => Math.max(1, y(0) - y(r.pm))).attr('rx', 1.5)
        .style('fill', (r) => (r.pm <= 10 ? 'var(--fg-tertiary)' : 'var(--c-rush)')).style('fill-opacity', (r) => (r.pm <= 10 ? 0.7 : 0.55));
    } else {
      if (l.also) svg.append('path').datum(rows.filter((r) => r.ftp != null)).attr('fill', 'none').style('stroke', 'var(--fg-tertiary)').attr('stroke-dasharray', '4 3').attr('stroke-width', 1.2)
        .attr('d', d3.line().curve(d3.curveStepAfter).x((r) => x(r.x)).y((r) => y(r.ftp)));
      const segs = [];
      for (const r of good) { const sg = segs[segs.length - 1]; if (sg && r.x - sg[sg.length - 1].x <= 70 * 864e5) sg.push(r); else segs.push([r]); }
      segs.slice(1).forEach((sg, i) => { const a = segs[i][segs[i].length - 1], b = sg[0];
        svg.append('line').attr('x1', x(a.x)).attr('x2', x(b.x)).attr('y1', y(a[l.k])).attr('y2', y(b[l.k])).style('stroke', l.c).style('stroke-opacity', 0.35).attr('stroke-dasharray', '2 4').attr('stroke-width', 1.5); });
      if (l.err) svg.append('g').selectAll('line').data(rows.filter((r) => r[l.err] != null)).join('line').attr('x1', (r) => x(r.x)).attr('x2', (r) => x(r.x))
        .attr('y1', (r) => y(r[l.k] - r[l.err])).attr('y2', (r) => y(r[l.k] + r[l.err])).style('stroke', l.c).attr('stroke-width', 1.5).attr('stroke-linecap', 'round').style('stroke-opacity', (r) => (r.good ? 0.45 : 0.25));
      for (const sg of segs) svg.append('path').datum(sg).attr('fill', 'none').style('stroke', l.c).attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('d', d3.line().curve(d3.curveMonotoneX).x((r) => x(r.x)).y((r) => y(r[l.k])));
      svg.append('g').selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(r.x)).attr('cy', (r) => y(r[l.k])).attr('r', (r) => (r.good ? 3.4 : 3))
        .style('fill', (r) => (r.good ? l.c : 'var(--bg-elevated-1)')).style('stroke', l.c).attr('stroke-width', 1.3).style('stroke-opacity', (r) => (r.good ? 1 : 0.6));
      const last = rows[rows.length - 1];
      svg.append('text').attr('class', 'b').attr('x', w - mr).attr('y', top + GAP - 8).attr('text-anchor', 'end').text(`now ${l.k === 'cp' ? `${last.cp} W` : `${ZV.num(last.wp)} kJ`}`);
    }
    top += GAP + l.h;
  }
  const yrs = d3.utcYear.range(d3.utcYear.ceil(x.domain()[0]), x.domain()[1]);
  for (const yv of yrs) {
    svg.append('line').attr('x1', x(yv)).attr('x2', x(yv)).attr('y1', GAP).attr('y2', top).style('stroke', 'var(--border-medium-base)');
    svg.append('text').attr('class', 'b').attr('x', x(yv)).attr('y', h - 3).attr('text-anchor', 'middle').text(yv.getUTCFullYear());
  }
  const cross = svg.append('line').attr('class', 'cross').attr('y1', GAP).attr('y2', top).style('visibility', 'hidden');
  const t = ZV.tipper(el);
  svg.on('pointermove', (e) => {
    const [mx, my] = d3.pointer(e), r = rows[d3.minIndex(rows, (q) => Math.abs(x(q.x) - mx))];
    if (!r) return;
    cross.attr('x1', x(r.x)).attr('x2', x(r.x)).style('visibility', 'visible');
    t.show(x(r.x), my, `90 days to ${ZV.mdy(r.x)}`, [['CP', `${r.cp} W${r.se_cp != null ? ` ± ${ZV.num(r.se_cp)}` : ''}`], ['W′', `${ZV.num(r.wp)} kJ${r.se_wp != null ? ` ± ${ZV.num(r.se_wp)}` : ''}`],
      ['FTP Lucy used', r.ftp != null ? `${r.ftp} W` : '—'], ['Rides with power', String(r.nride ?? '—')], ['Bests from', r.nfit != null ? `${r.nfit} ${+r.nfit === 1 ? 'ride' : 'rides'}` : '—'],
      ['Newest effort', r.effort_age_d != null ? `${r.effort_age_d} d before` : '—'], ['Fit', zcWhy(r).replace(' fit', '')]]);
  }).on('pointerleave', () => { cross.style('visibility', 'hidden'); t.hide(); });
});
})();
