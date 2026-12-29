# Kit: adding or changing a page

The view is drawn with the Lucy design library: its tokens (`lucy.css`), its parts (`parts.js`,
`table.js`), its charts (`chart-shapes.js`, `chart-draw.js`) and its icons. Build only from these, so a
new page looks like the rest of Lucy. When the rider asks for another look, their wish wins.

## How the page is put together

- `index.html` holds the page's own CSS (after `lucy.css`), the `#zv-host` banner, `<main class="col">`,
  then the scripts in this order: the library (`chart-shapes.js`, `chart-draw.js`, `parts.js`,
  `table.js`, `icons.js`), `d3.min.js`, `host.js` (`dash`: what the page reads with), `core.js` and
  `plan.js` (loaders and calcs), `cp.js` (the Critical Power fit), `act.js` (`Act`: one activity's analysis,
  its four reads `act_*`) and `cal.js` (the Calendar, `window.LUCY_PAGES.cal`, its reads `cal_*`), then
  `live.js`. The same `act.js` and `cal.js` serve a coach's view of the rider (`window.COACH`, zeven-coach).
- `live.js` bridges Lucy into `window.LUCY_DATA` (every dataset as `{title, description, rows, status}`;
  a ride's datasets as `{byRide: {<id>: rows}}`), then loads the page scripts in order: `logic.js` (the
  `Logic` helpers: `L.rows(id)`, dates, formats), `view.js` (`View`: `h`, `s`, `section`, `row`, `stats`,
  `chip`, the places and their order in `PAGES`), `own-parts.js` (Lucy's own parts: the day calendar,
  the week grid, the punchcard), `restore.js` (`Extra`: decoupling, the CP history, the
  energy chart, the week clock, session blocks), `ride-card.js` (`RideCard`: the ride profile, the
  activity card's own lanes), `pages.js` (one function per place, started by
  `View.start({...})`).
- `live.js` also works one load out over both sports (`combine()`): `load_days` holds each day's ride TSS
  and run rTSS; fitness and fatigue are carried from Lucy's own values before the window, and with runs in
  it the page's `pmc` becomes this load (`Logic.loadAll`, `loadOn`, `planLoad`, `planMinutes`).
- `live.js` also dresses every page after it draws: the ⓘ definitions and the chart sparkles
  (`SECTIONS`, by section title), the chapters (`CHAPTERS`), and Lucy's reads (`SUBJECT`: Today, Goal,
  Activities, Nutrition).
- `datasets.json` holds every dataset, one to a line: `"<id>": {title, description, source}`; `{{ride}}`,
  `{{day}}` and `{{TZ}}` are filled by `host.js`.
- `logic.js`, `view.js`, `own-parts.js`, `restore.js` and `pages.js` declare their globals with `const`:
  reach them by name (`Logic`, `View`, `Own`, `Extra`), never through `window`.

## The rules of a page

- **One question per page.** A head, one row of summary cards, then sections: a heading (Title Case),
  its end (a fact or a control), and one part. Chapters group sections in the order a rider reads them.
- **No line that explains the page.** What a chart means goes in its ⓘ (`SECTIONS` in `live.js`).
- **Own history only.** Every band, ring and colour compares the rider with themself; NULL shows `–`.
- **Colours are tokens:** sports `View.SPORT`, zones `View.BAND` (easy, mod, hard), macros `View.MACRO`,
  sleep `View.STAGE`, Lucy's own `var(--pulse)`. Never a hex value.
- **Data values** go in as text (`h`'s children), never `innerHTML`.
- **Controls sit at the end of what they change.** A layout never moves when a value changes; a chart
  with nothing to draw keeps its place and says so.

## Adding a section to a place

1. **Its data.** A dataset in `datasets.json` (a tested query from `recipes.md`, run once with `Archive`
   first), added to `SETS` in `live.js` so the page waits for it, with a loader when its rows need one:
   `dash.loader('<id>', {description: "Turns Lucy's table into rows.", fn: ZV.table})` at the top of
   `live.js`. Column names holding `date`, `day`, `week`, `id`, `title` or `name` stay text.
2. **Its drawing**, in the place's function in `pages.js`:
   `el.append(section("Climbing per Week", "26 Weeks", chartCard((box) => lucyDraw.bars(box, {...}), legend)))`.
   Two sections side by side: `pair(a, b)`. A list: `h("div", {class: "lucy-list"}, rows.map(row))`.
3. **Its definition and sparkle**, in `SECTIONS` in `live.js`, keyed by its exact title:
   `'Climbing per Week': {ask: 'climb-weeks', info: ['What it shows, in plain words.']}`.
   `lucy-deep-read` answers a key it doesn't know from the section's title and page.
4. **Publish** the changed files with `publish_files` (`slug`, `base_version`, only those files).

A new place is a function in `pages.js`, a line in `ALL` and its key in `PAGES` in `view.js` (`[id, label,
icon]`) and its entry in the `View.start({...})` call at the end of `pages.js`. Training (`week`) and
Activities (`ride`) are still drawn but are no places: a way to them lands in the Calendar (`reroute`), one
activity opened in it.

## Charts at hand

`lucyDraw.lanes` (lines over one axis with a shared crosshair), `lucyDraw.bars`, `lucyDraw.line`,
`lucyDraw.scatter`, `lucyDraw.radar` (the spider), `lucyPart.days` (a strip of day tiles),
`lucyPart.session` (a session card), `lucyPart.steps`, `lucyPart.score` (a score card), `tableIn(...)`
(a sortable table), and the page's own: `RideCard.mount` (the ride profile), `Extra.decoupling`, `Extra.cpHistory`,
`Extra.energy`, `Extra.weekClock`, `Extra.blocks`.
