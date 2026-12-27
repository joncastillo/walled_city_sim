# To do

Agreed ideas that are not built yet.

## Arbitration of conflicting feedback

Added 2026-12-24.

**Problem.** One visitor asks for a chair in front of the TV. An agent builds
it well. Later another visitor reports that the room was better without it.
Without a check, the two requests undo each other.

**What to build.**

1. **Detect the conflict at once.** When a report arrives, compare it with
   earlier reports and changes for the same place and object.
2. **Record it.** Keep a list of conflicting requirements in the database: both
   requests, who made them, the place, the object, a picture of each choice,
   the date and the state (open, voting, decided).
3. **Arbitration page.** Show the two choices side by side. Other visitors vote
   for the better one. A tipping-scale meter leans toward the leading choice.
4. **Decide.** After a set time the winning request is approved and applied.

**Starting points in the code.** Reports are stored and checked by
`report` and `judged` in `tools-project/contribute/api.js`.

**Still to decide.**

- How long a vote stays open.
- Who may vote (signed in only, one vote each, not the two reporters?).
- What happens on a tie or with very few votes (keeping the current scene is
  the simplest default).
- Whether an open conflict holds back further work on that object.
