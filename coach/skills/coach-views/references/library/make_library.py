#!/usr/bin/env python3
"""Lucy's base library: one source, two readers.

    python3 -I make_library.py <base-library.json> <coach plugin folder>

Reads the curated workouts, checks them, and writes
  skills/coach-views/references/view/dist/library-data.js   what the page's Library opens with
  skills/coach-plan/references/base-library.md              the same workouts for Lucy in the chat
A check that fails stops the script before anything is written.
"""
import json, re, sys
from pathlib import Path

SRC, PLUGIN = Path(sys.argv[1]), Path(sys.argv[2])
lib = json.loads(SRC.read_text())
KINDS = {"warmup", "steady", "interval", "recovery", "cooldown"}
SPORTS = {"ride", "run", "strength"}
errors = []


# Lucy's rule for a session name (zeven-mcp plan/sessionShape.ts, main of 17 Dec 2026): no length or distance.
_UNIT = r"(?:h\d{0,2}|hrs?|hours?|mins?|minutes?|km|mi)"
_LENGTH = re.compile(r"\d[\s\u2011-]*" + _UNIT + r"(?![^\W_])(?!\s*-?\s*pace\b)", re.I)
_CLOCK = re.compile(r"(?<![\d:])\d{1,2}:\d{2}(?!\d)")
_NOT_A_LENGTH = re.compile(r"\b(?:zone\s*|z)\d(?:\s*[-\u2013/]\s*(?:zone\s*|z)?\d)?|\bvo2", re.I)


def carries_length(name):
    read = _NOT_A_LENGTH.sub(" ", name)
    return bool(_LENGTH.search(read) or _CLOCK.search(read))


def flat(steps):
    out = []
    for s in steps or []:
        if "repeat" in s:
            for _ in range(int(s["repeat"])):
                out.append(s["work"])
                if s.get("rest"):
                    out.append(s["rest"])
        else:
            out.append(s)
    return out


def minutes(w):
    return sum(b["minutes"] for b in flat(w.get("steps")))


def tss(w):
    """As the page prices a planned ride: each step's hours x its intensity squared x 100."""
    if w["sport"] != "ride":
        return None
    bl = flat(w.get("steps"))
    if not bl or any("power_pct_low" not in b for b in bl):
        return None
    return round(sum(b["minutes"] / 60 * ((b["power_pct_low"] + b.get("power_pct_high", b["power_pct_low"])) / 200) ** 2 * 100 for b in bl))


def clock(m):
    m = round(m)
    return f"{m // 60}:{m % 60:02d} h" if m >= 60 else f"{m} min"


def short(m):
    if m < 1:
        return f'{round(m * 60)}"'
    return f"{int(m)}'" if float(m).is_integer() else f"{int(m)}'{round((m % 1) * 60):02d}\""


def band(s):
    if "power_pct_low" not in s:
        return f" in zone {s['zone']}" if "zone" in s else ""
    lo, hi = s["power_pct_low"], s.get("power_pct_high", s["power_pct_low"])
    return f" at {lo}–{hi} %" if hi != lo else f" at {lo} %"


def line(steps):
    """A session's structure in one line, for a reader."""
    parts = []
    for s in steps or []:
        if "repeat" in s:
            rest = s.get("rest")
            parts.append(f"{s['repeat']} × ({short(s['work']['minutes'])}{band(s['work'])}" + (f", {short(rest['minutes'])}{band(rest)}" if rest else "") + ")")
        else:
            parts.append(f"{short(s['minutes'])} {s['kind']}{band(s)}")
    return "; ".join(parts)


folders = {f["id"] for f in lib["folders"]}
seen = set()
for w in lib["workouts"]:
    n = w.get("name", "?")
    for k in ("id", "folder_id", "sport", "name", "purpose", "rider_notes", "coach_notes", "when", "next"):
        if not w.get(k):
            errors.append(f"{n}: {k} missing")
    if w.get("id") in seen:
        errors.append(f"{n}: id used twice")
    seen.add(w.get("id"))
    if w.get("folder_id") not in folders:
        errors.append(f"{n}: unknown folder")
    if w.get("sport") not in SPORTS:
        errors.append(f"{n}: sport")
    if carries_length(n):
        errors.append(f"{n}: a session name with a length in it is refused by Lucy")
    if len(n) > 26:
        errors.append(f"{n}: name is {len(n)} characters, the card cuts it after about 26")
    if len(w.get("purpose", "")) > 34:
        errors.append(f"{n}: purpose is {len(w['purpose'])} characters, the card shows about 34")
    for k in ("purpose", "rider_notes", "coach_notes", "when", "next"):
        t = w.get(k, "")
        if "—" in t or "  " in t:
            errors.append(f"{n}: {k} has a long dash or a double space")
    if w.get("sport") == "strength":
        if not w.get("exercises"):
            errors.append(f"{n}: a strength session needs exercises")
        for e in w.get("exercises", []):
            if not e.get("name"):
                errors.append(f"{n}: an exercise without a name")
        continue
    if not w.get("steps"):
        errors.append(f"{n}: steps missing")
        continue
    for b in flat(w["steps"]):
        if b.get("kind") not in KINDS:
            errors.append(f"{n}: step kind {b.get('kind')}")
        if not (0 < b.get("minutes", 0) <= 600):
            errors.append(f"{n}: step minutes {b.get('minutes')}")
        lo, hi = b.get("power_pct_low"), b.get("power_pct_high")
        if w["sport"] == "ride" and lo is None:
            errors.append(f"{n}: a ride step without a power band")
        if w["sport"] == "run" and lo is not None:
            errors.append(f"{n}: a run step carries no power")
        if lo is not None and not (20 <= lo <= (hi if hi is not None else lo) <= 200):
            errors.append(f"{n}: power band {lo}-{hi}")
        if "cadence_rpm" in b and not (30 <= b["cadence_rpm"] <= 140):
            errors.append(f"{n}: cadence {b['cadence_rpm']}")
    if w.get("total_minutes") is not None and abs(minutes(w) - w["total_minutes"]) > 1e-6:
        errors.append(f"{n}: steps add up to {minutes(w)} min, the workout says {w['total_minutes']}")

if errors:
    print("NOTHING WRITTEN:")
    for e in errors:
        print("  " + e)
    sys.exit(1)

# ---------------------------------------------------------------- the page's library
page_keys = ("id", "folder_id", "sport", "name", "lang", "purpose", "rider_notes", "coach_notes", "steps", "exercises", "videos", "source", "updated_at", "used", "translations")
page = {"version": lib["version"], "folders": lib["folders"], "workouts": []}
for w in lib["workouts"]:
    row = {"lang": "en", "steps": [], "exercises": [], "videos": [], "source": {"kind": "lucy"}, "updated_at": lib["updated_at"], "used": 0, "translations": {}}
    row.update({k: w[k] for k in page_keys if k in w})
    # what the coach reads on the workout: what to look at, when it fits and what comes after it
    # (the page draws the notes as one paragraph, so the three run on as sentences)
    row["coach_notes"] = f"{w['coach_notes']} {w['when']} {w['next']}"
    page["workouts"].append({k: row[k] for k in page_keys})
head = '''// Lucy's base library: the workouts a coach's Library opens with, until the coach changes it. Few on purpose:
// one session for each job in a training week, each with what it is for, the words the athlete reads, and for
// the coach when it fits and what comes after it. Made by make_library.py from base-library.json; the same
// workouts stand in coach-plan/references/base-library.md, so Lucy names them as the page shows them.
// The shape is the one a Zeven tool would answer with (Workout_Library, read; Save_Workout and Delete_Workout,
// written after the coach's yes):
//
//   folders   [{ id, name }]
//   workouts  [{ id, folder_id, sport: "ride" | "run" | "strength", name, purpose, rider_notes, coach_notes,
//                lang, translations: { <lang>: { name, purpose, rider_notes } },
//                steps      Lucy's own session steps, as Up_Next and Draft_Workout carry them:
//                           { kind, minutes, power_pct_low, power_pct_high, cadence_rpm?, notes? }
//                           or { repeat, work: <step>, rest: <step> }; a run's step carries no power
//                exercises  a strength session's, as Lucy keeps them: { name, sets?, reps?, seconds?, rest_s?, notes?, video? }
//                videos     [{ title, url }]
//                source     { kind: "lucy" | "trainingpeaks" | "zwo", ref?, imported_at? }
//                updated_at, used }]
window.LUCY_LIBRARY_SEED = '''
js = head + json.dumps(page, ensure_ascii=False, indent=2) + ";\n"

# ---------------------------------------------------------------- the same for Lucy
md = ["# Lucy's base library", "",
      f"{len(lib['workouts'])} workouts, the ones the coach's Library opens with on their page. Few on purpose: one session for",
      "each job in a training week. The page and this file are made from one source, so a name here is the name the",
      "coach sees.", "",
      "Use it when a change needs a new session and the coach named none of their own: take the one whose job fits,",
      "by its name, with its steps as written, and say the name so the coach finds it on their page. The coach's own",
      "workouts, instructions and words come first: a workout they paste, or a way of working in their notebook,",
      "wins over this set. Power is % of the rider's FTP on the day (Coggan's bands, named as the convention they",
      "are); a rider without a current FTP gets the session by feel in its description, and the test first where the",
      "coach agrees. Planned load is each step's hours × its intensity² × 100; a run and a strength session carry",
      "none. A run's steps carry a `zone` (1 to 6) and no watts: written for a rider, each takes that rider's own",
      "pace or heart-rate band beside it where their run threshold is on file. A strength session is written with",
      "its `focus`, its minutes and its exercises one a line in the description: a rider's session takes no",
      "`exercises` field. No name carries a length: Lucy refuses a session name with one.", "",
      "\"When and next\" says where a workout usually fits and what follows it. It is a guide, never a rule about weeks: no fixed number of hard",
      "days, days between them, or weekly increase is written here, and none is quoted to a coach. The rider's own",
      "weeks decide.", "",
      "Each workout: what it is for, its structure, its length and planned load, when it fits and what comes after",
      "it once it goes well. `steps` are in Lucy's own form, ready for `Draft_Workout`; a step shorter than half a",
      "minute is written as `coach-plan` → \"A workout from the library\" says.", ""]
by_folder = {}
for w in lib["workouts"]:
    by_folder.setdefault(w["folder_id"], []).append(w)
for f in lib["folders"]:
    md += [f"## {f['name']}", ""]
    for w in by_folder.get(f["id"], []):
        facts = []
        if w["sport"] != "strength":
            facts.append(clock(minutes(w)))
        t = tss(w)
        if t is not None:
            facts.append(f"about {t} TSS")
        md += [f"### {w['name']}", "",
               f"- **For:** {w['purpose']}",
               f"- **Session:** {', '.join(facts) + '. ' if facts else ''}" + (line(w["steps"]) if w["sport"] != "strength" else "; ".join(e["name"] + (f" {e['sets']} × {e.get('reps') or str(e.get('seconds')) + ' s'}" if e.get("sets") else "") for e in w["exercises"])) + ".",
               f"- **When and next:** {w['when']} {w['next']}",
               f"- **Words for the rider:** {w['rider_notes']}",
               f"- **For the coach:** {w['coach_notes']}"]
        if w["sport"] == "strength":
            md += ["- `focus`: `" + json.dumps(w["focus"], ensure_ascii=False) + "`",
                   "- Exercises, for the description: `" + json.dumps(w["exercises"], ensure_ascii=False) + "`", ""]
        else:
            md += ["- `steps`: `" + json.dumps(w["steps"], ensure_ascii=False) + "`", ""]

(PLUGIN / "skills/coach-views/references/view/dist/library-data.js").write_text(js)
(PLUGIN / "skills/coach-plan/references/base-library.md").write_text("\n".join(md).rstrip("\n") + "\n")
print(f"{len(lib['workouts'])} workouts in {len(lib['folders'])} folders written to the page and to coach-plan")
for f in lib["folders"]:
    for w in by_folder.get(f["id"], []):
        t = tss(w)
        print(f"  {f['name'][:22]:22}  {w['name']:26}  {clock(minutes(w)) if w['sport'] != 'strength' else '':8}  {str(t) + ' TSS' if t is not None else ''}")
