# Changelog

Rule changes from rules 0.5.6 on. Earlier rule versions are not listed here.

## Rules 0.6.2
Deployed to the Forge production environment on 10 Dec 2026 (app version 2.3.0 there) and shared by installation link.
Two false alarms from the 12-story spot-check on 0.6.1 (SQC-121 to SQC-132, 9 Dec) fixed, with Kate's go. Those 12 stories were used to find the fixes, so they are dev data from now on, not an unseen test. The held-out set was not run.
- EDGE-STATE (SQC-123, "activate my gift card", AC: "an option to unactivate the gift card"): "unactivate" and "unactivated" now count as the undo step for activate, activated, reactivate, reactivated and active. The -ed form of an undo step that was listed only in its base form is added too: unsuspended (suspend), unhidden (hide), reinstated (suspend). Listed words only; no "-ed" or "un-" pattern.
- VAGUE-WORD (SQC-125, "a quick delivery option", AC: "When the sender chooses the quick delivery option, Then the parcel comes in 1 day"): a vague word that an AC line uses before "Then" (it names an option or a condition) counts as defined when the "Then" part of that same line has a number and a unit. It then raises no flag in the "I want" clause or in the AC. A vague word inside the "Then" part ("Then pages load fast") still needs a measure in its own clause, as before.
- Not changed: SQC-122 (AC-UNTESTABLE on "handeled properly"); that label is Kate's call.
- Dev 49, guardrail 24 and the 12 spot-check stories, 3 runs each: flags identical to 0.6.1 on all 73 dev and guardrail stories (no catch lost, no new false alarm); on the 12 stories, 2 of 6 clean stories flagged before, 0 of 6 after, 6 of 6 gaps still caught. Flags identical across 3 runs on 85 of 85.

## Rules 0.6.1
EDGE-STATE word list only; rule logic and the other five rules are unchanged. Kate's candidate list of about 150 state words was tested one word at a time on the 73 labeled stories (dev 49 plus the 24 guardrail stories; the held-out set was not run).
- Added, each with its -ed form and its reverse step: reopened, finalize, terminate, reinstate, revoke, unpublish, lock, unlock, enable, disable, unsuspend, ban, unban, unsubscribe, renew, unblock, reschedule, abort, deprecate, refund, void, dispute. None of them appears in the 73 labeled stories, so they add no catches and no false alarms there; they are covered by unit tests on made-up stories instead.
- Rejected because they raised a new false alarm on a labeled story: pause (SQC-63), confirm (SQC-70), list (SQC-04, SQC-27), finished (SQC-58, SQC-61), invite (SQC-07), subscribe (SQC-111), save (SQC-62), delete (SQC-08, SQC-27, SQC-110), modify (SQC-20), import (SQC-18), export (SQC-58).
- Rejected because they mostly describe a thing, not a state someone changes: listed, saved, updated, displayed, received, scheduled, assigned, submitted, accepted, reviewed, stored, merged, imported, exported, paid, unpaid and similar -ed words.
- Rejected because they are already covered or belong to another rule: words already on the list, access words (restricted, accessible, granted: EDGE-ACCESS), and undo steps (restore, resume, reverse), which count as coverage, not triggers.
- Dev 49 plus guardrail 24: EDGE-STATE 13 of 13 caught before and after, 1 wrong flag before and after (SQC-59, known). Flags identical on 73 of 73 stories over 3 runs.

## Rules 0.6.0
EDGE-STATE only; the other five rules are unchanged. Agreed by Kate on 8 Dec after the 0.5.6 guardrail spot-check (EDGE-STATE caught 0 of 4 and raised 2 wrong flags).
- State words are read as word families: activate/activated, deactivate/deactivated, reactivate/reactivated, completed, verify/verified/unverified, each with its reverse step.
- "status" or "state" right after a reading verb ("see the status of my parcel") names a field and is skipped. A change verb ("change the status") still counts.
- A state word inside a condition ("as long as the draw has not been completed", "until", "unless", "if") is a precondition and is skipped. This replaces leaving "completed" off the list (0.4.0). Timing words such as "before" do not skip.
- "existing", "pending", "in progress" and "in flight" in the AC count as covering in-flight records only when the same clause says what happens to them ("existing bookings stay"). A line that only picks a record ("I look at the existing orders and choose one") no longer counts.
- With no acceptance criteria at all, EDGE-STATE stays silent; AC-MISSING already asks for them.
- Guardrail set (24 stories, 3 runs): EDGE-STATE 4 of 4 caught, 0 wrong (was 0 of 4, 2 wrong). Dev set (49): same catches, 1 fewer wrong flag (SQC-40). The 24 guardrail stories were used to find these gaps, so they are dev data from now on.

## Rules 0.5.6
- Parsing fix: the "As a / I want / So that" sentence is now recognised when each clause is on its own line (up to 4 lines). Word lists and rule logic are unchanged.
- Found by the held-out run on rules 0.5.5 (9 of 19 gaps caught, 0 of 8 clean stories flagged). Dev-set scores are identical on 0.5.6.
