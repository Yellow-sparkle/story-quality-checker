# Changelog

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
