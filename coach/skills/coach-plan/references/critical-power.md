<!-- Shared with the rider plugin (zeven-plan). In this plugin "the rider's yes" reads "the coach's yes", and every call
     names the rider: kind "athlete" with their id. -->
# Critical Power and W′

CP is the power a rider can hold for a long time without running down. W′ is the work they can do above it
before they have to drop below. Together they say what a rep above CP costs: power = CP + W′ ÷ time.

## Where the numbers come from

- **Lucy has no read for them yet.** Run the rider's own Form-page queries with `Archive` for that rider,
  unchanged, so the coach, the rider and their page say the same numbers: `cp_fit` (now) and `cp_hist` (every
  month), in `cp-queries.md` beside this file, with `kind: "athlete"` and the rider's id. Both answer in about a
  second.
- **When a Lucy read returns CP and W′ itself** (a pair saved with `Set_Critical_Power`, or a field Lucy adds
  later), it comes first: quote it with its provenance and date, and the fit beside it as what the archive
  says today.
- **Saving the fit to Lucy is a write.** For a coach: only for a rider whose `plan_changes` is true, and only
  after the coach's yes to that exact pair in the chat: `Set_Critical_Power` with
  `provenance: "chat_derived"`, `effective_from` the newest effort's date, and a `basis` naming the method and
  the window ("2-parameter fit, work on time, best 3–20 min 10 Sep–11 Oct 2026, CP ± 2.8 W, W′ ± 1.9 kJ").
  A CP or W′ the coach reports for the rider goes in as `coach_reported`. Lucy takes CP from 80 to 500 W
  (`cp_w`) and W′ from 5 to 40 kJ, sent in joules (`w_prime_j`: 19.6 kJ is 19600); a fit outside that is
  graded weak and never saved.

## Reading a fit

`cp_fit` returns one row per duration from 1 minute to 1 hour, and every row carries the fit: `cp`, `wp_kj`,
their standard errors `se_cp_w` and `se_wp_kj`, `fit`, `why`, `fit_n` (rides the bests come from), `nride`
(rides with power in the 90 days), `newest_effort`, `effort_age_d` and `ftp_now` (the FTP Lucy uses).
- **`fit` is `good`:** W′ is known within a tenth of itself, the pair is one Lucy keeps, and the 90 days hold 10
  rides or more with power.
  CP and W′ can anchor watts. Say them with their ± and their basis: "CP 314 W ± 3 and W′ 19.6 kJ ± 1.9, from
  your best 3 to 20 minutes between 10 September and 11 October."
- **`fit` is `weak`:** `why` is `rides` when the 90 days hold too few rides with power, and `wprime` when the
  efforts can't pin W′ down, which is what happens when the short bests weren't all-out: CP then reads high and
  W′ low; `range` when CP or W′ falls outside what Lucy keeps, a sign the efforts behind it were not maximal at
  one end. Don't anchor on it; FTP or feel carry the targets. Two all-out efforts on separate fresh days, one of
  3 to 5 minutes and one of 12 to 20, firm it up: offer them as a test the rider may choose.
- **Age.** A fit describes the rider when its efforts were ridden. When `newest_effort` is more than six weeks
  old, say so, and say what happened since (a break, fitness that fell or rose on `Rider_Calendar`): a fit from before a
  break reads high. A steady effort ridden since, such as a 20-minute test, is a check: the model's power at its
  length against what they held.
- **Against their own past.** `cp_hist` carries CP, W′, their errors and the FTP Lucy used at every month.
  Compare a good fit with the rider's own good fits (a year before, their highest), never with a population
  norm. Read the gap between CP and the FTP Lucy uses against their own usual gap in `cp_hist`: a gap that has
  moved away from it, on a good fit, means the FTP may be stale. Say both with their dates and offer the test
  or the update; `Set_FTP` waits for the yes.
- **The hour.** `res_w` at 3600 s is how far their best hour falls short of the model: a durability signal to
  ask about before a long race, never a verdict on its own.

## Using it in a plan

Only on a good fit. On a weak one, the plan's anchor rules hold: FTP, or feel and an early test.
- **Steady work sits below CP**, where W′ is not being spent: long tempo and threshold work take watts under it.
- **Reps above CP are sized from W′.** A rep at power P for t seconds spends (P − CP) × t of W′; all of W′ in t
  seconds is CP + W′ ÷ t, an all-out rep. Choose the share with the rider and say it in their terms: "4 × 3 min
  at 380 W, each spending about 60 % of your W′" (CP 314 W and W′ 19.6 kJ: 66 W × 180 s is 11.9 kJ). Round watts
  to 5.
- **Recovery between reps** sits well below CP, so W′ refills. The 2-parameter model says nothing about how
  fast. A W′-balance refill formula is a population estimate, not theirs: use it only to compare one session
  shape with another, say that it is one, and make the first session the check (how the last rep felt).
- **A checkpoint can measure it:** the two efforts above, and the measure is a good fit and its CP against
  the last good one.
- Every target keeps its basis line, as the plan's rules say.
