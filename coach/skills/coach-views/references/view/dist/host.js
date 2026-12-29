// Lucy's view as a page of its own: what a dashboard host gives the view's scripts (window.dash), built on the
// viewer's own connectors (claude.use('mcp')) and the page's private store (claude.use('db')).
// The view's scripts don't change: they read datasets, declare loaders and calcs, and register drawings.
// The datasets are in datasets.json beside this file: {id: {title, description, source}}, where a source is
// {kind: 'call', connector, tool, args, rules?} or {kind: 'store', path}.
(() => {
  const ZERO = '00000000-0000-0000-0000-000000000000';
  const DEFAULTS = {ride: ZERO, wk: '', day: ''};
  // a reopened page draws at once from the last answers it kept (up to a week), and asks Lucy again behind them
  // whenever they are over a minute old: one stale answer never sticks
  const CACHE = {staleTime: 60 * 1000, gcTime: 7 * 24 * 3600 * 1000};
  // a connector is found by a tool only it has, whatever the viewer named it
  const FINDER = {Lucy: 'Archive'}; // coach: Lucy is found by Archive; the rider's own calendar is not the coach's
  const CONNECT = new Set(['needs_reauth', 'server_not_connected', 'selection_required', 'server_not_found']);
  const DECLINED = new Set(['not_in_manifest', 'blocked_by_policy', 'approval_required', 'consent_required', 'not_granted', 'capability_disabled', 'capability_removed']);
  // waiting for the viewer's OK: a watch never asks again by itself, the page's button does
  const PENDING = new Set(['approval_required', 'consent_required', 'consent_pending']);
  const answered = new Set(); // connectors that have answered this page once

  let DS = {};
  const st = {}, ver = {}, loaders = {}, calcs = {}, memo = {}, draws = new Map(), ondata = [], live = {}, wanted = new Set();
  // coach: the rider this page shows comes from its address (rider.html?rider=<id>)
  const RIDER = (() => { const r = new URLSearchParams(location.search).get('rider') || ''; return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(r) ? r : ''; })();
  let params = {...DEFAULTS, rider: RIDER}, pver = 0, runtime = null;
  const empty = (status, extra) => ({status, data: [], ...extra});
  const get = (id) => st[id] || empty('loading');
  const put = (id, s) => { st[id] = s; ver[id] = (ver[id] || 0) + 1; schedule(); };
  const parse = (t) => { if (typeof t !== 'string') return t; try { return JSON.parse(t); } catch { return t; } };

  // the rider's time zone: Lucy's from the check-in, else this browser's; null while the check-in loads
  const zoneOk = (v) => typeof v === 'string' && /^[A-Za-z]+(?:[/_+-][A-Za-z0-9]+)*$/.test(v);
  const findKey = (o, k, depth = 0) => {
    if (!o || typeof o !== 'object' || depth > 4) return undefined;
    if (typeof o[k] === 'string') return o[k];
    for (const v of Object.values(o)) { const r = findKey(v, k, depth + 1); if (r !== undefined) return r; }
    return undefined;
  };
  const zone = () => {
    const c = get('checkin');
    if (c.status === 'loading' && DS.checkin) { want('checkin'); return null; }
    const z = findKey(c.raw, 'timezone');
    if (zoneOk(z)) return z;
    const b = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zoneOk(b) ? b : 'UTC';
  };

  // the call's input with each {{name}} filled from the filters, or null while one isn't ready or breaks its rule
  const argsFor = (id) => {
    const src = DS[id].source, rules = src.rules || {};
    let ready = true;
    const fill = (v) => {
      if (typeof v === 'string') return v.replace(/\{\{(\w+)\}\}/g, (m, k) => {
        const x = k === 'TZ' ? zone() : params[k];
        const r = rules[k];
        if (x == null || x === '' || (k !== 'TZ' && !(r && r.pattern && new RegExp(r.pattern).test(String(x))))) { ready = false; return m; }
        return String(x);
      });
      if (Array.isArray(v)) return v.map(fill);
      if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([a, b]) => [a, fill(b)]));
      return v;
    };
    const out = fill(src.args ?? {});
    return ready ? out : null;
  };

  // an answer through the dataset's loader into rows, as a dashboard host would hand them over
  const rowsOf = (out) => {
    if (Array.isArray(out)) return {data: out, columns: Object.keys(out[0] || {}), truncated: false};
    if (out && Array.isArray(out.rows)) return {data: out.rows, columns: out.columns || Object.keys(out.rows[0] || {}), truncated: !!out.truncated, meta: out.meta};
    if (out && 'data' in out) return {data: out.data, columns: out.columns || [], truncated: !!out.truncated, meta: out.meta};
    return {data: out, columns: [], truncated: false};
  };
  // coach: Lucy marks a rider's words for a model that reads them; the page shows every word as text only,
  // so the marks come off. An answer about a rider may hold its table at the top: it is put where the
  // loaders read it (data).
  const UNTRUSTED = /^\s*<untrusted_[a-z_]+>\s*([\s\S]*?)\s*<\/untrusted_[a-z_]+>\s*$/;
  const clean = (v) => { if (typeof v === 'string') { const m = v.match(UNTRUSTED); return m ? m[1] : v; } if (Array.isArray(v)) return v.map(clean); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [clean(k), clean(x)])); return v; };
  const tableAtTop = (a) => (a && typeof a === 'object' && !Array.isArray(a) && a.data === undefined && Array.isArray(a.columns) && Array.isArray(a.rows) && a.rows.every(Array.isArray) ? {...a, data: {columns: a.columns, rows: a.rows, row_count: a.row_count}} : a);
  const take = async (id, result, server, input) => {
    let answer = result && result.payload !== undefined ? result.payload : result;
    if (answer && typeof answer === 'object' && !Array.isArray(answer) && Object.keys(answer).length === 1 && 'result' in answer) answer = answer.result;
    answer = tableAtTop(clean(parse(answer)));
    const items = (result && Array.isArray(result.content) ? result.content : []).filter((b) => b && b.type === 'text').map((b) => tableAtTop(clean(parse(b.text))));
    const call = (tool, args) => runtime.mcp.callTool(server, tool, args).then((r) => r.payload);
    const at = result && result.cache ? result.cache.storedAt : Date.now();
    try {
      const L = loaders[id];
      const out = L ? await L.fn({answer, items, call, args: input}) : answer;
      answered.add(server);
      put(id, {status: 'ok', ...rowsOf(out), raw: answer, at});
    } catch (e) {
      put(id, empty('error', {message: String((e && e.message) || e), raw: answer, at}));
    }
  };
  const fail = (id, e, entry, retry, server) => {
    const code = (e && e.code) || 'upstream_error', message = (e && e.message) || 'Lucy did not answer';
    if (CONNECT.has(code)) return put(id, empty('connect', {code, message}));
    if (DECLINED.has(code)) return put(id, empty('declined', {code, message}));
    if (get(id).status === 'ok') return; // a passing failure: the last rows stay
    // a first read that came back retryable before this connector ever answered: the viewer's OK was not given
    // (the prompt closed or timed out). Asking again unprompted would only stack prompts: the page's button asks.
    if (code === 'upstream_error' && e && e.retryable && !answered.has(server)) return put(id, empty('declined', {code: 'consent_pending', message}));
    if (e && e.retryable && retry && !entry.retried) {
      entry.retried = true;
      setTimeout(() => { if (live[id] === entry) retry(); }, Math.min(e.retryAfterMs || 1500, 15000) + Math.random() * 500);
      return;
    }
    put(id, empty('error', {code, message}));
  };

  // a saved request or read: the viewer's own documents in the page's store, live
  const store = (id) => {
    const path = DS[id].source.path.replace(/^data\/users\/me\//, `data/users/${runtime.uid}/`);
    const entry = {key: path, stop() {}};
    live[id] = entry;
    if (!runtime.db || !runtime.uid) return put(id, empty('ok'));
    const timer = setTimeout(() => { if (get(id).status === 'loading') put(id, empty('ok', {late: true})); }, 10000);
    try {
      entry.stop = runtime.db.collection(path).onSnapshot(
        (snap) => { clearTimeout(timer); put(id, {status: 'ok', data: snap.docs.filter((d) => d.exists).map((d) => ({...d.data(), id: d.id})), columns: []}); },
        (e) => { clearTimeout(timer); put(id, empty('error', {message: (e && e.message) || 'The page store did not answer'})); });
    } catch (e) { clearTimeout(timer); put(id, empty('error', {message: String(e.message)})); }
  };

  // a heavy page: {rows, meta} counted in the chat and saved beside the page (a file of the artifact or one of its /_blob/ assets)
  const file = (id) => {
    const url = String(DS[id].source.url || DS[id].source.path || '');
    live[id] = {key: url, stop() {}};
    if (!/^(\/_blob\/|[a-z0-9_-]+(\/[a-z0-9_.-]+)*\.json$)/i.test(url)) return put(id, empty('error', {message: 'A saved page must live beside the page'}));
    fetch(url).then((r) => { if (!r.ok) throw new Error(`The saved page answered ${r.status}`); return r.json(); }).then(async (json) => {
      const L = loaders[id];
      const out = L ? await L.fn({answer: json, items: []}) : json;
      put(id, {status: 'ok', ...rowsOf(out), meta: (out && out.meta) || json.meta, updated: DS[id].updated});
    }).catch((e) => put(id, empty('error', {message: String((e && e.message) || e)})));
  };

  const sync = (id) => {
    const src = DS[id].source;
    if (src.kind === 'store') { if (!live[id]) store(id); return; }
    if (src.kind === 'file') { if (!live[id]) file(id); return; }
    const server = runtime.server[src.connector];
    if (!runtime.mcp || !server) {
      const s = runtime.mcp ? 'connect' : 'declined';
      if (get(id).status !== s) put(id, empty(s, {code: runtime.mcp ? 'server_not_connected' : 'not_granted', message: `${src.connector} is not connected to this page`}));
      return;
    }
    const input = argsFor(id), key = input ? JSON.stringify(input) : null, cur = live[id];
    if (cur && cur.key === key) return;
    if (cur) { cur.stop(); delete live[id]; }
    if (!input) { if (get(id).status !== 'loading' || get(id).data.length) put(id, empty('loading')); return; }
    if (cur) put(id, empty('loading')); // another ride or day: the old rows were someone else's answer
    const entry = {key, stop() {}};
    live[id] = entry;
    const retry = () => runtime.mcp.callTool(server, src.tool, input, {cache: CACHE}).then((r) => live[id] === entry && take(id, r, server, input), (e) => live[id] === entry && fail(id, e, entry, null, server));
    entry.stop = runtime.mcp.watchTool(server, src.tool, input, (ev) => {
      if (live[id] !== entry) return;
      if (ev.type === 'data') take(id, ev.result, server, input);
      else fail(id, ev.error, entry, retry, server);
    }, {cache: CACHE});
  };
  function want(id) {
    if (!DS[id] || calcs[id]) return;
    wanted.add(id);
    if (runtime) sync(id);
  }
  const restart = () => { for (const id of Object.keys(live)) { if (DS[id].source.kind === 'store') continue; live[id].stop(); delete live[id]; } for (const id of wanted) sync(id); };

  // one line above the tabs when Lucy can't be read here, with the one thing that fixes it
  const banner = () => {
    const box = document.getElementById('zv-host');
    if (!box || !runtime) return;
    const say = box.querySelector('span'), btn = box.querySelector('button');
    const of = (name) => Object.keys(DS).filter((id) => DS[id].source.connector === name && wanted.has(id)).map(get);
    const code = (of('Lucy').find((s) => s.status === 'connect' || s.status === 'declined') || {}).code;
    const calPending = of('Google Calendar').some((s) => PENDING.has(s.code));
    let text = '', allow = false;
    if (!runtime.mcp) text = 'Open this page in Claude, signed in, to see this rider\'s numbers.';
    else if (!runtime.server.Lucy || CONNECT.has(code)) text = 'Lucy isn\'t connected for you here. Connect Lucy in Claude\'s Settings → Connectors, then reopen this page.';
    else if (PENDING.has(code)) { text = 'Lucy needs your OK to read this rider\'s data on this page. She only reads; nothing changes.'; allow = true; }
    else if (DECLINED.has(code)) text = 'Zeven is turned off for this page. Turn it back on in the page\'s connector settings to see this rider\'s numbers.';
    else if (calPending) { text = 'Your calendar needs your OK to show on Today. It is only read.'; allow = true; }
    box.hidden = !text;
    if (say.textContent !== text) say.textContent = text;
    btn.hidden = !allow;
  };
  // one call per connector still waiting, one after the other: each call is what asks the viewer
  const allow = async (btn) => {
    btn.disabled = true;
    for (const name of ['Lucy', 'Google Calendar']) {
      const id = [...wanted].find((i) => DS[i].source.connector === name && PENDING.has(get(i).code) && argsFor(i));
      if (!id || !runtime.server[name]) continue;
      try { await runtime.mcp.callTool(runtime.server[name], DS[id].source.tool, argsFor(id), {cache: CACHE}); answered.add(runtime.server[name]); } catch { /* the line stays: they can try again */ }
    }
    restart();
    btn.disabled = false;
  };

  let queued = false;
  const tick = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16);
  function schedule() { if (queued) return; queued = true; tick(() => { queued = false; render(); }); }
  const drawOne = (name) => {
    const d = draws.get(name);
    if (!d) return;
    for (const el of document.querySelectorAll(`[data-draw="${name}"]`)) {
      if (el.closest('[hidden]')) continue;
      try {
        if (typeof d.spec === 'function') d.spec(el);
        else {
          if (!d.made.has(el)) { el.replaceChildren(); d.made.set(el, d.spec.mount ? d.spec.mount(el) : undefined); }
          if (d.spec.update) d.spec.update(el, d.made.get(el));
        }
      } catch (e) { console.error(`[zv] drawing ${name}:`, e); }
    }
  };
  function render() {
    for (const f of ondata) { try { f(); } catch (e) { console.error('[zv] onData:', e); } }
    for (const name of draws.keys()) drawOne(name);
    banner();
  }
  const vkey = (id) => (calcs[id] ? `(${calcs[id].inputs.map(vkey).join(',')})` : `${id}.${ver[id] || 0}`);

  const dash = {
    colors: ['var(--pulse)', 'var(--c-sky)', 'var(--c-warm)', 'var(--c-cypress)'],
    loader(id, o) { loaders[id] = o; },
    calc(id, o) { calcs[id] = o; },
    data(id) {
      const c = calcs[id];
      if (c) {
        const ins = c.inputs.map((i) => dash.data(i));
        const bad = ins.find((s) => s.status !== 'ok');
        if (bad) return {status: bad.status, data: null, message: bad.message};
        const k = `${vkey(id)}:${pver}`;
        if (memo[id] && memo[id].k === k) return memo[id].v;
        let v;
        try { v = {status: 'ok', data: c.fn(...ins.map((s) => s.data))}; } catch (e) { v = {status: 'error', data: null, message: String(e.message)}; console.error(`[zv] calc ${id}:`, e); }
        memo[id] = {k, v};
        return v;
      }
      if (!DS[id]) return empty(runtime ? 'missing' : 'loading');
      want(id);
      return get(id);
    },
    onData(fn) { ondata.push(fn); schedule(); },
    draw(name, spec) {
      if (spec === undefined) return drawOne(name);
      draws.set(name, {spec, made: new WeakMap()});
      schedule();
    },
    params() { return {...params}; },
    setParams(p) {
      let moved = false;
      for (const [k, v] of Object.entries(p || {})) if (params[k] !== v) { params[k] = v; moved = true; }
      if (!moved) return;
      pver += 1;
      if (runtime) for (const id of [...wanted]) if (DS[id].source.kind !== 'store') sync(id);
      schedule();
    },
    resetParams() { dash.setParams({...DEFAULTS}); },
    setLink(name) { try { if (/^[A-Za-z0-9-]+$/.test(String(name))) history.replaceState(null, '', `#${name}`); } catch { /* a frame that keeps its own address */ } },
    refresh(id) {
      const src = DS[id] && DS[id].source, input = src && src.kind === 'call' ? argsFor(id) : null;
      if (runtime && runtime.mcp && input && runtime.server[src.connector]) runtime.mcp.invalidate(runtime.server[src.connector], src.tool, input).catch(() => {});
    },
    // for the offline bench: the input a dataset's call carries now
    __argsFor: (id) => (DS[id] ? argsFor(id) : null),
    __state: (id) => get(id),
  };
  window.dash = dash;

  // coach: inside the coach's page this view stands in a frame of the same page, and reads Lucy through
  // that page's own Claude bridge; opened alone it uses its own
  const BRIDGE = (() => { try { if (window.parent !== window && window.parent.claude && typeof window.parent.claude.use === 'function') return window.parent.claude; } catch { /* another origin */ } return window.claude; })();
  const use = (n) => (BRIDGE && typeof BRIDGE.use === 'function' ? Promise.resolve(BRIDGE.use(n)).catch(() => null) : Promise.resolve(null));
  const boot = async () => {
    const box = document.getElementById('zv-host');
    if (box) box.querySelector('button').addEventListener('click', (e) => allow(e.currentTarget));
    const [ds, mcp, db, user] = await Promise.all([
      fetch('datasets.json').then((r) => r.json()).catch((e) => { console.error('[zv] datasets.json:', e); return {}; }),
      use('mcp'), use('db'), use('user'),
    ]);
    DS = ds;
    let uid = null;
    try { uid = user ? await user.id() : null; } catch { uid = null; }
    const server = {};
    if (mcp) {
      try {
        const {servers} = await mcp.listTools();
        for (const [name, tool] of Object.entries(FINDER)) {
          const s = (servers || []).find((x) => x && x.kind !== 'artifact' && (x.tools || []).some((t) => t && t.name === tool));
          if (s) server[name] = s.server;
        }
      } catch (e) { console.error('[zv] listTools:', e); }
    }
    runtime = {mcp, db, uid, server};
    for (const id of wanted) sync(id);
    schedule();
  };
  // drawings follow the page's width (never its height, which the drawings themselves change)
  let width = 0;
  new ResizeObserver((es) => { const w = Math.round(es[0].contentRect.width); if (w !== width) { width = w; schedule(); } }).observe(document.documentElement);
  // a page whose `hidden` comes off draws then, at its real width
  new MutationObserver((records) => { if (records.some((r) => !r.target.hidden)) schedule(); })
    .observe(document.documentElement, {subtree: true, attributes: true, attributeFilter: ['hidden']});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot);
})();
