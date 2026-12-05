# Scheduler design

Hash-It decides when each logged problem comes back, and in what form. It is
built on [FSRS](https://github.com/open-spaced-repetition/ts-fsrs), the
spaced-repetition model Anki offers. FSRS was designed for flashcards, so the app
adapts it to problems that take 20–60 minutes to re-solve.

The scheduling code lives in `lib/scheduler.ts` and `lib/first-intervals.ts`.
The daily queue is built in `lib/dashboard.ts`.

## Ratings

Every attempt is turned into one of the four FSRS grades. The user never picks
the grade. It comes from how the attempt went:

| Outcome                             | Rating |
| ----------------------------------- | ------ |
| Couldn't solve it                   | Again  |
| Solved with a hint or the editorial | Hard   |
| Solved cold (no help)               | Good   |
| Solved cold, fast                   | Easy   |

"Fast" means within 75% of a per-difficulty baseline (20 / 40 / 60 minutes for
Easy / Medium / Hard, adjustable in settings). Easy is withheld in two cases,
and those solves stay Good:

- On the first log, a fast solve shows existing skill, not retention.
- The first success after an Again or Hard must earn its way back first.

A cold solve is never rated below Good, however long it took. Recalling the
approach unaided is the evidence the scheduler cares about.

## FSRS configuration

Each user has a scheduler built from their settings:

- **Target retention** defaults to 0.80. FSRS picks intervals so the user should
  still remember the problem with that probability when it comes due.
- **Short-term steps are off.** FSRS's learning steps are measured in minutes,
  which makes no sense for a 40-minute re-solve. Every interval is at least a day.
- **Maximum interval is 365 days**, down from FSRS's 100-year default, so every
  problem ever logged comes back at least once a year.
- **Minimum interval after Again is 2 days.** This is a floor only. Otherwise a
  lapse follows FSRS.
- If the user has fitted weights, they replace the FSRS defaults.

## First intervals

A newly logged problem has no review history for FSRS to fit, so its first wait
is fixed by outcome:

| Logged as        | First review after |
| ---------------- | ------------------ |
| Solved cold      | 14 days            |
| Used a hint      | 10 days            |
| Saw the solution | 7 days             |
| Flagged          | 4 days             |

- The **flag wins** over the outcome. A flagged cold solve still comes back in 4 days.
- **Speed doesn't shorten the wait.** Good and Easy both get the cold interval.
- These four values are **user settings**. Changing them only affects problems
  logged afterwards.

To hand off cleanly to FSRS, the card's stability is solved back from the
chosen interval. FSRS's forgetting curve is `R = (1 + F·t/S)^D`. Solving for `S`
at the user's target retention gives

```
S = F · t / (R^(1/D) − 1)
```

so FSRS itself would schedule exactly that interval. `F` and `D` come from the
installed `ts-fsrs` package. FSRS still supplies the card's difficulty from the
first rating. From the second review on, FSRS schedules normally.

## The revisit flag

Flagging a problem means "make me re-solve this soon":

- On a new log, the flagged first interval applies.
- Flagging an existing problem **pulls its due date in** to the flagged interval
  when that is sooner. It never pushes a nearer date out.
- The next **cold solve clears** the flag.
- The flag only affects timing and lane. It never lowers the card's stability.

## Review lanes

A due problem comes back in one of two lanes:

- **Recall**: a quick check. Can you state the approach and key idea? It takes
  about a minute.
- **Resolve**: write the solution again from scratch.

The lane isn't stored on the card. It is worked out each time the queue is
built, from the problem's attempt history. The first rule that matches wins:

1. **Flagged** → Resolve.
2. **Never reviewed from the queue** → Recall. The first check is whether the
   idea stuck, whatever the original log said. Logs and imports don't count as
   reviews. Only attempts made from the queue carry a lane.
3. **Never solved cold** (only ever solved with a hint or the solution) → Resolve.
   The recall confirmed the idea. Now it needs one real solve.
4. **Two or more lapses** → Resolve.
5. **A failed recall** that hasn't been followed by a cold solve → Resolve.
6. Otherwise → Recall.

Stability is deliberately not a factor. A young card isn't weak just because
FSRS hasn't seen it much.

## Building the daily queue

The `/today` queue takes every card that is due now and applies per-day limits:

- **Caps.** By default there are at most 2 resolves and 5 recalls per day. Both
  are user settings. Reviews already done today count against the caps, so
  finishing a card doesn't pull in another.
- **Overdue overflow.** When there are more resolves than the cap allows, up to
  three of the oldest are demoted to a recall check and marked to retry as a
  full solve tomorrow. A single overdue resolve keeps its slot.
- **Resolve minimum.** By default the day includes at least one resolve. If
  none are due, the queue promotes a recall card that has a real reason to be
  re-solved: first one that was never solved cold, then one with lapses. It
  never pulls in an arbitrary card.
- **Ordering.** Resolves come first, then recalls. Within each lane, the most
  overdue card comes first, with more lapses breaking ties. Cards are then
  interleaved by pattern family, so no more than two in a row share a family.

A problem with 3 or more lapses is a **leech** and is surfaced in stats.

## Weekly checks and imports

- A missed **weekly recall check** becomes a recall follow-up the next day. It
  never touches the FSRS card, so the weekly review can't distort the schedule.
- **Imported problems** are spread over the next 60 days rather than all landing
  at once. Flagged rows and rows solved with help come first. Each card's
  starting rating comes from the row's status (failed → Again, with help →
  Hard, solved → Good).

## Coming back after a break

The code lives in `lib/comeback.ts` and `app/actions/comeback-actions.ts`.

After **7 or more days** with no activity, if something is due, `/today` replaces
the stats and the queue with a welcome-back prompt. The prompt shows no counts up
front. Activity means a queue review or log, a weekly check, a monthly mock, an
import batch, or a revision session. Imported attempts don't count, because their
dates are historical. The user picks:

- **How to revise**
  - **Guided**: a warm-up solve, then a recall sweep of up to 12 overdue problems.
    The sweep takes the highest predicted recall first, since those are the cards
    a one-minute check can still save.
  - **Stuck problems**: offered from **30 days** away. A warm-up solve, then up to 10
    problems that lapsed, were flagged, or were never solved cold.
  - **Own way**: no session.
- **What to do with the problems that came due**
  - **Spread**: the default. The overdue cards not in the session get new due dates
    from today, over 3–30 days sized to the normal daily caps.
  - **Keep**: due dates stay as they are.

**The warm-up** is one real re-solve, to get the user's hands back on the keyboard
before the recall sweep. It picks a never-lapsed problem that last went well, Easy
first, then highest recall. It comes from problems that aren't overdue where possible.
A guided warm-up only takes an overdue problem when the sweep would still get its full
12 without it. No timer is shown and no minutes are asked for, so a cold solve rates
Good. It is logged like a queue re-solve: FSRS advances the card, and it counts toward
today's re-solves and the cold-solve rate. The user can skip it, which drops it from
the session and leaves the card alone.

Each sweep card shows the title only. The user gives a gut answer, then checks it
against their notes. Answers move the **due date only**, like the weekly check.
Stability and the last-review date stay, so the next real review sees the true gap.

| Answer | Due date |
| --- | --- |
| Got it (and matched the notes) | Half the FSRS interval at current stability, at least 3 days. A later date stays. |
| Fuzzy, or "got it" that didn't match | In 2 days |
| Blank | Tomorrow |

Fuzzy and blank only ever pull a date in.

**Ramp-up.** The day the session starts and the two days after run the daily caps
at 40%, 60% and 80%. Each lane that is normally open keeps at least one slot.
While today's session is unfinished, the queue waits for it.

**Weekly review.** A session started in the Sunday/Monday window stands in for
that week's review. So does the prompt itself.

**Feeling rusty?** `/review/revision` starts the same flow any time, with no break
needed.
