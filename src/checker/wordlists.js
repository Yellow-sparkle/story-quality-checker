/**
 * Word lists and rule catalog for the Story Quality Checker.
 *
 * Everything here is fixed in code on purpose: the same story must always get
 * the same flags (PRD F1.6, "code decides, the LLM only words the questions").
 * The lists are the drafts from the golden-set README (v0.2). Kate still has to
 * confirm the vague-word and state-word lists (PRD "Open decisions for Kate" #1).
 * Change them only through a release, and freeze them before the sealed-set run.
 */

// Version of the rules. Logged with every check so eval runs can be compared.
// FROZEN on 28 Nov 2026 at 0.5.5. No list or rule changes after this date until
// the fresh held-out set (written after the freeze) has been run. Earlier
// versions stay in git history: 0.5.0 = 393263a, then 0.5.1 to 0.5.5 one commit each.
// 0.5.6 (7 Dec) is a parsing fix only, not a rule change: the "As a / I want /
// so that" sentence is now also read when its clauses sit on separate lines
// (src/checker/parse.js). Word lists and rule logic are unchanged from 0.5.5;
// the 49 dev stories give the same flags on both versions.
// 0.6.0 (8 Dec, Kate's go after the 0.5.6 guardrail spot-check): EDGE-STATE only.
// State words are read as word families (deactivate/deactivated, complete/completed,
// verify/verified), "status"/"state" after a reading verb name a field rather than
// a change, a state word inside a condition ("as long as ...") is skipped, the
// in-flight words in the AC count only when the AC say what happens to those
// records, and EDGE-STATE stays silent when there are no AC (AC-MISSING covers it).
// The 24 guardrail stories (SQC-97 to SQC-120) were used to find these gaps, so
// they are dev data from now on; the held-out set stays the unseen test.
// 0.6.1 (8 Dec): more EDGE-STATE state words from Kate's candidate list (word
// families only; rule logic unchanged). See the block after 'unverified' below.
// 0.6.2 (9 Dec, Kate's go after the 12-story check): two false alarms fixed.
// EDGE-STATE: "unactivate"/"unactivated" now count as the undo step for the
// activate family, and the -ed forms unsuspended/unhidden/reinstated are listed
// next to their base forms (SQC-123). VAGUE-WORD: a word the AC use to name an
// option or condition before "Then", with a number and unit after "Then" on the
// same line, is treated as defined (SQC-125). The 12 stories SQC-121 to 132 were
// used to find these, so they are dev data from now on.
export const RULES_VERSION = '0.6.2';

// VAGUE-WORD list (draft, to confirm). Matched as whole words / phrases.
// Scope (decided 25 Nov, calls 1A and 2A): words in the "so that" clause are not
// checked, because that clause states the benefit, which is not built or tested.
// A vague word stays silent only when its own clause has a number and a unit;
// numbers elsewhere in the acceptance criteria do not cancel it.
export const VAGUE_WORDS = [
  'fast', 'faster', 'quick', 'quickly', 'easy', 'easily', 'simple',
  'user-friendly', 'intuitive', 'flexible', 'great', 'nice', 'smooth',
  'seamless', 'sensible', 'efficient', 'efficiently', 'appropriate',
  'appropriately', 'robust', 'modern', 'as needed',
  // Added 26 Nov (Kate's decision, rules 0.4.0). 'appropriately' was already listed.
  'properly', 'correctly',
  // 0.5.1 (28 Nov, file 14 "one label per phrase"): on an AC line that already
  // raises AC-UNTESTABLE, 'properly', 'correctly' and 'appropriately' are left to
  // AC-UNTESTABLE. They still raise VAGUE-WORD in the "I want" clause.
];

// EDGE-STATE trigger words (draft, to confirm). Read in the "I want" clause only.
export const STATE_WORDS = [
  'status', 'state', 'pending', 'active', 'inactive', 'suspend', 'suspended',
  'cancel', 'cancelled', 'canceled', 'archive', 'archived',
  'admitted', 'approve', 'reject', 'rejected', 'publish',
  'published', 'public', 'hidden', 'hide', 'complete', 'expire',
  'expired', 'reopen', 'draft',
  // Removed 26 Nov (Kate's decision, rules 0.4.0): 'enrolled' ("enrolled campers",
  // SQC-20) names a group; 'enrol'/'enroll' (SQC-23) and 'completed' ("as long as
  // the draw has not been completed", SQC-24) are not state changes the story makes.
  // Added 28 Nov (rules 0.5.2, Kate chose to tune for quality): 'freeze' and
  // 'frozen'. SQC-68 ("freeze one of my savings pots") was missed.
  'freeze', 'frozen',
  // Added 8 Dec (rules 0.6.0, guardrail misses SQC-107, 108, 119). Word families,
  // so a state is matched whatever form the story uses. 'completed' is back: the
  // SQC-24 case ("as long as the draw has not been completed") is now handled by
  // the condition skip in rules.js, not by leaving the word out.
  'activate', 'activated', 'deactivate', 'deactivated', 'reactivate', 'reactivated',
  'completed', 'verify', 'verified', 'unverified',
  // Added 8 Dec (rules 0.6.1, Kate's candidate list tested on the 73 labeled dev and
  // guardrail stories). Only verbs that name a state somebody changes, each with its
  // -ed form. Left out on purpose: words that also describe a thing ('listed', 'saved',
  // 'updated', 'displayed', 'received', 'scheduled', 'assigned', 'submitted', ...) and
  // action verbs that raised new false alarms on labeled stories ('pause', 'confirm',
  // 'list', 'finished', 'invite', 'subscribe', 'save', 'delete', 'modify', 'import',
  // 'export'). See CHANGELOG.md for the full list.
  'reopened', 'finalize', 'finalized', 'terminate', 'terminated',
  'reinstate', 'reinstated', 'revoke', 'revoked', 'unpublish', 'unpublished',
  'lock', 'locked', 'unlock', 'unlocked', 'enable', 'enabled', 'disable', 'disabled',
  'unsuspend', 'unsuspended', 'ban', 'banned', 'unban', 'unbanned',
  'unsubscribe', 'unsubscribed', 'renew', 'renewed',
  'unblock', 'unblocked', 'reschedule', 'rescheduled', 'abort', 'aborted',
  'deprecate', 'deprecated', 'refund', 'refunded', 'void', 'voided',
  'dispute', 'disputed',
];

// "status" and "state" name a field. After a reading verb ("see the status of my
// parcel", "check the state of my order") the story reads the field and changes
// nothing, so these two words are skipped there (rules 0.6.0, SQC-101). A specific
// state ("see deactivated clients") is still read: which records count as
// deactivated, and what happens when one changes, is the question.
export const STATE_FIELD_WORDS = ['status', 'state'];
export const READING_VERB_BEFORE = /\b(?:see|view|check|track|know|show|display|read|find|look\s+(?:at|up))\s+(?:[\w'\u2019-]+\s+){0,3}$/i;

// A state word inside a condition ("as long as the draw has not been completed",
// "until the order is approved") is a precondition, not a change the story makes
// (Kate, 26 Nov, SQC-24). Rules 0.6.0 skip it there instead of dropping the word.
// Timing words ("before they are made public") are not on this list: there the
// story still leads to the state change (SQC-25, labeled EDGE-STATE).
export const CONDITION_BEFORE = /\b(?:as\s+long\s+as|until|unless|provided\s+that|if)\b[^,;]*$/i;

// EDGE-ACCESS trigger words (decided 22 Nov). Whole words, "I want" clause only.
// Bare "can" is excluded because "so that I can" is in about half of all stories.
export const ACCESS_WORDS = [
  'only', 'admin', 'approve', 'edit', 'delete', 'view', 'access', 'cannot',
  "can't", 'permission', 'restricted',
];

/**
 * EDGE-STATE coverage check. The rule asks its question only when the
 * acceptance criteria mention neither the reverse step nor records already in
 * flight. Both checks are plain word matches, so they are deterministic.
 */

// Words in the AC that name the undo step: covered, whatever the state.
export const STATE_COVERAGE_GENERIC = [
  'undo', 'revert', 'reverse', 'reversed',
  // 'pending', 'in progress', 'in-flight', 'in flight' and 'existing' moved to
  // IN_FLIGHT_WORDS in rules 0.6.0: on their own they also match records that are
  // only being picked ("When I look at the existing orders, I choose one", SQC-105).
  // 'already' moved to ALREADY_IN_FLIGHT in rules 0.5.3 (28 Nov): on its own it
  // also matches past events ("emails I already received", SQC-71), which say
  // nothing about records caught in the state change.
];

// Words that name records already in flight. They count as coverage only when
// the same AC clause says what happens to those records: the word is followed,
// within a few words, by an outcome verb ("existing bookings stay", "pending
// transfers are still sent", "orders in progress cannot be cancelled"). Rules 0.6.0.
export const IN_FLIGHT_WORDS = ['pending', 'in progress', 'in-flight', 'in flight', 'existing'];
export const IN_FLIGHT_OUTCOME_AFTER = /^(?:\s+[\w'\u2019-]+){0,4}?\s+(?:is|are|was|were|stay|stays|remain|remains|keep|keeps|kept|will|won['\u2019]t|cannot|can['\u2019]t|can|must|should|get|gets|become|becomes|move|moves|go|goes|continue|continues|still|be)\b/i;

// "already" counts as in-flight coverage only when it describes the state of a
// record: "already marked done", "already has an estimate", "already in progress",
// "already booked". Rules 0.5.3.
export const ALREADY_IN_FLIGHT = /(?<![\w-])already\s+(?:is|are|was|were|has|have|had|been|being|in|on|at|marked|booked|reserved|scheduled|placed|pending|processing|dispatched|shipped|paid|charged|started|running|waiting|queued|submitted|approved|due)(?![\w-])/i;

// Reverse steps per state word. If the AC name the reverse step, it is covered.
// A word never covers itself: "Cancelled cards are handled properly" does not
// answer "can a cancellation be undone?".
export const STATE_REVERSE_WORDS = {
  approve: ['reject', 'rejected', 'rejecting', 'decline', 'declined', 'revoke', 'revoked', 'withdraw', 'withdrawn'],
  reject: ['approve', 'approved', 'resubmit', 'resubmitted', 'appeal'],
  rejected: ['approve', 'approved', 'resubmit', 'resubmitted', 'appeal'],
  cancel: ['reactivate', 'reactivated', 'reinstate', 'reinstated', 'restore', 'restored'],
  cancelled: ['reactivate', 'reactivated', 'reinstate', 'reinstated', 'restore', 'restored'],
  canceled: ['reactivate', 'reactivated', 'reinstate', 'reinstated', 'restore', 'restored'],
  suspend: ['reactivate', 'reactivated', 'resume', 'resumed', 'unsuspend', 'unsuspended', 'reinstate', 'reinstated'],
  suspended: ['reactivate', 'reactivated', 'resume', 'resumed', 'unsuspend', 'unsuspended', 'reinstate', 'reinstated'],
  archive: ['restore', 'restored', 'unarchive', 'unarchived'],
  archived: ['restore', 'restored', 'unarchive', 'unarchived'],
  admitted: ['withdraw', 'withdrawn', 'cancel', 'cancelled', 'canceled', 'refuse', 'refused'],
  publish: ['unpublish', 'unpublished', 'hide', 'hidden', 'withdraw', 'withdrawn'],
  published: ['unpublish', 'unpublished', 'hide', 'hidden', 'withdraw', 'withdrawn'],
  public: ['private', 'unpublish', 'unpublished', 'hide', 'hidden'],
  hide: ['unhide', 'unhidden', 'show', 'restore', 'restored'],
  hidden: ['unhide', 'unhidden', 'show', 'restore', 'restored'],
  complete: ['reopen', 'reopened', 'incomplete'],
  expire: ['renew', 'renewed', 'extend', 'extended', 'reactivate'],
  expired: ['renew', 'renewed', 'extend', 'extended', 'reactivate'],
  reopen: ['close', 'closed'],
  draft: ['discard', 'discarded', 'submit', 'submitted'],
  active: ['deactivate', 'deactivated', 'unactivate', 'unactivated', 'inactive'],
  inactive: ['activate', 'activated', 'reactivate', 'reactivated'],
  freeze: ['unfreeze', 'unfrozen', 'unlock', 'unlocked', 'thaw'],
  frozen: ['unfreeze', 'unfrozen', 'unlock', 'unlocked', 'thaw'],
  // Rules 0.6.0 word families.
  // Rules 0.6.2: the un- form of the undo step is listed too (SQC-123, "unactivate").
  activate: ['deactivate', 'deactivated', 'unactivate', 'unactivated', 'suspend', 'suspended'],
  activated: ['deactivate', 'deactivated', 'unactivate', 'unactivated', 'suspend', 'suspended'],
  deactivate: ['activate', 'activated', 'reactivate', 'reactivated'],
  deactivated: ['activate', 'activated', 'reactivate', 'reactivated'],
  reactivate: ['deactivate', 'deactivated', 'unactivate', 'unactivated', 'suspend', 'suspended'],
  reactivated: ['deactivate', 'deactivated', 'unactivate', 'unactivated', 'suspend', 'suspended'],
  completed: ['reopen', 'reopened', 'incomplete'],
  verify: ['unverified', 'unverify', 'revoke', 'revoked'],
  verified: ['unverified', 'unverify', 'revoke', 'revoked'],
  unverified: ['verify', 'verified'],
  // Rules 0.6.1. Each word is covered by its undo step; a word never covers itself.
  reopened: ['close', 'closed'],
  finalize: ['reopen', 'reopened', 'unfinalize', 'amend', 'amended'],
  finalized: ['reopen', 'reopened', 'unfinalize', 'amend', 'amended'],
  terminate: ['reinstate', 'reinstated', 'reactivate', 'reactivated', 'restore', 'restored'],
  terminated: ['reinstate', 'reinstated', 'reactivate', 'reactivated', 'restore', 'restored'],
  reinstate: ['terminate', 'terminated', 'cancel', 'cancelled', 'suspend', 'suspended'],
  reinstated: ['terminate', 'terminated', 'cancel', 'cancelled', 'suspend', 'suspended'],
  revoke: ['reinstate', 'reinstated', 'grant', 'granted', 'restore', 'restored'],
  revoked: ['reinstate', 'reinstated', 'grant', 'granted', 'restore', 'restored'],
  unpublish: ['publish', 'published', 'republish', 'republished'],
  unpublished: ['publish', 'published', 'republish', 'republished'],
  lock: ['unlock', 'unlocked'],
  locked: ['unlock', 'unlocked'],
  unlock: ['lock', 'locked', 'relock'],
  unlocked: ['lock', 'locked', 'relock'],
  enable: ['disable', 'disabled'],
  enabled: ['disable', 'disabled'],
  disable: ['enable', 'enabled', 're-enable', 're-enabled', 'reenable'],
  disabled: ['enable', 'enabled', 're-enable', 're-enabled', 'reenable'],
  unsuspend: ['suspend', 'suspended'],
  unsuspended: ['suspend', 'suspended'],
  ban: ['unban', 'unbanned', 'lift', 'lifted', 'appeal'],
  banned: ['unban', 'unbanned', 'lift', 'lifted', 'appeal'],
  unban: ['ban', 'banned'],
  unbanned: ['ban', 'banned'],
  unsubscribe: ['resubscribe', 'resubscribed', 'subscribe', 'subscribed'],
  unsubscribed: ['resubscribe', 'resubscribed', 'subscribe', 'subscribed'],
  renew: ['cancel', 'cancelled', 'canceled', 'lapse', 'lapsed', 'expire', 'expired'],
  renewed: ['cancel', 'cancelled', 'canceled', 'lapse', 'lapsed', 'expire', 'expired'],
  unblock: ['block', 'blocked'],
  unblocked: ['block', 'blocked'],
  reschedule: ['cancel', 'cancelled', 'canceled', 'original', 'revert'],
  rescheduled: ['cancel', 'cancelled', 'canceled', 'original', 'revert'],
  abort: ['resume', 'resumed', 'restart', 'restarted', 'retry', 'retried'],
  aborted: ['resume', 'resumed', 'restart', 'restarted', 'retry', 'retried'],
  deprecate: ['restore', 'restored', 'undeprecate', 'reinstate', 'reinstated'],
  deprecated: ['restore', 'restored', 'undeprecate', 'reinstate', 'reinstated'],
  refund: ['dispute', 'disputed', 'chargeback', 'recover', 'recovered'],
  refunded: ['dispute', 'disputed', 'chargeback', 'recover', 'recovered'],
  void: ['reinstate', 'reinstated', 'reissue', 'reissued', 'restore', 'restored'],
  voided: ['reinstate', 'reinstated', 'reissue', 'reissued', 'restore', 'restored'],
  dispute: ['resolve', 'resolved', 'withdraw', 'withdrawn'],
  disputed: ['resolve', 'resolved', 'withdraw', 'withdrawn'],
  // status, state and pending rely on the generic list only.
};

/**
 * AC-UNTESTABLE phrases. The PRD wants an LLM to judge testability with a
 * code-enforced quote check (PRD F1.5). That choice is still open (open
 * decision #5: Rovo reasoning or a Forge LLM call). Until it is made, v1 uses
 * this fixed phrase list so the result is deterministic. Each match is an AC
 * line with no observable outcome.
 */
export const UNTESTABLE_PHRASES = [
  'works as expected', 'work as expected', 'as expected', 'as intended',
  'handled properly', 'handled correctly', 'handled appropriately',
  'behaves correctly', 'behave correctly', 'behaves as expected',
  'works correctly', 'work correctly', 'works properly', 'work properly',
  'works fine', 'works well', 'without any issues', 'without issues',
  'without problems', 'is handled', 'are handled', 'properly', 'correctly',
  // Added 25 Nov (call 4A).
  // "etc." added after checking it raises no flag on any of the 28 dev stories.
  'looks good', 'look good', 'etc.', 'etc',
  // Added 28 Nov (rules 0.5.5), from the SQC-58 and SQC-62 misses, written as
  // families rather than the exact story wording:
  // - a look judgement with no stated check ("the route should look right")
  'look right', 'looks right', 'look correct', 'looks correct', 'look fine',
  'looks fine', 'look ok', 'looks ok', 'look okay', 'looks okay', 'look nice',
  'looks nice', 'look great', 'looks great',
  // - a state of mind of a person, which no tester can observe
  //   ("The courier understands the instructions")
  'understands', 'understood', 'makes sense', 'make sense', 'is clear to',
  'are clear to', 'is satisfied', 'are satisfied', 'is happy', 'are happy',
];

// Fixed priority order for ranking (draft, decided 22 Nov; review after the dev run).
export const PRIORITY = [
  'AC-MISSING',
  'AC-UNTESTABLE',
  'GOAL-MISSING',
  'EDGE-ACCESS',
  'EDGE-STATE',
  'VAGUE-WORD',
];

// Maximum number of flags shown. The rest fold under "N more, lower priority".
export const MAX_FLAGS_SHOWN = 5;

/**
 * Rule catalog: plain-language name and the published source behind each rule.
 * QUS = Quality User Story framework, Lucassen, Dalpiaz, van der Werf and
 * Brinkkemper (2016), "Improving agile requirements: the Quality User Story
 * framework and tool", Requirements Engineering 21(3).
 */
export const RULES = {
  'AC-MISSING': {
    name: 'No acceptance criteria',
    source: 'INVEST "Testable" (Wake, 2003)',
    why: 'Without acceptance criteria, dev and QA have nothing to test against, so "done" is decided by whoever reads the story last.',
    suggestion: 'Add acceptance criteria that describe what the user sees or what the system does, including at least one error or edge case. If they live in an attachment or another field, say where.',
  },
  'AC-UNTESTABLE': {
    name: 'Acceptance criterion has no observable outcome',
    source: 'INVEST "Testable" (Wake, 2003)',
    why: 'A tester cannot tell when this line passes or fails, so dev and QA may read it differently.',
    suggestion: 'Replace this line with the result someone can see or measure: the message shown, the value saved, the state the record ends in.',
  },
  'GOAL-MISSING': {
    name: 'No goal ("so that ...")',
    source: 'QUS "well-formed" (Lucassen et al., 2016); Connextra template',
    why: 'Without the reason, the team cannot judge trade-offs or spot a simpler way to reach the same goal.',
    suggestion: 'Add a "so that ..." clause that says why the user needs this.',
  },
  'EDGE-ACCESS': {
    name: 'Who cannot do this is not stated',
    source: 'Own rule (Story Quality Checker), not part of QUS',
    why: 'The story limits or grants an action, but the acceptance criteria do not say who is not allowed. Permission gaps tend to surface after release.',
    suggestion: 'Add an acceptance criterion for a user who is not allowed to do this, and what they see instead.',
  },
  'EDGE-STATE': {
    name: 'Reverse step or in-flight records not covered',
    source: 'Own rule (Story Quality Checker), not part of QUS',
    why: 'The story changes a state, but the acceptance criteria do not say how to undo it or what happens to records already in progress.',
    suggestion: 'Decide whether the change can be reversed, and what happens to items that are already pending when it happens.',
  },
  'VAGUE-WORD': {
    name: 'Vague word without a measure',
    source: 'QUS "unambiguous" (Lucassen et al., 2016)',
    why: 'Words like this mean different things to different readers, and there is no number and unit to test against.',
    suggestion: 'Replace the word with a measurable target (a number and a unit). If your acceptance criteria already define it, confirm that and dismiss this flag, or move the measure up into the story.',
  },
};
