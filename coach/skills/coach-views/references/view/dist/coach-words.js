// The rider page's own words that speak to the rider, each as their coach reads it. Made by
// build_rider_view.py from the rider page's scripts; made again whenever they change.
window.COACH_WORDS = [
[
"Under them, the work week by week: the load you did, filled, and the load planned, outlined, with your fitness over the weeks done. Rides count the TSS I keep for them; runs count an estimated TSS (rTSS): the run's hours × (grade-adjusted pace ÷ your Critical Speed on the day)² × 100. A planned run counts its minutes at your usual rTSS an hour, so it reads \"about\". Hover a week for its numbers, sport by sport, and what it is for",
"Under them, the work week by week: the load they did, filled, and the load planned, outlined, with their fitness over the weeks done. Rides count the TSS I keep for them; runs count an estimated TSS (rTSS): the run's hours × (grade-adjusted pace ÷ their Critical Speed on the day)² × 100. A planned run counts its minutes at their usual rTSS an hour, so it reads \"about\". Hover a week for its numbers, sport by sport, and what it is for"
],
[
"They count every ride with power by its TSS and, when you run, every run with grade-adjusted pace by an estimated TSS (rTSS): its hours × (grade-adjusted pace ÷ your Critical Speed on the day)² × 100. Both go into one load, the way a training platform adds them up. A run without pace (a treadmill without a footpod, a run without GPS) carries none",
"They count every ride with power by its TSS and, when they run, every run with grade-adjusted pace by an estimated TSS (rTSS): its hours × (grade-adjusted pace ÷ their Critical Speed on the day)² × 100. Both go into one load, the way a training platform adds them up. A run without pace (a treadmill without a footpod, a run without GPS) carries none"
],
[
"The dots are your bests of the last 90 days at each distance, coloured by how far each sits from the model: above it an effort ran faster than the model says you can, below it one that was not all-out. Short of 2 minutes the model promises too much; past 20 minutes it slowly overshoots, and how far your long bests fall under it is your durability",
"The dots are their bests of the last 90 days at each distance, coloured by how far each sits from the model: above it an effort ran faster than the model says they can, below it one that was not all-out. Short of 2 minutes the model promises too much; past 20 minutes it slowly overshoots, and how far their long bests fall under it is their durability"
],
[
"A fit is good when W′ is known within a tenth of itself, the pair is one I keep (CP 80–500 W, W′ 5–40 kJ) and the 90 days hold 10 rides with power. CP is only as good as the efforts behind it: if your best 3 to 20 minutes are old or weren't all-out, CP drifts up and W′ shrinks. That comes from the efforts, not from your fitness",
"A fit is good when W′ is known within a tenth of itself, the pair is one I keep (CP 80–500 W, W′ 5–40 kJ) and the 90 days hold 10 rides with power. CP is only as good as the efforts behind it: if their best 3 to 20 minutes are old or weren't all-out, CP drifts up and W′ shrinks. That comes from the efforts, not from their fitness"
],
[
"Six domains of power, each from the durations it is made of: Sprint (5, 10, 15 s), Anaerobic (30 s, 1, 2 min), VO2 Max (3, 5, 8 min), Threshold (10, 20, 30 min), Tempo (40, 60 min), Endurance (90 min, 2 h). Each is your best of the last 90 days as a share of your best of 12 months; the dotted outline is the 90 days before",
"Six domains of power, each from the durations it is made of: Sprint (5, 10, 15 s), Anaerobic (30 s, 1, 2 min), VO2 Max (3, 5, 8 min), Threshold (10, 20, 30 min), Tempo (40, 60 min), Endurance (90 min, 2 h). Each is their best of the last 90 days as a share of their best of 12 months; the dotted outline is the 90 days before"
],
[
"Planned time comes from the session's steps, else its name; planned load is the plan's estimate for a ride with power targets, and for a run its minutes at your usual rTSS an hour, so both read \"about\". A run's load is its estimated TSS: its hours × (grade-adjusted pace ÷ your Critical Speed on the day)² × 100",
"Planned time comes from the session's steps, else its name; planned load is the plan's estimate for a ride with power targets, and for a run its minutes at their usual rTSS an hour, so both read \"about\". A run's load is its estimated TSS: its hours × (grade-adjusted pace ÷ their Critical Speed on the day)² × 100"
],
[
"Every channel your device recorded, in a lane each or all in one (Overlay), over time or distance, smoothed or not; and what is worked out of them: W′ or D′ balance, grade, vertical speed, torque, pedal force and aerobic efficiency. Channels picks which show, and remembers your pick for each sport",
"Every channel their device recorded, in a lane each or all in one (Overlay), over time or distance, smoothed or not; and what is worked out of them: W′ or D′ balance, grade, vertical speed, torque, pedal force and aerobic efficiency. Channels picks which show, and remembers their pick for each sport"
],
[
"The model is power = CP + W′ ÷ time. Your best work (power × time) at each duration from 3 to 20 minutes is fitted with a straight line against time: its slope is CP, and where it meets zero time is W′. Fitting power against 1 ÷ time gives the other fit: the closer the two, the firmer the numbers",
"The model is power = CP + W′ ÷ time. Their best work (power × time) at each duration from 3 to 20 minutes is fitted with a straight line against time: its slope is CP, and where it meets zero time is W′. Fitting power against 1 ÷ time gives the other fit: the closer the two, the firmer the numbers"
],
[
"Each night's HRV against what came before it, picked with the tabs: the load of the day before (a ride's TSS, a run's estimated rTSS; days without either are left out), the time you went to bed, or the hours you slept. The dashed line is your usual; Warm nights sat more than one spread under it",
"Each night's HRV against what came before it, picked with the tabs: the load of the day before (a ride's TSS, a run's estimated rTSS; days without either are left out), the time they went to bed, or the hours they slept. The dashed line is their usual; Warm nights sat more than one spread under it"
],
[
"How hard each ride was (IF: normalized power against your FTP) against how much you ate on it per hour. Each dot is a ride with carbs logged, sized by its hours; the hollow marks on the floor are rides with nothing logged. The harder and longer a ride, the more it asks to be fuelled",
"How hard each ride was (IF: normalized power against their FTP) against how much they ate on it per hour. Each dot is a ride with carbs logged, sized by its hours; the hollow marks on the floor are rides with nothing logged. The harder and longer a ride, the more it asks to be fuelled"
],
[
"The same 90-day fit at every month since your first ride with power. The lines join good fits only; a weak month (under 10 rides with power, W′ not pinned, or a pair outside what I keep) is in the tooltip but not on the line, because there CP and W′ can't be told apart",
"The same 90-day fit at every month since their first ride with power. The lines join good fits only; a weak month (under 10 rides with power, W′ not pinned, or a pair outside what I keep) is in the tooltip but not on the line, because there CP and W′ can't be told apart"
],
[
"Each stretch of the ride by how hard you pushed on the pedals (average effective force) against how fast they turned (pedal speed), split at your FTP and 85 rpm: hard and fast, hard and slow, easy and fast, easy and slow. The curve is every pair that makes your FTP",
"Each stretch of the ride by how hard they pushed on the pedals (average effective force) against how fast they turned (pedal speed), split at their FTP and 85 rpm: hard and fast, hard and slow, easy and fast, easy and slow. The curve is every pair that makes their FTP"
],
[
"Each tile is a day: the bar is the hours, in the tone of how hard the day was (easy, moderate, hard), and the word under it is the session your plan with me holds. Pick a day to see its session and its steps, each with its target against your FTP, or what you did",
"Each tile is a day: the bar is the hours, in the tone of how hard the day was (easy, moderate, hard), and the word under it is the session their plan with me holds. Pick a day to see its session and its steps, each with its target against their FTP, or what they did"
],
[
"The model is distance = CS × time + D′: your best efforts from about 2 to 20 minutes, distance against time, sit on a straight line whose slope is your Critical Speed and whose start is D′, the distance you can run above it. As pace, the curve is CS + D′ ÷ time",
"The model is distance = CS × time + D′: their best efforts from about 2 to 20 minutes, distance against time, sit on a straight line whose slope is their Critical Speed and whose start is D′, the distance they can run above it. As pace, the curve is CS + D′ ÷ time"
],
[
"Every run with grade-adjusted pace and heart rate: how many metres each heartbeat carried you, on flat-equivalent pace. The line is the middle of your runs over six weeks. Rising, your engine is growing; a run far under it was hot, tired or hard",
"Every run with grade-adjusted pace and heart rate: how many metres each heartbeat carried them, on flat-equivalent pace. The line is the middle of their runs over six weeks. Rising, their engine is growing; a run far under it was hot, tired or hard"
],
[
"The running twin of critical power: the fastest pace you can hold for a long time, near your one-hour race pace, and D′, the distance you can run above it before it is spent. Fitted from your best efforts; R² says how well they sit on the model",
"The running twin of critical power: the fastest pace they can hold for a long time, near their one-hour race pace, and D′, the distance they can run above it before it is spent. Fitted from their best efforts; R² says how well they sit on the model"
],
[
"Each spoke is one thing the race asks for, as a share of your own best of the last 12 months: fitness, hours a week, your longest ride, and your best 20 minutes, 5 minutes and 15 seconds. The dotted outline is where you stood six weeks before",
"Each spoke is one thing the race asks for, as a share of their own best of the last 12 months: fitness, hours a week, their longest ride, and their best 20 minutes, 5 minutes and 15 seconds. The dotted outline is where they stood six weeks before"
],
[
"Your best times grouped the way a runner trains them: speed (400 and 800 m), the mile, 5 km, 10 km, the half and the marathon. Each is your last 90 days as a share of your best of 12 months; the dotted outline is the 90 days before",
"Their best times grouped the way a runner trains them: speed (400 and 800 m), the mile, 5 km, 10 km, the half and the marathon. Each is their last 90 days as a share of their best of 12 months; the dotted outline is the 90 days before"
],
[
"Your best pace at every distance from 400 m to the marathon, faster up, on a scale of distance that gives the short ones room: the last 90 days filled, your best of 12 months, your best ever dashed, and your last run dotted",
"Their best pace at every distance from 400 m to the marathon, faster up, on a scale of distance that gives the short ones room: the last 90 days filled, their best of 12 months, their best ever dashed, and their last run dotted"
],
[
"Your best average power at every duration from 1 second to 2 hours, on a scale of time that gives the short efforts room: the last 90 days filled, your best of 12 months, your best ever dashed, and your last ride dotted",
"Their best average power at every duration from 1 second to 2 hours, on a scale of time that gives the short efforts room: the last 90 days filled, their best of 12 months, their best ever dashed, and their last ride dotted"
],
[
"Watts per heartbeat along the ride. The heading's figure is how much it fell from the first half to the second: under about 5 % on a steady ride means your aerobic engine held. It needs power and heart rate together",
"Watts per heartbeat along the ride. The heading's figure is how much it fell from the first half to the second: under about 5 % on a steady ride means their aerobic engine held. It needs power and heart rate together"
],
[
"Every ride with power of 30 minutes or more in the last 90 days, on the day it was ridden: the bar is the carbs you logged on it per hour; a small grey mark is a ride with nothing logged. Press one to open the ride",
"Every ride with power of 30 minutes or more in the last 90 days, on the day it was ridden: the bar is the carbs they logged on it per hour; a small grey mark is a ride with nothing logged. Press one to open the ride"
],
[
"Your rides with power of the last six months: across is how hard (IF, NP against FTP), up is watts per beat (NP against average heart rate). Higher for the same IF means more power for each heartbeat",
"Their rides with power of the last six months: across is how hard (IF, NP against FTP), up is watts per beat (NP against average heart rate). Higher for the same IF means more power for each heartbeat"
],
[
"The model holds best inside the shaded window. Under 3 minutes it promises more than anyone can ride; past 20 minutes it slowly overshoots, and how far your hour falls short of it is your durability",
"The model holds best inside the shaded window. Under 3 minutes it promises more than anyone can ride; past 20 minutes it slowly overshoots, and how far their hour falls short of it is their durability"
],
[
"The season on one line of weeks. On top, the phases: the blocks your plan holds, solid, and after them my outline back from the race (base, build, peak, taper), hatched until each block is planned",
"The season on one line of weeks. On top, the phases: the blocks their plan holds, solid, and after them my outline back from the race (base, build, peak, taper), hatched until each block is planned"
],
[
"The session your plan held for this day beside what you did: the time against the time planned, the load against the load planned, and the structure against the one planned where your laps show it",
"The session their plan held for this day beside what they did: the time against the time planned, the load against the load planned, and the structure against the one planned where their laps show it"
],
[
"A square a night, coloured when it sits more than one spread from your own 28-night usual: Warm on the side that counts as worse, Cypress on the better side. It needs 10 nights before it colours",
"A square a night, coloured when it sits more than one spread from their own 28-night usual: Warm on the side that counts as worse, Cypress on the better side. It needs 10 nights before it colours"
],
[
"Every number is yours, month by month: fitness at month end, your best 20 minutes, 5 minutes and 15 seconds, and hours. The month still running shows its best powers only after its 20th day",
"Every number is theirs, month by month: fitness at month end, their best 20 minutes, 5 minutes and 15 seconds, and hours. The month still running shows its best powers only after its 20th day"
],
[
"The picked week on a 24-hour clock, a ring per day from Monday inside to Sunday outside: sleep where it fell, each session from its start. The red hand is now. Times are your local clock",
"The picked week on a 24-hour clock, a ring per day from Monday inside to Sunday outside: sleep where it fell, each session from its start. The red hand is now. Times are their local clock"
],
[
"The spokes of your shape furthest from your own best, a falling one first, each with the kind of work that builds it. What the race itself asks for weighs in my read of where you stand",
"The spokes of their shape furthest from their own best, a falling one first, each with the kind of work that builds it. What the race itself asks for weighs in my read of where they stand"
],
[
"A ride reads in watts against your FTP, with W′ balance from your CP model; a run reads in pace with its grade-adjusted pace dashed, with D′ balance from your Critical Speed on the day",
"A ride reads in watts against their FTP, with W′ balance from their CP model; a run reads in pace with its grade-adjusted pace dashed, with D′ balance from their Critical Speed on the day"
],
[
"Your CP and W′ now with how sure each is, whether the fit is good, how CP compares with the FTP Lucy uses, your best hour against the model, and how old the newest effort in the fit is",
"Their CP and W′ now with how sure each is, whether the fit is good, how CP compares with the FTP Lucy uses, their best hour against the model, and how old the newest effort in the fit is"
],
[
"A dot per stretch, coloured from the start of the ride to its end. When the later dots sit higher for the same power, your heart worked harder as the ride went on: that is drift",
"A dot per stretch, coloured from the start of the ride to its end. When the later dots sit higher for the same power, their heart worked harder as the ride went on: that is drift"
],
[
"Your best average power at each duration: the last 90 days and the day it was set (press the day to open that ride), your last ride with power, your best of 12 months, and ever",
"Their best average power at each duration: the last 90 days and the day it was set (press the day to open that ride), their last ride with power, their best of 12 months, and ever"
],
[
"Every number is read against your own previous 28 nights, never against other people. The usual range is your average ± one spread, and it needs 10 nights before it shows",
"Every number is read against their own previous 28 nights, never against other people. The usual range is their average ± one spread, and it needs 10 nights before it shows"
],
[
"Your newest night: when you went to bed and woke, hours asleep, the time in each stage, HRV, resting heart rate, oxygen and breathing, beside your own 28 nights before it",
"Their newest night: when they went to bed and woke, hours asleep, the time in each stage, HRV, resting heart rate, oxygen and breathing, beside their own 28 nights before it"
],
[
"The plan has no clock time, so I place today's session in your first free stretch that holds it, ending by 21:00, and your usual meals at the time you usually eat them",
"The plan has no clock time, so I place today's session in their first free stretch that holds it, ending by 21:00, and their usual meals at the time they usually eat them"
],
[
"Your fastest time at each distance: the last 90 days with its pace and the day it was set (press it to open the run), your last run, your best of 12 months, and ever",
"Their fastest time at each distance: the last 90 days with its pace and the day it was set (press it to open the run), their last run, their best of 12 months, and ever"
],
[
"Each row is a night from bed to waking, oldest on top; the dashed lines are your average bed and wake times. A night 45 minutes or more short of your usual is Warm",
"Each row is a night from bed to waking, oldest on top; the dashed lines are their average bed and wake times. A night 45 minutes or more short of their usual is Warm"
],
[
"Your newest rides with a recording. Open one for its analysis: what it was for, whether you held up, how the effort was spread, and the ride against your usual",
"Their newest rides with a recording. Open one for its analysis: what it was for, whether they held up, how the effort was spread, and the ride against their usual"
],
[
"Every run of 30 minutes or more in the last 90 days, on its day: the bar is the carbs you logged on it per hour; a small grey mark is a run with nothing logged",
"Every run of 30 minutes or more in the last 90 days, on its day: the bar is the carbs they logged on it per hour; a small grey mark is a run with nothing logged"
],
[
"This run among your runs of the last 6 months: speed across, average heart rate up. Further right at the same height is more running for the same heart",
"This run among their runs of the last 6 months: speed across, average heart rate up. Further right at the same height is more running for the same heart"
],
[
"Your running week by week over 26 weeks: kilometres when your runs carry distance, else hours, with the longest run as a dot. This week is in colour",
"Their running week by week over 26 weeks: kilometres when their runs carry distance, else hours, with the longest run as a dot. This week is in colour"
],
[
"Carbs per kilo of body weight on each complete day, against the work you rode that day (kJ, rides with power). Sky days had carbs logged on the bike",
"Carbs per kilo of body weight on each complete day, against the work they rode that day (kJ, rides with power). Sky days had carbs logged on the bike"
],
[
"HRV and resting heart rate against their usual range (your previous 28 nights, from 10 nights on), hours asleep and oxygen over every night on file",
"HRV and resting heart rate against their usual range (their previous 28 nights, from 10 nights on), hours asleep and oxygen over every night on file"
],
[
"The runner's decoupling: how far each heartbeat carried you in the first half against the second. Under 5 % the heart and the pace stayed together",
"The runner's decoupling: how far each heartbeat carried them in the first half against the second. Under 5 % the heart and the pace stayed together"
],
[
"Fitness (CTL) is your training load averaged over about six weeks, fatigue (ATL) over about one week, and form (TSB) is fitness minus fatigue",
"Fitness (CTL) is their training load averaged over about six weeks, fatigue (ATL) over about one week, and form (TSB) is fitness minus fatigue"
],
[
"Deep, REM and light are your watch's totals for the night, not a timeline. Each row's small number is the average of your last seven nights",
"Deep, REM and light are their watch's totals for the night, not a timeline. Each row's small number is the average of their last seven nights"
],
[
"It shows how they went together on your own nights; it can't say one caused the other. A pattern only counts once it holds over many nights",
"It shows how they went together on their own nights; it can't say one caused the other. A pattern only counts once it holds over many nights"
],
[
"The session your plan with me held for this day, beside what you rode. A ride is judged against what it was for, not against an ideal",
"The session their plan with me held for this day, beside what they rode. A ride is judged against what it was for, not against an ideal"
],
[
"This ride's best average power for each duration from 5 seconds to 2 hours, against your best of the last 90 days and your best ever",
"This ride's best average power for each duration from 5 seconds to 2 hours, against their best of the last 90 days and their best ever"
],
[
"Every number is an estimate from what you logged. A day counts as complete once three meals are logged; faded days are partly logged",
"Every number is an estimate from what they logged. A day counts as complete once three meals are logged; faded days are partly logged"
],
[
"Every colour compares a night with your own previous 28, never with other people. The usual range needs 10 nights before it shows",
"Every colour compares a night with their own previous 28, never with other people. The usual range needs 10 nights before it shows"
],
[
"Time in each pace zone, on grade-adjusted pace (what the pace would be on the flat) against your Critical Speed on the day",
"Time in each pace zone, on grade-adjusted pace (what the pace would be on the flat) against their Critical Speed on the day"
],
[
"What the race itself asks for, its climbs and its length, isn't on file here: ask me where you stand and I weigh it",
"What the race itself asks for, its climbs and its length, isn't on file here: ask me where they stand and I weigh it"
],
[
"Each lap as your device or you marked it, with what the samples say of it. Pick one to select it on the chart above",
"Each lap as their device or they marked it, with what the samples say of it. Pick one to select it on the chart above"
],
[
"The higher the spoke, the closer you are to your best there now. Hover a spoke for the watts of each duration",
"The higher the spoke, the closer they are to their best there now. Hover a spoke for the watts of each duration"
],
[
"The newest day of your training load, with form against 7 days before and fitness against 28 days before",
"The newest day of their training load, with form against 7 days before and fitness against 28 days before"
],
[
"Your usual is the median of your rides with power of the last six months, your best the highest of them",
"Their usual is the median of their rides with power of the last six months, their best the highest of them"
],
[
"How your eating matches your training, on the bike and off it, and my plan for your next long ride",
"How their eating matches their training, on the bike and off it, and my plan for their next long ride"
],
[
"Time in each heart rate zone, as shares of your highest heart rate in the year before the activity",
"Time in each heart rate zone, as shares of their highest heart rate in the year before the activity"
],
[
"How your eating matches your running, on the run and off it, and my plan for your next long run",
"How their eating matches their running, on the run and off it, and my plan for their next long run"
],
[
"What kind of rider you are now, where your power stands, and what your training is building",
"What kind of rider they are now, where their power stands, and what their training is building"
],
[
"What kind of runner you are now, where your speed stands, and what your weeks are building",
"What kind of runner they are now, where their speed stands, and what their weeks are building"
],
[
"Each whole kilometre of the run: its pace, your average heart rate and the climb in it",
"Each whole kilometre of the run: its pace, their average heart rate and the climb in it"
],
[
"Each run with carbs logged on it: how long it was against the carbs you ate per hour",
"Each run with carbs logged on it: how long it was against the carbs they ate per hour"
],
[
"Your day as a calendar: last night, your calendar, what you did and what is planned",
"Their day as a calendar: last night, their calendar, what they did and what is planned"
],
[
"Planned against done, what the week means for your goal, and what I would change",
"Planned against done, what the week means for their goal, and what I would change"
],
[
"Deep, REM and light are your watch's totals for the night, not a timeline",
"Deep, REM and light are their watch's totals for the night, not a timeline"
],
[
"The sessions your plan with Lucy holds for today; with none, the next one",
"The sessions their plan with Lucy holds for today; with none, the next one"
],
[
"How last night and your form fit today, and what I would do with the day",
"How last night and their form fit today, and what I would do with the day"
],
[
"This ride's intensity and watts per beat among your rides of six months",
"This ride's intensity and watts per beat among their rides of six months"
],
[
"Last night against your usual, what moves your HRV, and what to change",
"Last night against their usual, what moves their HRV, and what to change"
],
[
"Your fitness, fatigue and form show once a ride with power arrives",
"Their fitness, fatigue and form show once a ride with power arrives"
],
[
"Tell me in the chat what you ate, or send a photo of the plate",
"Tell me in the chat what they ate, or send a photo of the plate"
],
[
"Your critical speed and D′ at the end of each month, faster up",
"Their critical speed and D′ at the end of each month, faster up"
],
[
"A few more complete days with a ride and your weight on file",
"A few more complete days with a ride and their weight on file"
],
[
"Ridden on its own: read it against your recent rides below",
"Ridden on its own: read it against their recent rides below"
],
[
"Picks your goal and the days to it out of Lucy's check-in",
"Picks their goal and the days to it out of Lucy's check-in"
],
[
"Tell me in the chat what you ate on your longer runs",
"Tell me in the chat what they ate on their longer runs"
],
[
"Your nights over weeks, read against your own usual",
"Their nights over weeks, read against their own usual"
],
[
"Your best times show once runs with distance arrive",
"Their best times show once runs with distance arrive"
],
[
"the distance you can run above it, then it is spent",
"the distance they can run above it, then it is spent"
],
[
"how far each beat carried you, first half to second",
"how far each beat carried them, first half to second"
],
[
"The pace you can hold, and the reserve above it",
"The pace they can hold, and the reserve above it"
],
[
"Tell me in the chat what you are training for",
"Tell me in the chat what they are training for"
],
[
"How your training falls across days and hours",
"How their training falls across days and hours"
],
[
"Against what the race asks, and your own best",
"Against what the race asks, and their own best"
],
[
"The next sessions on your plan, from today on",
"The next sessions on their plan, from today on"
],
[
"Your 40 newest rides that carry recorded data",
"Their 40 newest rides that carry recorded data"
],
[
"Your bests show once rides with power arrive",
"Their bests show once rides with power arrive"
],
[
"Last 90 Days against Your Best of 12 Months",
"Last 90 Days against Their Best of 12 Months"
],
[
"Your plan holds nothing further ahead yet",
"Their plan holds nothing further ahead yet"
],
[
"How your heart and power stayed together",
"How their heart and power stayed together"
],
[
"Your activities here go back ten weeks",
"Their activities here go back ten weeks"
],
[
"Tell me in the chat what you ate on it",
"Tell me in the chat what they ate on it"
],
[
"What kind of runner you are right now",
"What kind of runner they are right now"
],
[
"When your sessions started, ten weeks",
"When their sessions started, ten weeks"
],
[
"Ask me in the chat to plan your week",
"Ask me in the chat to plan their week"
],
[
"What kind of rider you are right now",
"What kind of rider they are right now"
],
[
"how well your bests sit on the model",
"how well their bests sit on the model"
],
[
"the median of your rides with power",
"the median of their rides with power"
],
[
"What you can hold, and for how long",
"What they can hold, and for how long"
],
[
"Your running shows once runs arrive",
"Their running shows once runs arrive"
],
[
"I haven't read where you stand yet",
"I haven't read where they stand yet"
],
[
"What was planned, and what you did",
"What was planned, and what they did"
],
[
"How far each heartbeat carries you",
"How far each heartbeat carries them"
],
[
"Each night against your own usual",
"Each night against their own usual"
],
[
"This one beside your recent rides",
"This one beside their recent rides"
],
[
"This one beside your recent runs",
"This one beside their recent runs"
],
[
"Needs your Critical Speed and D′",
"Needs their Critical Speed and D′"
],
[
"I haven't read your running yet",
"I haven't read their running yet"
],
[
"Your best against the model (W)",
"Their best against the model (W)"
],
[
"I haven't read your nights yet",
"I haven't read their nights yet"
],
[
"I haven't read your eating yet",
"I haven't read their eating yet"
],
[
"Eating for the running you do",
"Eating for the running they do"
],
[
"Against Your Best, 12 Months",
"Against Their Best, 12 Months"
],
[
"I haven't read your form yet",
"I haven't read their form yet"
],
[
"Eating for the work you ride",
"Eating for the work they ride"
],
[
"Carbs and the Work You Rode",
"Carbs and the Work They Rode"
],
[
"What you eat, day after day",
"What they eat, day after day"
],
[
"Within or Above Your Usual",
"Within or Above Their Usual"
],
[
"This is your newest month",
"This is their newest month"
],
[
"This is your newest night",
"This is their newest night"
],
[
"Against Your Recent Rides",
"Against Their Recent Rides"
],
[
"About Your Usual or More",
"About Their Usual or More"
],
[
"This is your newest ride",
"This is their newest ride"
],
[
"This Ride and Your Usual",
"This Ride and Their Usual"
],
[
"Against Your Recent Runs",
"Against Their Recent Runs"
],
[
"Furthest From Your Best",
"Furthest From Their Best"
],
[
"My Read of Your Running",
"My Read of Their Running"
],
[
"Your average logged day",
"Their average logged day"
],
[
"My Read of Your Nights",
"My Read of Their Nights"
],
[
"My Read of Your Eating",
"My Read of Their Eating"
],
[
"Your hour vs the model",
"Their hour vs the model"
],
[
"kJ, your current model",
"kJ, their current model"
],
[
"Lower than Your Usual",
"Lower than Their Usual"
],
[
"Nothing on Your Plan",
"Nothing on Their Plan"
],
[
"Your Running Profile",
"Their Running Profile"
],
[
"Your load, every day",
"Their load, every day"
],
[
"My Read of Your Form",
"My Read of Their Form"
],
[
"Against your highest",
"Against their highest"
],
[
"Your usual rests on",
"Their usual rests on"
],
[
"What Moves Your HRV",
"What Moves Their HRV"
],
[
"Your Runs, 6 Months",
"Their Runs, 6 Months"
],
[
"Your Power Profile",
"Their Power Profile"
],
[
"Your Usual, Dashed",
"Their Usual, Dashed"
],
[
"Today on your plan",
"Today on their plan"
],
[
"Against Your Best",
"Against Their Best"
],
[
"Within Your Usual",
"Within Their Usual"
],
[
"Your Other Rides",
"Their Other Rides"
],
[
"Your Average Day",
"Their Average Day"
],
[
"Your longest run",
"Their longest run"
],
[
"Your Activities",
"Their Activities"
],
[
"Where You Stand",
"Where They Stand"
],
[
"Did You Hold Up",
"Did They Hold Up"
],
[
"your platform's",
"their platform's"
],
[
"When You Train",
"When They Train"
],
[
"When You Eat",
"When They Eat"
],
[
"Your Running",
"Their Running"
],
[
"Your Nights",
"Their Nights"
],
[
"Against You",
"Against Them"
],
[
"Your Usual",
"Their Usual"
],
[
"Your Shape",
"Their Shape"
],
[
"Your Rides",
"Their Rides"
],
[
"Your usual",
"Their usual"
],
[
"your usual",
"their usual"
],
[
"Your Goal",
"Their Goal"
],
[
"Your Hour",
"Their Hour"
],
[
"Your Best",
"Their Best"
],
[
"Your load",
"Their load"
],
[
"Your best",
"Their best"
],
[
"Your Day",
"Their Day"
]
];
