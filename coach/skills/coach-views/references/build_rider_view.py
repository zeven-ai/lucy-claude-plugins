#!/usr/bin/env python3
"""Turn the rider's own Lucy page (zeven-views view/dist) into the coach's rider view.

    python3 -I build_rider_view.py <rider page folder> <out folder>

The rider page is used as it is: from zeven 0.11 it carries the Calendar (cal.js) and the activity analysis
(act.js) itself, and its view.js and live.js know a coach's view (window.COACH). Only five things change here,
each small and named:
  rider.html     the rider page's index.html, with the coach's style lines and coach-words.js + coach-mode.js
                 loaded before act.js and cal.js (they read window.COACH when they load)
  datasets.json  every Lucy call names the rider (kind "athlete", id {{rider}}); the check-in, which a coach
                 cannot call for a rider, becomes an Archive call whose answer carries the rider's goal and
                 time zone; the rider's own Google calendar, the page store (Lucy's reads) and the rider's own
                 plan read (cal_plan: a coach reads the rider's calendar from Rider_Calendar) are left out
  host.js        Lucy is found by Archive; the rider comes from the address (?rider=); in the coach's page
                 the frame borrows the page's own Claude bridge; answers are cleaned of Lucy's marks
  coach-words.js the rider page's own words that speak to "you", each as a coach reads it ("their")
  cal.js         each day cell names its date (data-date), so the Library's panel can drop a workout on a day
rider.html also loads coach-library.js (the Library's panel) after cal.js.
Every other file is copied unchanged. A step that no longer matches the rider page fails loudly.
"""
import json, re, shutil, sys
from pathlib import Path

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
UUID = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"


def patch(text, old, new, name):
    if text.count(old) != 1:
        sys.exit(f"{name}: expected one match for {old[:70]!r}, found {text.count(old)}")
    return text.replace(old, new)


# ---------- datasets.json ----------
ds = json.loads((SRC / "datasets.json").read_text())
out = {}
for key, d in ds.items():
    src = d.get("source", {})
    if src.get("kind") != "call" or src.get("connector") != "Lucy" or key == "cal_plan":
        continue  # the rider's calendar, the page store and the rider's own plan read are the rider's own
    req = src.get("args", {}).get("request")
    if not isinstance(req, dict) or req.get("kind") != "self":
        sys.exit(f"datasets.json: {key} does not call Lucy for the viewer as expected")
    req["kind"] = "athlete"
    req["id"] = "{{rider}}"
    rules = src.setdefault("rules", {})
    rules["rider"] = {"description": "The rider this page shows, one of the coach's riders", "pattern": UUID}
    if src.get("tool") == "Check_In":
        src["tool"] = "Archive"
        req["input"] = {"sql": "SELECT 1 AS one"}
        d["description"] = "The rider's goal, the days to it and the rider's time zone, from what every Lucy answer carries."
        d.setdefault("langs", {})["sql"] = "sql"
    out[key] = d
# the Calendar: a month of weeks, planned beside done (the coach's own datasets, read like the rest)
DAY = "^[0-9]{4}-[0-9]{2}-[0-9]{2}$"
def cal_rules(*keys):
    r = {"rider": {"description": "The rider this page shows, one of the coach's riders", "pattern": UUID}}
    for k in keys:
        r[k] = {"description": "A day of the weeks the Calendar shows", "pattern": DAY}
    return r
for key, frm in [("cal_a", "cala"), ("cal_b", "calb")]:
    out[key] = {"title": "The rider's calendar, five weeks", "description": "Five weeks from the given Monday: each planned session with its minutes, estimated TSS and Lucy's verdict, the activity that answered it, the activities no session asked for, the cancelled sessions, the races, and each week planned against done with fitness and form on its last day.",
                "source": {"kind": "call", "connector": "Lucy", "tool": "Rider_Calendar", "args": {"request": {"kind": "athlete", "id": "{{rider}}", "input": {"from": "{{%s}}" % frm}}}, "rules": cal_rules(frm)}}
# the activities, the nights, the four reads of an opened activity and the load over both sports come with the
# rider page (cal_acts, cal_days, act_*, load_days) and are read for the rider like the rest
for key in ["cal_acts", "cal_days", "act_sum", "act_detail", "act_laps", "act_zones", "load_days"]:
    if key not in out:
        sys.exit(f"datasets.json: the rider page has no {key}: build from zeven 0.11 or later")
(OUT / "datasets.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))

# ---------- host.js ----------
h = (SRC / "host.js").read_text()
h = patch(h, "const FINDER = {Lucy: 'Check_In', 'Google Calendar': 'list_events'};",
          "const FINDER = {Lucy: 'Archive'}; // coach: Lucy is found by Archive; the rider's own calendar is not the coach's", "host.js")
h = patch(h, "let params = {...DEFAULTS}, pver = 0, runtime = null;",
          "// coach: the rider this page shows comes from its address (rider.html?rider=<id>)\n"
          "  const RIDER = (() => { const r = new URLSearchParams(location.search).get('rider') || ''; return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(r) ? r : ''; })();\n"
          "  let params = {...DEFAULTS, rider: RIDER}, pver = 0, runtime = null;", "host.js")
h = patch(h, "  const take = async (id, result, server, input) => {\n    let answer = result && result.payload !== undefined ? result.payload : result;\n    if (answer && typeof answer === 'object' && !Array.isArray(answer) && Object.keys(answer).length === 1 && 'result' in answer) answer = answer.result;\n    answer = parse(answer);",
          "  // coach: Lucy marks a rider's words for a model that reads them; the page shows every word as text only,\n"
          "  // so the marks come off. An answer about a rider may hold its table at the top: it is put where the\n"
          "  // loaders read it (data).\n"
          "  const UNTRUSTED = /^\\s*<untrusted_[a-z_]+>\\s*([\\s\\S]*?)\\s*<\\/untrusted_[a-z_]+>\\s*$/;\n"
          "  const clean = (v) => { if (typeof v === 'string') { const m = v.match(UNTRUSTED); return m ? m[1] : v; } if (Array.isArray(v)) return v.map(clean); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [clean(k), clean(x)])); return v; };\n"
          "  const tableAtTop = (a) => (a && typeof a === 'object' && !Array.isArray(a) && a.data === undefined && Array.isArray(a.columns) && Array.isArray(a.rows) && a.rows.every(Array.isArray) ? {...a, data: {columns: a.columns, rows: a.rows, row_count: a.row_count}} : a);\n"
          "  const take = async (id, result, server, input) => {\n    let answer = result && result.payload !== undefined ? result.payload : result;\n    if (answer && typeof answer === 'object' && !Array.isArray(answer) && Object.keys(answer).length === 1 && 'result' in answer) answer = answer.result;\n    answer = tableAtTop(clean(parse(answer)));", "host.js")
h = patch(h, "const items = (result && Array.isArray(result.content) ? result.content : []).filter((b) => b && b.type === 'text').map((b) => parse(b.text));",
          "const items = (result && Array.isArray(result.content) ? result.content : []).filter((b) => b && b.type === 'text').map((b) => tableAtTop(clean(parse(b.text))));", "host.js")
h = patch(h, "  const use = (n) => (window.claude && typeof window.claude.use === 'function' ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null));",
          "  // coach: inside the coach's page this view stands in a frame of the same page, and reads Lucy through\n"
          "  // that page's own Claude bridge; opened alone it uses its own\n"
          "  const BRIDGE = (() => { try { if (window.parent !== window && window.parent.claude && typeof window.parent.claude.use === 'function') return window.parent.claude; } catch { /* another origin */ } return window.claude; })();\n"
          "  const use = (n) => (BRIDGE && typeof BRIDGE.use === 'function' ? Promise.resolve(BRIDGE.use(n)).catch(() => null) : Promise.resolve(null));", "host.js")
h = h.replace("to see your numbers.", "to see this rider\\'s numbers.")  # inside a single-quoted JS string
h = h.replace("Lucy needs your OK to read your data on this page. She only reads; nothing changes.",
              "Lucy needs your OK to read this rider\\'s data on this page. She only reads; nothing changes.")
(OUT / "host.js").write_text(h)

# ---------- view.js ----------
# the rider page's view.js knows a coach's view itself (window.COACH): the Calendar first, then Form, Night,
# Nutrition and Goal; the way back to the squad in every head; the coach's pages beside the rider's
v = (SRC / "view.js").read_text()
for need in ["window.COACH ? [\"cal\", \"form\", \"sleep\", \"fuel\", \"goal\"]", "window.COACH.way()", "window.COACH.started"]:
    if need not in v:
        sys.exit(f"view.js: the rider page does not know a coach's view ({need}): build from zeven 0.11 or later")
(OUT / "view.js").write_text(v)

# ---------- live.js: the pages load once ----------
# Before the pages start, every answer that arrives calls load(); in Claude a watched answer comes more than once
# (kept, then fresh), so the pages were loaded again for each, and each run of pages.js started the view anew
lv = (SRC / "live.js").read_text()
if "if (!loading) { loading = true; load(); }" not in lv:  # a rider page from 0.10.1 on may carry the guard itself
    lv = patch(lv, "  const first = Date.now();\n", "  const first = Date.now();\n  let loading = false; // coach: the pages load once\n", "live.js")
    lv = patch(lv, "{ sig = next; load(); }", "{ sig = next; if (!loading) { loading = true; load(); } }", "live.js")
(OUT / "live.js").write_text(lv)

# ---------- rider.html ----------
x = (SRC / "index.html").read_text()
x = patch(x, "<title>Lucy</title>", "<title>Lucy Coach, Rider</title>", "index.html")
x = patch(x, '<meta name="zeven-views"', '<meta name="zeven-coach-rider" content="from zeven-views">\n<meta name="zeven-views"', "index.html")
x = patch(x, "</style>", """  /* coach: Lucy's reads and the buttons that ask her for one are the rider's own, so a coach's view leaves them out */
  .lucy-read-sec, .lucy-mini-button[aria-label^="Ask"] { display: none !important; }
  /* coach: the rider shown, picked in the navigation, under Lucy's lockup */
  .coach-who { padding: 0 0 var(--space-4); }
  .coach-who .lucy-dropdown, .coach-who .lucy-select { width: 100%; }
  /* coach: an activity opened from the Calendar: the Calendar is its picker, so the rider page's calendar of
     rides stays out */
  .cal-act > .sec:has(.ride-cal-card) { display: none; }
  /* coach: a chart of the Overview in its card, its legend under it */
  .r-card { padding: var(--card-pad); display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-3); }
</style>""", "index.html")
x = patch(x, '    <div class="lucy-pagehead-flow" data-page="cal" hidden></div>',
          '    <div class="lucy-pagehead-flow" data-page="cal" hidden></div>\n    <div class="lucy-pagehead-flow" data-page="coach" hidden></div>', "index.html")
x = patch(x, '<script src="act.js"></script>',
          '<!-- coach: the rider page, read for one of the coach\'s riders (before act.js and cal.js: they read window.COACH) -->\n<script src="rider-icons.js"></script>\n<script src="rider.js"></script>\n<script src="coach-words.js"></script>\n<script src="coach-mode.js"></script>\n<script src="act.js"></script>', "index.html")
# the Library's panel, after the Calendar it drops workouts on
x = patch(x, '<script src="cal.js"></script>', '<script src="cal.js"></script>\n<script src="coach-library.js"></script>', "index.html")
(OUT / "rider.html").write_text(x)

# ---------- coach-words.js: the page's words that speak to "you", as a coach reads them ----------
FILES = ["pages.js", "live.js", "run.js", "restore.js", "own-parts.js", "logic.js", "core.js", "plan.js", "cp.js", "act.js", "cal.js"]
lit = re.compile(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`", re.S)
you = re.compile(r"\b(you|your|you're|yours|yourself|you've|you'll|you'd)\b", re.I)
acts = re.compile(r"\byou (can )?(open|pick|press|tap|click|see|scroll|step|say)\b", re.I)  # the viewer acting on the page: kept
OBJ = re.compile(r"\b(against|for|to|with|at|on|of|from|about|beside|behind|than|like|tell|show|give|ask|help|let|suit|suits|keep|remind|send|carried|carries|builds|build) you\b", re.I)
def adapt(p):
    p = OBJ.sub(lambda m: m.group(1) + (" Them" if m.group(0).endswith("You") else " them"), p)
    for a, b in [(r"\bYou're\b", "They're"), (r"\byou're\b", "they're"), (r"\bYou've\b", "They've"), (r"\byou've\b", "they've"),
                 (r"\bYou'll\b", "They'll"), (r"\byou'll\b", "they'll"), (r"\bYou'd\b", "They'd"), (r"\byou'd\b", "they'd"),
                 (r"\byourself\b", "themselves"), (r"\byours\b", "theirs"), (r"\bYours\b", "Theirs"),
                 (r"\bYour\b", "Their"), (r"\byour\b", "their"), (r"\bYou\b", "They"), (r"\byou\b", "they")]:
        p = re.sub(a, b, p)
    return p
pairs = {}
for f in FILES:
    if not (SRC / f).exists():
        continue
    for m in lit.finditer((SRC / f).read_text()):
        t = next(g for g in m.groups() if g is not None)
        for piece in re.split(r"\$\{(?:[^{}]|\{[^{}]*\})*\}", t):
            piece = piece.replace("\\'", "'").replace('\\"', '"').replace("\\n", " ").strip(" ,.:;·—–-(")
            if len(piece) < 6 or "${" in piece or "`" in piece or "<" in piece or "[" in piece or "='" in piece or '="' in piece or not you.search(piece) or acts.search(piece):
                continue
            a = adapt(piece)
            if a != piece:
                pairs[piece] = a
words = sorted(pairs.items(), key=lambda kv: -len(kv[0]))
(OUT / "coach-words.js").write_text("// The rider page's own words that speak to the rider, each as their coach reads it. Made by\n"
                                    "// build_rider_view.py from the rider page's scripts; made again whenever they change.\n"
                                    "window.COACH_WORDS = " + json.dumps(words, ensure_ascii=False, indent=0) + ";\n")

# ---------- the coach's own files, where they sit beside this script ----------
HERE = Path(__file__).resolve().parent
for f in ["coach-mode.js"]:
    if (HERE / f).exists():
        shutil.copy2(HERE / f, OUT / f)

# ---------- every other file, unchanged ----------
WRITTEN = {p.name for p in OUT.iterdir() if p.name in {'datasets.json', 'host.js', 'view.js', 'live.js', 'rider.html', 'coach-words.js', 'coach-mode.js'}}
# the coach's own Calendar and analysis of 0.4 are the rider page's cal.js and act.js now
for old in ["coach-act.js", "coach-act.css", "coach-cal.js", "coach-cal.css"]:
    if (OUT / old).exists():
        (OUT / old).unlink()
for f in SRC.iterdir():
    # the rider page's own files are taken afresh (a rebuild in a folder that holds an older one must not keep it);
    # the files this script writes, and the squad's index.html, are not
    if f.is_file() and f.name not in WRITTEN | {"index.html", "thumb.png"}:
        shutil.copy2(f, OUT / f.name)
# ---------- cal.js: each day cell names its date, so the Library's panel can drop a workout on it ----------
cal_text = patch((OUT / "cal.js").read_text(),
                 'const cell = h("div", { class: `cal-day${d === T ? " is-today" : ""}${out ? " is-out" : ""}${d > T ? " is-ahead" : ""}` });',
                 'const cell = h("div", { class: `cal-day${d === T ? " is-today" : ""}${out ? " is-out" : ""}${d > T ? " is-ahead" : ""}`, "data-date": d });',
                 "cal.js")
(OUT / "cal.js").write_text(cal_text)
print(f"rider view: {len(out)} datasets for a coach, {len(words)} phrases for a coach's eyes")
