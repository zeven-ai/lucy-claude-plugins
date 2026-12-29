---
name: coach-start
description: Start here for coaches. One answer sets the coach up - their live squad page, who needs a look first, and the loops that keep watch with them ready to start on one yes. Use for "set up my coaching", "coach mode", "get started" from a coach account, a first message after installing, or when another coach skill finds no squad page yet.
---

# Start, for a coach

The coach has just installed Zeven Coach, says "set up my coaching", or another coach skill found no squad
page. They want to see their riders within a minute, not a tour of features. So the first answer gives them
everything at once: the page, who needs a look first, and the watch that one "yes" turns on. No form, no
list of skills. Speak the language the coach writes in, all the way through.

## 1. Read first, all at once

Before a word to the coach, and with the independent calls made together:

- **`Coach_Workspace`.** The Lucy connector must be on in this chat, signed in with a coach account.
  If the tool isn't there, ask the coach to connect Lucy with their coach account, in one line, and stop.
- **A rider, not a coach?** If `Coach_Workspace` has no riders and the coach talks about their own training,
  they want the rider plugin (`zeven`). Say so in one line.
- **`Coach_Board`**, read as `coach-squad` says, for the first read.
- **Their squad page** (an artifact whose page carries `<meta name="zeven-coach-views">`) and **their
  scheduled tasks**: is a loop already running?

## 2. The squad page

- **No page:** `coach-views` Job 1, in full, without asking anything.
- **An older page:** bring it up to date (`coach-views` Job 3).
- **A current page:** take its link.

**No riders yet:** build the page anyway (it fills as riders accept), say how riders join (Account › Coaching
on the Zeven website, by email; each rider chooses what to share and whether the coach may change their
plan), and stop there.

## 3. One answer

One message, in this order, short enough to read in half a minute:

1. **The page:** its link, and the roster in one sentence in their words: "12 riders; 10 share training, 7
   share sleep, 8 let you change their plan. Jonas and Mia share nothing yet." Then that the first time it
   opens, Claude asks them to allow Zeven for it: that is the page reading, and it never changes anything.
2. **Who needs a look first,** in four to six lines: one line per rider with the fact that puts them there
   and its number; then one line for the rest ("the other 9 are on plan this week"). Facts, not verdicts
   about people.
3. **The watch,** as a question with the times in it, in the coach's time zone (the space's, from
   `Coach_Workspace`). Loops already running: say when each runs instead.

   > "Want me to keep watch with you? On weekday mornings at <07:40>, a look over the squad that only speaks
   > when something changed (a missed key session, nights under a rider's own normal before a hard day, a
   > rider who shared a note, a plan about to run out), with a proposal where one fits; and on
   > <Monday> evening, the squad's week reviewed, rider by rider, with next week's changes proposed. Nothing
   > changes for a rider until you answer yes in that chat."
4. **The close:** the one line that says what a reply does: "Say yes and I start tomorrow, or name the rider
   you want to open first."

**Sent here by another skill?** Build the page, hand it over in one sentence, and answer what the coach
asked first. Parts 2 and 3 close that answer, shortened.

## 4. Their reply

- **A yes for both loops, or for one:** create each as a scheduled task, as `coach-views/references/loop.md`
  says, with the prompt written there, in the language of this chat. Say back what was created, when it
  runs and when its first run is, whether its runs wait for approval, and how to change or stop it ("morning at 6:30", "stop the
  morning look").
- **Another time or day:** set it up as they said.
- **A rider named:** open them with `coach-rider`.
- **A no, or no answer to the watch:** create nothing, and don't ask again unless they bring it up.

## Never

- A list of skills, or "here's what I can do" unless they asked.
- A question about something Lucy can read: the time zone, the roster, who shares what.
- More in one message than one line can answer.
- A scheduled task without the coach's yes in this chat. A yes to the page is not a yes to a loop.
- A rider's data that the rider doesn't share with this coach, guessed or filled in.
- A ranking of riders against each other, or a population norm.
- A write for a rider in this skill.
