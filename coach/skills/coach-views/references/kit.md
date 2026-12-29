# Kit: how the coach's page is put together

The page is drawn with the Lucy design library, exactly as Lucy's designers ship it: its tokens (`lucy.css`),
its parts (`parts.js`, `table.js`) and its charts (`chart-shapes.js`, `chart-draw.js`). Build only from
these, so a new page looks like the rest of Lucy. The design system's eight rules hold on every page: one
question per page; a head, at most one summary, then sections (a heading and one part); a control at the end
of what it changes; the wide column (`--page-column-wide`) because the page is about many people; no line that explains the page; colour is meaning (Cypress done, Warm watch, Rush missed).

## The files

- `index.html`: the sidebar and bottom bar (Athletes, Library, Notes), the head (title, the picked count,
  Open, Pin, Compare, the order, squad, show and rider dropdowns), the parts of every page (each a direct
  child of `<main>` with `data-page`), `#cv-status` (what the page says while it reads Lucy), then the scripts.
- `coach-live.js`: finds Lucy by her `Coach_Board` tool, reads the roster and the squad, then per rider one
  `Archive` statement (`RIDER_SQL`), `Rider_Calendar` and `Rider_Thread`, six calls in flight at once. It fills
  `window.ZEVEN_DATA` (`{today, datasets: {riders, board, compliance_weeks, weeks, fitness, sleep, this_week,
  notes, notebook}}`, each `{title, description, columns, rows}`, every row with `rider_id`), then loads
  `rider-icons.js`, `rider.js` and `view.js`. Lucy's marks around a rider's words come off; every word is
  shown as text only.
- `view.js`: the riders as one record each (`riders`), the state the coach sets (kept in the browser), the
  places in `PAGES`, the Athletes table, Notes and Compare, and the way into the Library. It hands what
  `rider.js` needs over in `window.CoachView`.
- `library.js`, `library.css`: the Library's four views (the library, a workout, the editor, import) under
  `#library`, and `window.CoachLibrary` for the rider view's panel. `library-data.js` is Lucy's base library (written by
  `library/make_library.py`, never by hand) and the
  shape of a workout (Lucy's own steps, as `Up_Next` and `Draft_Workout` carry them). The workouts are kept
  in the browser (`localStorage`, key `zeven-coach-library`). `coach-library.js` draws the panel under the
  places in `rider.html` and takes a drop on a Calendar day (`.cal-day[data-date]`).
- `rider.html`: the Rider place, in a frame over the whole page (`#rider-frame`): the rider's own Lucy page
  for the rider in its address (`rider.html?rider=<id>`): the Calendar first, then the rider page's
  Form, Night, Nutrition and Goal (its Today, Training and Activities stay in its files, out of the navigation:
  a way to one of them lands in the Calendar, `COACH.reroute`). It reads
  Lucy through the squad page's own Claude bridge (same page, same origin) and its declaration. Made by
  `build_rider_view.py` from the rider page: every dataset names the rider (`kind: "athlete"`, `{{rider}}`), the
  check-in becomes an Archive call whose answer carries the goal and the time zone, the rider's calendar and
  Lucy's reads stay out.
- `cal.js`, `cal.css` (the Calendar) and `act.js`, `act.css` (an opened activity) are the rider page's own
  (zeven-views 0.11): the rider reads them on their page, the coach here, and each knows a coach's view by
  `window.COACH` (so `coach-mode.js` loads before them). In a coach's view the Calendar's plan is
  `cal_a` and `cal_b` (`Rider_Calendar` from two Mondays, the second only for a six-week month; its sessions
  with their minutes, cancelled ones with why, races and weeks flattened to rows by `k`), set as
  `cala`/`calb`/`calz` from the month; on the rider's own page it is `cal_plan` (the Archive's plan), which this
  build leaves out. Both read `cal_acts` (the activities, a run's estimated rTSS beside a ride's TSS) and
  `cal_days` (resting HR, HRV, sleep). Fitness, fatigue and form are the rider page's one load over both sports
  (`load_days`, worked out in its `live.js`: `Logic.loadOn`), and a planned run's load is `Logic.planLoad`
  (its minutes at the rider's usual rTSS an hour). An activity with a recording opens in place with the rider
  page's `ride` renderer (`View.renderer("ride")`), whose end calls `Act.decorate`: planned and done, the
  analysis chart, laps, zones and the force profile take the place of its profile; its month numbers are
  swapped for the activity's own; opened from the Calendar it has no month of activities (the Calendar is its picker).
  `act.js` reads `act_sum`, `act_detail`, `act_laps`, `act_zones` on the `act` param, each carrying the
  activity's id in its rows; the chart's channel picks are kept per sport (`lucy-channels-<sport>`).
- `coach-mode.js`: what the coach adds to the rider page: the way back to the squad in
  every head, the rider picker under Lucy's lockup, the check-in loader, and the rider page's words that speak
  to "you" read as "their" (`coach-words.js`, made by the script).
- `rider.js`: the parts of the former Overview (no longer in the rider view's places; kept for a page that wants them back), one function per section (`renderStats`, `renderWeek`, `renderLook`,
  `renderDone`, `renderBook`, and `renderHours`, `renderNights`, `renderFitness` where a page holds them).
- `view.css`: the page's own layout from the spacing tokens. It never restyles a Lucy class.

## Adding a section to the former Overview (out of the places since 0.4.3)

1. **Its data:** a new `k` in `RIDER_SQL` (one more `UNION ALL SELECT '<k>', d, t, a … h`, the same ten
   columns), read in `rider()` in `coach-live.js` into a dataset or a field of the board row. Run it once for
   one rider with `Archive` first.
2. **Its place:** a section in `overview()` in `coach-mode.js` (`View.section(title, end, part)`), its part an
   empty box with an id.
3. **Its drawing:** a function in `rider.js`, listed in `render(r)` with its box's id. A chart over time takes the row alone
   (`lucyDraw.line`, `lucyDraw.bars`, `lucyDraw.lanes`), records are `lucyPart.table`, a few facts a
   `lucy-list`. A part with nothing to draw keeps its place with a `lucy-empty` that says what is missing.
4. **Publish** the changed files with `publish_files` (`slug`, `base_version`, only those files).

## Adding a place

A function that draws it, an entry in `PAGES` in `view.js` (`title`, and `filters` if the squad filters
change it), its parts in `index.html` with `data-page`, and a row in the sidebar and the bottom bar (raise
`--places` on the bottom bar). Lucy's app words and icons where Lucy has the place: Training (Lightning),
Nutrition (BowlFood), Night (Moon), Activities (Pulse).

## Checking a change

Load the page with the library's `check.js` (in Lucy's design system package, not shipped here) at 390px,
820px and 1280px on every place: `lucyCheck()` lists what breaks a rule, `await lucyCheck.shifts()` presses
every choice and lists what moves. Mend every finding before publishing.
