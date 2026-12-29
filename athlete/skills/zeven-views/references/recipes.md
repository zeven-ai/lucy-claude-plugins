# Recipes: Lucy data for Zeven views

Every query here ran against a live Lucy archive (the recipes on 28/11/2026, the view's own datasets on 4/12/2026) through `Archive` (or `Scan`) with
`{request: {kind: "self", input: {…}}}`. Copy the SQL as it is; change only windows and labels.
A dataset is always
`{title, description, source: {kind: "call", connector: "Lucy", tool: "Archive", args: {request: {kind: "self", input: {sql}}}}}`.

## The loader for every Archive dataset

Archive answers `{data: {columns, rows: [[…]], row_count, …}}`. Whole numbers often arrive as text.

In the view, the loader is `ZV.table`; it also passes a saved file's rows through. Declare it once per
dataset, in the page's own script: `dash.loader('<id>', {description: "Turns Lucy's table into rows.", fn: ZV.table})`.
This is what it does, for a page outside the view:

```js
  const lucyTable = ({answer}) => {
    if (answer == null) throw new Error('Lucy sent an empty answer');
    if (typeof answer === 'string') throw new Error(answer.slice(0, 300));
    if (answer.error) throw new Error(typeof answer.error === 'string' ? answer.error : String(answer.error.message || 'Lucy reported an error'));
    if (answer.data === undefined && Array.isArray(answer.rows)) return {columns: Object.keys(answer.rows[0] || {}), rows: answer.rows, truncated: false};
    const t = answer.data;
    if (!t || !Array.isArray(t.columns) || !Array.isArray(t.rows)) throw new Error('Lucy answered without a table');
    const numeric = /^-?\d{1,15}(\.\d+)?$/, text = /date|day|week|id|title|name/;
    const rows = t.rows.map((r) => Object.fromEntries(t.columns.map((c, i) => [c, typeof r[i] === 'string' && numeric.test(r[i]) && !text.test(c) ? Number(r[i]) : r[i]])));
    return {columns: t.columns, rows, truncated: typeof t.row_count === 'number' && t.row_count > t.rows.length};
  };
```

The athlete's today rides every answer, at `answer.today` or `answer.data.today`: read both.

## The view's datasets

`view/dist/datasets.json` holds every one exactly as it is published (its sources are `view/datasets.py` and
`view/datasets_kept.json`); `kit.md` says how a page reads them. What they share:

- **One activity, once.** Queries over `activities` begin with the steps `g`, `h` and `u`: activities of
  the same day and sport family whose times overlap form one group, and `rn = 1` keeps the one with load,
  then the one with recorded data, then the longest. Copy the three steps from `datasets/acts`.
- **Not only `Archive`.** `checkin` calls `Check_In`, `upnext` calls `Up_Next` (the plan ahead with each
  session's steps), `ride_profile` calls `Activity_Replay` with `{activity_id: "{{ride}}", sql}` over that
  ride's `samples`, and `cal` calls the calendar connector's `list_events`; their loaders are in
  `core.js` and `plan.js`. `ZV.table` reads the rest. `reads` and `asks` are the page's own store
  (`data/users/me/lucy/…`), never Lucy.
- **The filters.** `{{ride}}` (a UUID) carries its rule in `source.rules` on `ride`, `ride_curve`,
  `ride_buckets` and `ride_profile`; `{{day}}` carries its own on `cal`. Copy the rule as it is into any new dataset that uses
  the same blank. The Week page's `wk` filter is read by the page only; no query uses it.
- **Critical Power** (`cp_fit`, `cp_hist`, drawn by `cp.js`): P = CP + W′/t, fitted in SQL by least squares of work
  (P·t) on time over the best 3–20 min of `power_curve` (rides) in a 90-day window. `cp_fit` also carries the fit
  the other way (P on 1/t) as a check, each best's distance from the model, the fit's error and the age of its
  newest effort, the standard errors of CP and W′, the rides with power and the FTP Lucy uses; `cp_hist` repeats the
  fit at every month since the first ride with power. Both grade a fit `good` when W′ is known within a tenth of
  itself (its standard error ≤ 10 % of W′), CP and W′ fall within what Lucy's `Set_Critical_Power` keeps (80–500 W,
  5–40 kJ) and the 90 days hold 10 rides or more with power, else `weak` with `why` (`rides`, `wprime` or `range`). Every threshold is about the rider's own data, never a population norm; how the skills use
  the fit is in `zeven-plan` `references/critical-power.md`.
- **Food** counts the last six weeks up to today; averages count complete days only (three meals or more).

## More pages (light: live datasets)

The view already shows training load and weekly zones (Form) and the next sessions (Today). Each recipe
below is headed with its dataset id, then its title; the ids are free in the view.

### `climb` — Climbing per week
Columns: `week, ascent_m, with_altitude, sessions`. `ascent_m` is NULL in a week whose activities carry
no altitude: it shows `—` (a chart draws no bar), never 0. Show `with_altitude` in its own column,
"With altitude", beside "Sessions".

```sql
SELECT CAST(date_trunc('week', date) AS DATE) AS week, CAST(round(sum(ascent_m)) AS INTEGER) AS ascent_m, count(*) FILTER (WHERE ascent_m IS NOT NULL) AS with_altitude, count(*) AS sessions FROM activities WHERE date >= CAST(date_trunc('week', current_date) AS DATE) - 175 GROUP BY 1 ORDER BY 1
```

### `zones_4w` — Time in power zones, last 4 weeks
Columns: `zone, hours, rides`. Coggan zones 1–7. Empty without power: say "No power in the last
4 weeks" and nothing else.

```sql
SELECT zone, round(sum(seconds) / 3600.0, 2) AS hours, count(DISTINCT activity_id) AS rides FROM zones WHERE date >= current_date - 28 GROUP BY zone ORDER BY zone
```

### `hrv_sleep` — HRV against hours asleep
Columns: `date, hrv, asleep_h`. A scatter, one dot per night, last 90 nights. Never a population
"good HRV" line: only the athlete's own nights.

```sql
SELECT date, round(hrv_rmssd_ms) AS hrv, round(asleep_h, 1) AS asleep_h FROM sleep WHERE date >= current_date - 90 AND hrv_rmssd_ms IS NOT NULL AND asleep_h IS NOT NULL ORDER BY date
```

### `compliance` — Plan outcomes, last 4 weeks
Columns: `verdict, label, ord, n, total, trained`. `awaiting_data` and `not_sent` are never "missed":
keep Lucy's labels.

```sql
SELECT v.verdict, v.label, v.ord, count(c.session_id) AS n, sum(count(c.session_id)) OVER () AS total, sum(CASE WHEN v.ord <= 2 THEN count(c.session_id) ELSE 0 END) OVER () AS trained FROM (VALUES ('executed_as_structured', 'Done as structured', 1), ('trained_on_planned_day', 'Trained that day', 2), ('pending', 'Today', 3), ('awaiting_data', 'Waiting for the file', 4), ('not_sent', 'Never sent to a device', 5), ('missed', 'Missed', 6)) AS v(verdict, label, ord) LEFT JOIN plan_compliance c ON c.verdict = v.verdict AND c.planned_date > current_date - 28 AND c.planned_date <= current_date GROUP BY v.verdict, v.label, v.ord ORDER BY v.ord
```

## A graph on every ride (light: the Ride page)

A dataset for the Ride page carries the blank `{{ride}}` where the ride's id goes, and the rule from
`datasets/ride` beside its args (copy `source.rules` as it is). When the rider picks a ride, the page
fills the blank and the graph draws again. Before saving, run it once with an id from `rides` in place
of the blank. Build its card as `kit.md` → "Parts" says: a detail card in the Ride section, with its
own sparkle.

### `ride_gradient` — Power and heart rate on each gradient
Time, average power and heart rate in each gradient band of the open session, from descents to the
steepest. Empty for a session without a GPS track or power: the drawing says so.

```sql
SELECT bin AS gradient, bin_order, round(seconds / 60.0, 1) AS minutes, round(avg_power_w) AS avg_w, round(avg_hr_bpm) AS avg_hr FROM gradient_buckets WHERE CAST(activity_id AS VARCHAR) = '{{ride}}' ORDER BY bin_order
```

## Writing a new query

Read-only, one statement, all arithmetic in SQL (the page only draws). Run it once in the chat with
`Archive` before you save it, and check its columns are the ones the page reads. Lucy's own tool
description lists every table and its honest meaning (NULL = never measured; `moving_s` for hours;
`power_curve`, `load`, `zones` are cycling with power; `wellness_baseline` holds the athlete's own
bands). If one Archive query answers in seconds, the page is light: a live dataset.

## Heavy pages (saved, refreshed when a ride arrives)

A page whose numbers need every ride's second-by-second data runs through `Scan` (about 40 s per
400 rides): too slow for a page that opens. Compute it in the chat, save the result as a file in the
view, and show when it was last counted.

1. Run the `Scan` (below), read its `rows`.
2. Write `{rows, meta}` as JSON: `meta` is a list of `{label, value}` with
   `{label: "Scan sql", value: <sql>, type: "code", lang: "sql"}`,
   `{label: "Reduce", value: <reduce>, type: "code", lang: "sql"}`,
   `{label: "As of", value: <date of the newest ride counted>}`.
3. Upload it (`upload_asset`) and add the dataset to `datasets.json` as `kit.md` says:
   `{title, description, source: {kind: "file", url: <the /_blob/ url>, name: "<id>.json", format: "json"}, updated: {at: <now>, by: "Lucy Scan"}}`.
   The page reads the file's `rows`, and its `meta` beside them.
   Tell the rider that anyone who can open the view can read the saved numbers.
4. The page shows "As of <date>" under the page title (`kit.md` → "As of line"), and the page's id
   goes on the refresh list (`refresh.md`).

When Lucy gains a table for the same analysis, "update my views" moves the page onto a live dataset.

### `durability` — Best power late in their long rides
The best mean power over 1, 5 and 20 minutes after a ride's cumulative work passed the rider's own
threshold, beside the best of the same rides at any point (fresh). A window counts only when the ride runs
its whole length. Each row also counts the rides that got there with that long left, out of the rides
with power: say both.

1. **Their threshold.** Read their longer rides first, with `Archive`:

   ```sql
   SELECT count(*) AS rides_with_power, CAST(round(quantile_cont(l.work_kj, 0.75)) AS INTEGER) AS top_quarter_kj, CAST(round(quantile_cont(l.work_kj, 0.75) / 250) * 250 AS INTEGER) AS threshold_kj, CAST(round(max(l.work_kj)) AS INTEGER) AS longest_kj FROM load l JOIN activities a ON CAST(a.id AS VARCHAR) = CAST(l.activity_id AS VARCHAR) WHERE a.sport = 'ride' AND l.work_kj IS NOT NULL AND a.date >= current_date - 365
   ```

   Offer `threshold_kj` (the work their longer rides reach, rounded) with that basis, or the number the
   rider names. With a current weight, kJ per kilo can say it in their terms. Put it in the page's title
   line ("after 1,000 kJ") and in the `meta` of the saved file.
2. **The scan.** `Scan` input: `{sport: "ride", date_from: "<one year back>", sql, reduce}`, with
   `<kJ>` replaced by the threshold:

```sql
SELECT max(cum_kj) AS total_kj, max(p60) FILTER (WHERE cum_kj >= <kJ> AND t_s + 59 <= t_end) AS p1, max(p300) FILTER (WHERE cum_kj >= <kJ> AND t_s + 299 <= t_end) AS p5, max(p1200) FILTER (WHERE cum_kj >= <kJ> AND t_s + 1199 <= t_end) AS p20, max(p60) FILTER (WHERE t_s + 59 <= t_end) AS f1, max(p300) FILTER (WHERE t_s + 299 <= t_end) AS f5, max(p1200) FILTER (WHERE t_s + 1199 <= t_end) AS f20 FROM (SELECT t_s, cum_kj, max(t_s) OVER () AS t_end, avg(power_w) OVER (ORDER BY t_s RANGE BETWEEN CURRENT ROW AND 59 FOLLOWING) AS p60, avg(power_w) OVER (ORDER BY t_s RANGE BETWEEN CURRENT ROW AND 299 FOLLOWING) AS p300, avg(power_w) OVER (ORDER BY t_s RANGE BETWEEN CURRENT ROW AND 1199 FOLLOWING) AS p1200 FROM (SELECT t_s, power_w, sum(power_w * dt) OVER (ORDER BY t_s) / 1000.0 AS cum_kj FROM samples WHERE power_w IS NOT NULL) a) b
```

reduce:

```sql
SELECT 1 AS minutes, CAST(round(max(p1)) AS INTEGER) AS watts, arg_max(date, p1) AS date, CAST(round(max(f1)) AS INTEGER) AS fresh_w, count(p1) AS rides_reached, count(total_kj) AS rides_with_power FROM results UNION ALL SELECT 5, CAST(round(max(p5)) AS INTEGER), arg_max(date, p5), CAST(round(max(f5)) AS INTEGER), count(p5), count(total_kj) FROM results UNION ALL SELECT 20, CAST(round(max(p20)) AS INTEGER), arg_max(date, p20), CAST(round(max(f20)) AS INTEGER), count(p20), count(total_kj) FROM results ORDER BY 1
```

Columns of the saved rows: `minutes, watts, date, fresh_w, rides_reached, rides_with_power`. Draw late
against fresh for each duration. A duration no ride reached has `watts` NULL: it shows `—` with "no ride
had 20 minutes left after 1,000 kJ", never 0. Too few rides (the count says it) is said beside the numbers.

If the answer says `truncated: true`, continue from its `watermark_date` with `date_from` and merge.
