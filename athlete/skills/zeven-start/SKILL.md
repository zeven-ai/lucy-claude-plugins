---
name: zeven-start
description: Start here. One answer sets the rider up - their live Lucy page, where they stand, their goal reviewed or asked, and the day-to-day coaching ready to start on one yes. Use for "set me up", "get started", "start Zeven", a first message after installing, or when another Zeven skill finds no page yet.
---

# Start

The rider has just installed Zeven, says "set me up", or another Zeven skill found no page. They want a
coach, not a tour of features. So the first answer gives them everything at once: their page, where they
stand, their goal, and the coaching that one "yes" turns on. No form, no list of skills. Speak the language
the rider writes in, all the way through.

## 1. Read first, all at once

Before a word to the rider, and with the independent calls made together:

- **`Check_In`.** If the tool isn't there, ask the rider to connect Zeven, in one line, and stop. It gives
  today in their time zone, the goal on file, the last 7 days against their usual week, what is planned
  ahead, the season, and what they have told Lucy.
- **Their page:** as `zeven-views` → "Before anything" finds it: one page per rider.
- **Their scheduled tasks:** is a Lucy loop already running?
- **For the coaching offer,** as `zeven-loops` → "Set them up" says: their usual wake time, their device,
  and where they ride from.

**"What can you do?"** asked on its own: answer from Lucy's `Quick_Tour` in three or four lines in their
words, then offer the set-up in one line. Build nothing before their yes.

## 2. The page

- **No page:** `zeven-views` Job 1, in full, without asking anything. The page has no choices to make.
- **An older page:** bring it up to date (`zeven-views` Job 4).
- **A current page:** take its link.

## 3. One answer

One message, in this order, short enough to read in half a minute:

1. **The page:** its link, what is on it in their terms in one sentence, and that the first time it opens
   Claude asks them to allow Zeven (and the calendar) for it: that is the page reading their data, and it
   never changes anything. That is all about the page here; it shows its own buttons.
2. **Where they stand,** in two or three sentences from the check-in: the last 7 days against their own
   usual week (hours where the check-in gives them, else sessions), form in plain words with a number at
   most once ("the fitness you built in autumn has eased off over four weeks, and you are fresh"), and
   what comes next on the plan (or that nothing is planned ahead). Their numbers, their words. No grade,
   no praise, no population number.
3. **The goal.**
   - **On file and ahead:** name it back with its date and the days to go, as the goal's own details put
     it (an estimated date stays an estimate), and what the season says now (the block, the next
     checkpoint) in half a sentence. Ask "still the one?" only when it looks stale:
     its date has passed, or what they have said since goes against it.
   - **None:** "What are you training for?" An event, a distance, a season, or simply getting fitter.
4. **The coaching:** the offer in `zeven-loops` → "Set them up", with their times, their device and their
   place in it. Loops already running: say when each runs instead, and bring older ones up to date as that
   section says.
5. **The close** is the offer's own last line; nothing follows it. With no goal on file, that line asks for
   it too: "Tell me what you're training for, and say yes if you want me to start tomorrow morning."

Everything the answer asks can be answered in one line ("yes", or "a gran fondo in June, yes").

**Sent here by another skill?** Build the page, hand it over in one sentence, and answer what the rider
asked first. Parts 3 and 4 close that answer, in three lines at most.

## 4. Their reply

- **Yes:** `zeven-loops` creates the loops and says back what runs when. With nothing on the plan from
  today, it goes on to the week from today.
- **A change** ("7:30 is better", "ask me first", "no evenings", "I ride from Trento"): set it up as they
  said.
- **A goal told:** find the rest with them, one question per message, each waiting for its answer, and only
  what they haven't said:
  1. When it is: the date, or the month if the date isn't set.
  2. What would make it a good day: finishing, a time, a place, enjoying it.
  3. How many hours a week they can really give it and which days are tight, when no window is on file.

  For a named event, look up its official page for the date and the course and say where it came from;
  nothing from memory. Say the goal back in one sentence ("a 120 km gran fondo on 14 June, your A race:
  finish strong with the front group, on about 8 hours a week") and ask: "Shall I save this as your goal?"
  Save it with `Set_Goal` only after their yes, and only what they confirmed. Then, with the loops running,
  add the Goal loop, and offer once: "Want a plan to it?" On a yes, `zeven-plan` takes over.
- **They would rather not name a goal:** leave it. The coaching works without one, toward staying fit and
  what they enjoy; one line that they can tell Lucy any time. Never invent a goal, a date or a target.
- **No to the coaching, or no answer to it:** create nothing, and don't offer again unless they bring it
  up. "Keep an eye on me" later is the same offer.

## Close

When the reply is handled, one line on what to say next, picked from what the check-in showed, not a menu:
a ride from today or yesterday → "want a review of <its title>?"; otherwise nothing.

## Never

- A list of skills or slash commands, or "here's what I can do" unless they asked.
- A question about something Lucy can read: their time zone, when they get up, their device, the goal on
  file.
- More in one message than one line can answer.
- A population number, a readiness grade, or praise of the rider in the first read.
- A scheduled task without their yes in this chat. A yes to the page or to a goal is not a yes to the
  loops.
- A write to Lucy without its own yes: the goal is saved only after "save this as your goal?" is answered
  yes, and a weight, an FTP or a CP goes through its own tool after its own yes.
