# Lucy's base library

23 workouts, the ones the coach's Library opens with on their page. Few on purpose: one session for
each job in a training week. The page and this file are made from one source, so a name here is the name the
coach sees.

Use it when a change needs a new session and the coach named none of their own: take the one whose job fits,
by its name, with its steps as written, and say the name so the coach finds it on their page. The coach's own
workouts, instructions and words come first: a workout they paste, or a way of working in their notebook,
wins over this set. Power is % of the rider's FTP on the day (Coggan's bands, named as the convention they
are); a rider without a current FTP gets the session by feel in its description, and the test first where the
coach agrees. Planned load is each step's hours × its intensity² × 100; a run and a strength session carry
none. A run's steps carry a `zone` (1 to 6) and no watts: written for a rider, each takes that rider's own
pace or heart-rate band beside it where their run threshold is on file. A strength session is written with
its `focus`, its minutes and its exercises one a line in the description: a rider's session takes no
`exercises` field. No name carries a length: Lucy refuses a session name with one.

"When and next" says where a workout usually fits and what follows it. It is a guide, never a rule about weeks: no fixed number of hard
days, days between them, or weekly increase is written here, and none is quoted to a coach. The rider's own
weeks decide.

Each workout: what it is for, its structure, its length and planned load, when it fits and what comes after
it once it goes well. `steps` are in Lucy's own form, ready for `Draft_Workout`; a step shorter than half a
minute is written as `coach-plan` → "A workout from the library" says.

## Endurance

### Recovery Spin

- **For:** Loose legs for the next hard day.
- **Session:** 45 min, about 19 TSS. 45' recovery at 45–55 %.
- **When and next:** Use it the day after a key session or a race, or on a travel day. Nothing to build on: it stays short and easy.
- **Words for the rider:** Really easy, in a light gear. If the legs still feel heavy after 20 minutes, stop there: the session is done.
- **For the coach:** It only works if it stays easy. A rider who can't hold it under 55 % is better served by a day off.
- `steps`: `[{"kind": "recovery", "minutes": 45, "power_pct_low": 45, "power_pct_high": 55, "cadence_rpm": 90}]`

### Endurance Ride

- **For:** The aerobic base, kept easy.
- **Session:** 2:00 h, about 80 TSS. 10' warmup at 50–60 %; 100' steady at 60–70 %; 10' cooldown at 45–55 %.
- **When and next:** Use it for the easy days that carry the week's hours, in any block. Next: lengthen it in small steps before adding intensity.
- **Words for the rider:** Hold the endurance band all the way, climbs included: shift early and stay seated. You can talk in full sentences. Eat from the first hour.
- **For the coach:** Look at the time above 75 % afterwards: most riders overshoot on the climbs. Heart rate climbing in the second hour at the same watts points to the base, the heat or the fuelling.
- `steps`: `[{"kind": "warmup", "minutes": 10, "power_pct_low": 50, "power_pct_high": 60}, {"kind": "steady", "minutes": 100, "power_pct_low": 60, "power_pct_high": 70}, {"kind": "cooldown", "minutes": 10, "power_pct_low": 45, "power_pct_high": 55}]`

### Long Ride

- **For:** Long and steady, fuelled early.
- **Session:** 4:00 h, about 153 TSS. 15' warmup at 50–60 %; 210' steady at 56–70 %; 15' cooldown at 45–55 %.
- **When and next:** Use it on the rider's long day. Next: more time while the last hour still looks like the first; then Long Climb Day.
- **Words for the rider:** Endurance pace all day: the last hour should look like the first. Start eating in the first half hour and keep eating; drink to the weather.
- **For the coach:** Compare power and heart rate in the last hour with the first: a wide gap is the durability to build before a long race.
- `steps`: `[{"kind": "warmup", "minutes": 15, "power_pct_low": 50, "power_pct_high": 60}, {"kind": "steady", "minutes": 210, "power_pct_low": 56, "power_pct_high": 70}, {"kind": "cooldown", "minutes": 15, "power_pct_low": 45, "power_pct_high": 55}]`

### Long Climb Day

- **For:** Long, with a climb at tempo.
- **Session:** 4:30 h, about 196 TSS. 60' steady at 58–66 %; 45' interval at 76–80 %; 120' steady at 62–70 %; 45' cooldown at 54–62 %.
- **When and next:** Use it once Long Ride goes well, for a goal with long climbs. Next: a longer climb, or a second one late in the ride.
- **Words for the rider:** An easy first hour, then one long climb at tempo: steady, seated, breathing deep but in control. Ride on at endurance pace afterwards and keep eating all day.
- **For the coach:** Race-shaped: the tempo comes after an hour of riding, not fresh. Read how the watts held on the climb, and what the two hours after it cost.
- `steps`: `[{"kind": "steady", "minutes": 60, "power_pct_low": 58, "power_pct_high": 66}, {"kind": "interval", "minutes": 45, "power_pct_low": 76, "power_pct_high": 80}, {"kind": "steady", "minutes": 120, "power_pct_low": 62, "power_pct_high": 70}, {"kind": "cooldown", "minutes": 45, "power_pct_low": 54, "power_pct_high": 62}]`

## Tempo and Sweet Spot

### Tempo 3×15'

- **For:** Steady pressure, in long blocks.
- **Session:** 1:30 h, about 70 TSS. 20' warmup at 50–65 %; 3 × (15' at 76–85 %, 5' at 45–55 %); 10' cooldown at 45–55 %.
- **When and next:** Use it in Base and early Build. Next: 3 × 20', then 2 × 30'; after that, the same time at Sweet Spot.
- **Words for the rider:** Comfortably hard: breathing deep, still in control. Hold the same watts from the first minute to the last, and keep the easy minutes easy.
- **For the coach:** Often the first structured work of a season. If the third block needs clearly more heart rate than the first, stay here before moving on.
- `steps`: `[{"kind": "warmup", "minutes": 20, "power_pct_low": 50, "power_pct_high": 65}, {"repeat": 3, "work": {"kind": "interval", "minutes": 15, "power_pct_low": 76, "power_pct_high": 85}, "rest": {"kind": "recovery", "minutes": 5, "power_pct_low": 45, "power_pct_high": 55}}, {"kind": "cooldown", "minutes": 10, "power_pct_low": 45, "power_pct_high": 55}]`

### Sweet Spot 2×20'

- **For:** Big work, just under threshold.
- **Session:** 1:20 h, about 73 TSS. 20' warmup at 52–64 %; 2 × (20' at 88–92 %, 5' at 45–50 %); 10' cooldown at 45–50 %.
- **When and next:** Use it in Build, as a key session. Next: 3 × 20', then 2 × 30'. If 20 minutes is new, start at 3 × 12'.
- **Words for the rider:** Hold 88 to 92 % and never chase the top of the band. Hard enough that you have to concentrate, never so hard that you can't finish the block.
- **For the coach:** A lot of work for what it costs, so it suits a short week. A rider who can't hold the second block has an FTP set too high, or came into the day tired.
- `steps`: `[{"kind": "warmup", "minutes": 20, "power_pct_low": 52, "power_pct_high": 64}, {"repeat": 2, "work": {"kind": "interval", "minutes": 20, "power_pct_low": 88, "power_pct_high": 92}, "rest": {"kind": "recovery", "minutes": 5, "power_pct_low": 45, "power_pct_high": 50}}, {"kind": "cooldown", "minutes": 10, "power_pct_low": 45, "power_pct_high": 50}]`

### Torque 5×5'

- **For:** Force on the pedals, low cadence.
- **Session:** 1:20 h, about 55 TSS. 20' warmup at 50–65 %; 5 × (5' at 80–88 %, 5' at 45–55 %); 10' cooldown at 45–55 %.
- **When and next:** Use it in Base and early Build. Next: 6 × 5', then 5 × 8'; later, the same cadence at Sweet Spot.
- **Words for the rider:** Seated, big gear, 50 to 60 rpm, upper body still. Push through the whole pedal stroke. Spin the easy minutes at 90 rpm or more. Stop at any knee pain.
- **For the coach:** Best on a steady climb or the trainer. Not for a rider with a knee complaint. Watch the cadence in the file, not only the watts: the work is the torque.
- `steps`: `[{"kind": "warmup", "minutes": 20, "power_pct_low": 50, "power_pct_high": 65}, {"repeat": 5, "work": {"kind": "interval", "minutes": 5, "power_pct_low": 80, "power_pct_high": 88, "cadence_rpm": 55}, "rest": {"kind": "recovery", "minutes": 5, "power_pct_low": 45, "power_pct_high": 55, "cadence_rpm": 95}}, {"kind": "cooldown", "minutes": 10, "power_pct_low": 45, "power_pct_high": 55}]`

## Threshold

### Threshold 4×8'

- **For:** Threshold in blocks you can hold.
- **Session:** 1:25 h, about 76 TSS. 25' warmup at 50–70 %; 4 × (8' at 95–100 %, 4' at 45–50 %); 12' cooldown at 45–50 %.
- **When and next:** Use it in Build, as a key session, on fresh legs. Next: 5 × 8', then 3 × 12', then Threshold 2×20'.
- **Words for the rider:** Right at threshold: hard and steady. The last two minutes of each block take focus. Start each block on the target, not above it.
- **For the coach:** The way into threshold work. Even watts across the four blocks matter more than a strong first one.
- `steps`: `[{"kind": "warmup", "minutes": 25, "power_pct_low": 50, "power_pct_high": 70}, {"repeat": 4, "work": {"kind": "interval", "minutes": 8, "power_pct_low": 95, "power_pct_high": 100}, "rest": {"kind": "recovery", "minutes": 4, "power_pct_low": 45, "power_pct_high": 50}}, {"kind": "cooldown", "minutes": 12, "power_pct_low": 45, "power_pct_high": 50}]`

### Threshold 2×20'

- **For:** Two long blocks at threshold.
- **Session:** 1:30 h, about 88 TSS. 25' warmup at 50–70 %; 2 × (20' at 95–100 %, 10' at 45–50 %); 5' cooldown at 45–50 %.
- **When and next:** Use it late in Build and in Peak, as a key session. Next: the same length at the next FTP; or 3 × 15' for more time at threshold.
- **Words for the rider:** Settle in for the first five minutes, then hold. It should feel sustainable, never comfortable. If the second block drops clearly, stop it there.
- **For the coach:** For a rider who already holds 3 × 12' well. The watts held here are a plain check of the FTP on file between tests.
- `steps`: `[{"kind": "warmup", "minutes": 25, "power_pct_low": 50, "power_pct_high": 70}, {"repeat": 2, "work": {"kind": "interval", "minutes": 20, "power_pct_low": 95, "power_pct_high": 100}, "rest": {"kind": "recovery", "minutes": 10, "power_pct_low": 45, "power_pct_high": 50}}, {"kind": "cooldown", "minutes": 5, "power_pct_low": 45, "power_pct_high": 50}]`

### Over-Unders 3×9'

- **For:** Recover while still riding hard.
- **Session:** 1:15 h, about 67 TSS. 25' warmup at 50–70 %; 3 × (2' at 90–95 %, 1' at 105–110 %); 6' recovery at 45–50 %; 3 × (2' at 90–95 %, 1' at 105–110 %); 6' recovery at 45–50 %; 3 × (2' at 90–95 %, 1' at 105–110 %); 11' cooldown at 45–50 %.
- **When and next:** Use it late in Build and in Peak, in place of a steady threshold session. Next: 4 × 9', then 3 × 12' with the same 2 and 1.
- **Words for the rider:** Each block: 2 minutes just under threshold, 1 minute just over, three times with no break. The unders are your recovery: don't drift below them.
- **For the coach:** For racing, where the pace never stays put. A rider who can't come back to the under after the second over is not ready for it: go back to steady threshold.
- `steps`: `[{"kind": "warmup", "minutes": 25, "power_pct_low": 50, "power_pct_high": 70}, {"repeat": 3, "work": {"kind": "interval", "minutes": 2, "power_pct_low": 90, "power_pct_high": 95}, "rest": {"kind": "interval", "minutes": 1, "power_pct_low": 105, "power_pct_high": 110}}, {"kind": "recovery", "minutes": 6, "power_pct_low": 45, "power_pct_high": 50}, {"repeat": 3, "work": {"kind": "interval", "minutes": 2, "power_pct_low": 90, "power_pct_high": 95}, "rest": {"kind": "interval", "minutes": 1, "power_pct_low": 105, "power_pct_high": 110}}, {"kind": "recovery", "minutes": 6, "power_pct_low": 45, "power_pct_high": 50}, {"repeat": 3, "work": {"kind": "interval", "minutes": 2, "power_pct_low": 90, "power_pct_high": 95}, "rest": {"kind": "interval", "minutes": 1, "power_pct_low": 105, "power_pct_high": 110}}, {"kind": "cooldown", "minutes": 11, "power_pct_low": 45, "power_pct_high": 50}]`

## VO2max and Sprint

### VO2max 5×4'

- **For:** Raise the ceiling above threshold.
- **Session:** 1:15 h, about 66 TSS. 25' warmup at 50–70 %; 5 × (4' at 106–115 %, 4' at 40–50 %); 10' cooldown at 45–50 %.
- **When and next:** Use it in Build and Peak, as a key session, on fresh legs. Next: 6 × 4', then 5 × 5'. If this is new, start at 5 × 3'.
- **Words for the rider:** Hard from the start, breathing at the limit by the end of each one. Hold back a little on the first: the fifth should look like it. Easy minutes very easy.
- **For the coach:** Read it by the minutes of hard breathing, not the peak watts: a rider who fades by the third started too hard. On a good Critical Power fit, size the watts from W′ instead of % FTP.
- `steps`: `[{"kind": "warmup", "minutes": 25, "power_pct_low": 50, "power_pct_high": 70}, {"repeat": 5, "work": {"kind": "interval", "minutes": 4, "power_pct_low": 106, "power_pct_high": 115}, "rest": {"kind": "recovery", "minutes": 4, "power_pct_low": 40, "power_pct_high": 50}}, {"kind": "cooldown", "minutes": 10, "power_pct_low": 45, "power_pct_high": 50}]`

### 30/30s 3×8

- **For:** The ceiling, in small bites.
- **Session:** 1:10 h, about 59 TSS. 25' warmup at 50–70 %; 8 × (30" at 120–130 %, 30" at 45–55 %); 5' recovery at 45–50 %; 8 × (30" at 120–130 %, 30" at 45–55 %); 5' recovery at 45–50 %; 8 × (30" at 120–130 %, 30" at 45–55 %); 11' cooldown at 45–50 %.
- **When and next:** Use it early in Build, before the longer VO2max efforts, or for variety later. Next: 3 × 10, then 3 × 12; or 40 seconds on and 20 off.
- **Words for the rider:** 30 seconds hard, 30 seconds easy, eight times; then 5 minutes easy, three sets. The first few feel too easy: the set gets hard on its own.
- **For the coach:** A gentler way into VO2max work, and good on the trainer. By the second set, heart rate should stay high through the easy halves.
- `steps`: `[{"kind": "warmup", "minutes": 25, "power_pct_low": 50, "power_pct_high": 70}, {"repeat": 8, "work": {"kind": "interval", "minutes": 0.5, "power_pct_low": 120, "power_pct_high": 130}, "rest": {"kind": "recovery", "minutes": 0.5, "power_pct_low": 45, "power_pct_high": 55}}, {"kind": "recovery", "minutes": 5, "power_pct_low": 45, "power_pct_high": 50}, {"repeat": 8, "work": {"kind": "interval", "minutes": 0.5, "power_pct_low": 120, "power_pct_high": 130}, "rest": {"kind": "recovery", "minutes": 0.5, "power_pct_low": 45, "power_pct_high": 55}}, {"kind": "recovery", "minutes": 5, "power_pct_low": 45, "power_pct_high": 50}, {"repeat": 8, "work": {"kind": "interval", "minutes": 0.5, "power_pct_low": 120, "power_pct_high": 130}, "rest": {"kind": "recovery", "minutes": 0.5, "power_pct_low": 45, "power_pct_high": 55}}, {"kind": "cooldown", "minutes": 11, "power_pct_low": 45, "power_pct_high": 50}]`

### Anaerobic 6×1'

- **For:** One hard minute, fully rested.
- **Session:** 1:00 h, about 44 TSS. 25' warmup at 50–70 %; 6 × (1' at 125–150 %, 4' at 40–50 %); 5' cooldown at 45–50 %.
- **When and next:** Use it in Peak and before races whose efforts are this short. Next: 8 × 1', then two sets of 5 with a long easy break between.
- **Words for the rider:** Each minute as hard as you can hold for the whole minute, not a sprint that dies. Take all four easy minutes: the quality is in the next effort.
- **For the coach:** For attacks, short climbs and criteriums. Stop the session when the watts fall off clearly: after that it is only fatigue.
- `steps`: `[{"kind": "warmup", "minutes": 25, "power_pct_low": 50, "power_pct_high": 70}, {"repeat": 6, "work": {"kind": "interval", "minutes": 1, "power_pct_low": 125, "power_pct_high": 150}, "rest": {"kind": "recovery", "minutes": 4, "power_pct_low": 40, "power_pct_high": 50}}, {"kind": "cooldown", "minutes": 5, "power_pct_low": 45, "power_pct_high": 50}]`

### Sprints 6×12"

- **For:** Speed without the fatigue.
- **Session:** 1:30 h, about 54 TSS. 20' warmup at 50–65 %; 6 × (12" at 150–200 %, 4'48" at 45–55 %); 30' steady at 60–70 %; 10' cooldown at 45–55 %.
- **When and next:** Use it inside an endurance day, at any time of the season. Next: 8 sprints; or seated starts in a big gear.
- **Words for the rider:** Each sprint from a slow roll, all out for 12 seconds, out of the saddle then seated. Ride easy for 5 minutes and go again only when you feel fresh.
- **For the coach:** It costs little, so it fits almost any week. Look at peak power sprint by sprint: when it drops, the session is over, whatever the count.
- `steps`: `[{"kind": "warmup", "minutes": 20, "power_pct_low": 50, "power_pct_high": 65}, {"repeat": 6, "work": {"kind": "interval", "minutes": 0.2, "power_pct_low": 150, "power_pct_high": 200}, "rest": {"kind": "recovery", "minutes": 4.8, "power_pct_low": 45, "power_pct_high": 55}}, {"kind": "steady", "minutes": 30, "power_pct_low": 60, "power_pct_high": 70}, {"kind": "cooldown", "minutes": 10, "power_pct_low": 45, "power_pct_high": 55}]`

## Race and Tests

### Openers

- **For:** Wake the legs the day before.
- **Session:** 1:00 h, about 34 TSS. 20' warmup at 50–65 %; 3 × (1' at 100–110 %, 3' at 45–55 %); 2 × (12" at 150–200 %, 4'48" at 45–55 %); 18' cooldown at 45–55 %.
- **When and next:** Use it the day before a race or a test. Nothing to build on: it stays short.
- **Words for the rider:** Easy riding with three 1-minute efforts at race pace and two short sprints. You should finish wanting more. If in doubt, do less.
- **For the coach:** A rider who feels flat after a rest day can ride it two days out and keep the day before easy.
- `steps`: `[{"kind": "warmup", "minutes": 20, "power_pct_low": 50, "power_pct_high": 65}, {"repeat": 3, "work": {"kind": "interval", "minutes": 1, "power_pct_low": 100, "power_pct_high": 110}, "rest": {"kind": "recovery", "minutes": 3, "power_pct_low": 45, "power_pct_high": 55}}, {"repeat": 2, "work": {"kind": "interval", "minutes": 0.2, "power_pct_low": 150, "power_pct_high": 200}, "rest": {"kind": "recovery", "minutes": 4.8, "power_pct_low": 45, "power_pct_high": 55}}, {"kind": "cooldown", "minutes": 18, "power_pct_low": 45, "power_pct_high": 55}]`

### FTP Test 20'

- **For:** 20' all-out to set the zones.
- **Session:** 1:20 h, about 74 TSS. 20' warmup at 50–70 %; 3 × (1' at 95–105 %, 1' at 45–55 %); 4' recovery at 45–55 %; 5' interval at 105–115 %; 10' recovery at 45–55 %; 20' interval at 95–105 %; 15' cooldown at 45–55 %.
- **When and next:** Use it when the FTP on file is old, or the sessions say it has moved. Next: Lucy proposes the new FTP with its date and basis; it changes on your yes, and the targets move with it.
- **Words for the rider:** After the warm-up and one hard 5-minute effort, ride 20 minutes as hard as you can hold evenly. Start a touch under what you hope for and lift in the last five.
- **For the coach:** Fresh, on a steady road, a climb or the trainer, the same place each time. 0.95 × the 20-minute average is an estimate of FTP, not a floor. A fading second half means the start was too hard, and the number reads low.
- `steps`: `[{"kind": "warmup", "minutes": 20, "power_pct_low": 50, "power_pct_high": 70}, {"repeat": 3, "work": {"kind": "interval", "minutes": 1, "power_pct_low": 95, "power_pct_high": 105, "cadence_rpm": 100}, "rest": {"kind": "recovery", "minutes": 1, "power_pct_low": 45, "power_pct_high": 55}}, {"kind": "recovery", "minutes": 4, "power_pct_low": 45, "power_pct_high": 55}, {"kind": "interval", "minutes": 5, "power_pct_low": 105, "power_pct_high": 115}, {"kind": "recovery", "minutes": 10, "power_pct_low": 45, "power_pct_high": 55}, {"kind": "interval", "minutes": 20, "power_pct_low": 95, "power_pct_high": 105}, {"kind": "cooldown", "minutes": 15, "power_pct_low": 45, "power_pct_high": 55}]`

### CP Test 3'

- **For:** The short half of a CP test.
- **Session:** 1:00 h, about 40 TSS. 25' warmup at 50–70 %; 3 × (1' at 95–105 %, 2' at 45–55 %); 5' recovery at 45–55 %; 3' interval at 115–130 %; 18' cooldown at 45–55 %.
- **When and next:** Use it when the Critical Power fit is weak, or its newest effort is more than six weeks old. Next: CP Test 12' on another fresh day; then read the fit on the athlete's Form page.
- **Words for the rider:** One effort, 3 minutes, everything you have, paced so the last 30 seconds are the hardest. Nothing else hard today.
- **For the coach:** With CP Test 12' on another fresh day, it gives Lucy a Critical Power and a W′ she can stand on. An effort that wasn't all-out reads CP high and W′ low.
- `steps`: `[{"kind": "warmup", "minutes": 25, "power_pct_low": 50, "power_pct_high": 70}, {"repeat": 3, "work": {"kind": "interval", "minutes": 1, "power_pct_low": 95, "power_pct_high": 105}, "rest": {"kind": "recovery", "minutes": 2, "power_pct_low": 45, "power_pct_high": 55}}, {"kind": "recovery", "minutes": 5, "power_pct_low": 45, "power_pct_high": 55}, {"kind": "interval", "minutes": 3, "power_pct_low": 115, "power_pct_high": 130}, {"kind": "cooldown", "minutes": 18, "power_pct_low": 45, "power_pct_high": 55}]`

### CP Test 12'

- **For:** The long half of a CP test.
- **Session:** 1:00 h, about 49 TSS. 20' warmup at 50–70 %; 3 × (1' at 95–105 %, 2' at 45–55 %); 5' recovery at 45–55 %; 12' interval at 100–110 %; 14' cooldown at 45–55 %.
- **When and next:** Use it when the Critical Power fit is weak, or its newest effort is more than six weeks old. Next: read the fit on the athlete's Form page; CP and W′ are saved only when the fit is good.
- **Words for the rider:** One effort, 12 minutes, as hard as you can hold evenly. Start in control: the right pace feels almost easy for the first three minutes.
- **For the coach:** The pair of CP Test 3', on a separate fresh day, on a steady climb or the trainer. Together they pin down Critical Power and W′.
- `steps`: `[{"kind": "warmup", "minutes": 20, "power_pct_low": 50, "power_pct_high": 70}, {"repeat": 3, "work": {"kind": "interval", "minutes": 1, "power_pct_low": 95, "power_pct_high": 105}, "rest": {"kind": "recovery", "minutes": 2, "power_pct_low": 45, "power_pct_high": 55}}, {"kind": "recovery", "minutes": 5, "power_pct_low": 45, "power_pct_high": 55}, {"kind": "interval", "minutes": 12, "power_pct_low": 100, "power_pct_high": 110}, {"kind": "cooldown", "minutes": 14, "power_pct_low": 45, "power_pct_high": 55}]`

## Running

### Easy Run + Strides

- **For:** Easy running, quick feet.
- **Session:** 45 min. 10' warmup in zone 1; 22' steady in zone 2; 4 × (30" in zone 5, 1'30" in zone 1); 5' cooldown in zone 1.
- **When and next:** Use it for most running days. Next: more easy minutes in small steps; the strides stay at four.
- **Words for the rider:** Easy enough to talk the whole way. The strides are 30 seconds, fast and relaxed, not sprints, with a slow jog between until the breathing is easy again.
- **For the coach:** The everyday run. For a cyclist who adds running, keep it on soft ground and let the legs, not the lungs, set the length.
- `steps`: `[{"kind": "warmup", "minutes": 10, "zone": 1}, {"kind": "steady", "minutes": 22, "zone": 2}, {"repeat": 4, "work": {"kind": "interval", "minutes": 0.5, "zone": 5}, "rest": {"kind": "recovery", "minutes": 1.5, "zone": 1}}, {"kind": "cooldown", "minutes": 5, "zone": 1}]`

### Threshold Run 4×6'

- **For:** Comfortably hard, in four blocks.
- **Session:** 55 min. 15' warmup in zone 2; 4 × (6' in zone 4, 1'30" in zone 1); 10' cooldown in zone 1.
- **When and next:** Use it in Build, as the key run. Next: 5 × 6', then 3 × 10', then 2 × 15'.
- **Words for the rider:** Comfortably hard: you could say a short sentence, not hold a conversation. Same pace in all four. Jog the 90 seconds, don't walk.
- **For the coach:** Read it by pace against heart rate: the fourth block at the first one's pace, without the heart rate running away.
- `steps`: `[{"kind": "warmup", "minutes": 15, "zone": 2}, {"repeat": 4, "work": {"kind": "interval", "minutes": 6, "zone": 4}, "rest": {"kind": "recovery", "minutes": 1.5, "zone": 1}}, {"kind": "cooldown", "minutes": 10, "zone": 1}]`

### Long Run

- **For:** Easy pace, time on the feet.
- **Session:** 1:30 h. 10' warmup in zone 1; 70' steady in zone 2; 10' cooldown in zone 1.
- **When and next:** Use it on the long day. Next: more time in small steps, as long as the last one was easy to absorb.
- **Words for the rider:** Easy from the first step: if you can't talk, slow down. Take a drink, and something to eat past the hour.
- **For the coach:** Length before pace. A long run that ends much slower than it began was too long for now.
- `steps`: `[{"kind": "warmup", "minutes": 10, "zone": 1}, {"kind": "steady", "minutes": 70, "zone": 2}, {"kind": "cooldown", "minutes": 10, "zone": 1}]`

## Strength

### Gym · Legs and Core

- **For:** Leg strength and a steady trunk.
- **Session:** Back squat 3 × 8; Romanian deadlift 3 × 8; Bulgarian split squat 3 × 8; Calf raise 3 × 12; Plank 3 × 45 s; Side plank 3 × 30 s.
- **When and next:** Use it through Base and Build; leave it out in race week. Next: more load once every set is clean with two reps left.
- **Words for the rider:** Warm up with 5 minutes of easy movement and two light sets of squats. Every set ends with two good reps left: clean technique matters more than the load.
- **For the coach:** Loads are the rider's own: none are set here. It is the hardest session to fit beside key rides, so place it where the legs may be tired the next day.
- `focus`: `{"regions": [{"muscle": "quadriceps", "role": "primary"}, {"muscle": "gluteal", "role": "primary"}, {"muscle": "hamstring", "role": "primary"}, {"muscle": "abs", "role": "secondary"}, {"muscle": "calves", "role": "secondary"}]}`
- Exercises, for the description: `[{"name": "Back squat", "sets": 3, "reps": 8, "rest_s": 150, "notes": "Two reps left at the end of each set"}, {"name": "Romanian deadlift", "sets": 3, "reps": 8, "rest_s": 120}, {"name": "Bulgarian split squat", "sets": 3, "reps": 8, "rest_s": 90, "notes": "Each leg"}, {"name": "Calf raise", "sets": 3, "reps": 12, "rest_s": 60}, {"name": "Plank", "sets": 3, "seconds": 45, "rest_s": 45}, {"name": "Side plank", "sets": 3, "seconds": 30, "rest_s": 30, "notes": "Each side"}]`

### Core at Home

- **For:** A still trunk under hard legs.
- **Session:** Dead bug 3 × 10; Glute bridge 3 × 12; Bird dog 3 × 8; Side plank 3 × 30 s; Plank 3 × 45 s.
- **When and next:** Use it all year. Next: longer holds before more sets; then single-leg versions.
- **Words for the rider:** Slow and controlled, on a mat, no equipment. Stop a set when the position goes, not when the count is done.
- **For the coach:** It fits any day, also after a ride. Little and often does more than hard for a month.
- `focus`: `{"regions": [{"muscle": "abs", "role": "primary"}, {"muscle": "obliques", "role": "primary"}, {"muscle": "lower-back", "role": "secondary"}, {"muscle": "gluteal", "role": "secondary"}]}`
- Exercises, for the description: `[{"name": "Dead bug", "sets": 3, "reps": 10, "rest_s": 30, "notes": "Each side, slow"}, {"name": "Glute bridge", "sets": 3, "reps": 12, "rest_s": 30}, {"name": "Bird dog", "sets": 3, "reps": 8, "rest_s": 30, "notes": "Each side"}, {"name": "Side plank", "sets": 3, "seconds": 30, "rest_s": 30, "notes": "Each side"}, {"name": "Plank", "sets": 3, "seconds": 45, "rest_s": 45}]`
