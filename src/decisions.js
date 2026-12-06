/**
 * Forge function behind the "record-decision" Rovo action.
 *
 * Every reply ends with a "Your reply" block: the author types one line such as
 * "1 fix, 2 input, 3 not an issue". This action saves the author's answer for one flag, so the
 * choice is kept and can be counted later (for example, how often a rule is
 * marked "Not an issue", which is a false-alarm signal).
 *
 * What is saved, in Forge storage (KVS), one entry per issue, rule and flag number:
 *   issueKey, rule, flag, decision, rulesVersion, decidedAt.
 * The flag number keeps two flags of the same rule apart: "1 fix, 2 input" on two
 * AC-UNTESTABLE flags saves two answers, not one that overwrites the other.
 * No story text, quotes or user IDs are saved. The function never writes to Jira.
 */
import { kvs } from '@forge/kvs';
import { PRIORITY, RULES_VERSION } from './checker/wordlists.js';

/** Highest flag number a decision can be saved for: the top 5 plus the lower-priority ones. */
export const MAX_FLAG_NUMBER = 10;

const ISSUE_KEY = /^[A-Z][A-Z0-9_]+-\d+$/;

/** The three answers the reply offers, with the words an author may type for each. */
export const DECISIONS = {
  'fix': { label: "I'll fix it", says: ["i'll fix it", 'ill fix it', 'i will fix it', 'fix it', 'fix'] },
  'need-input': { label: 'I need input', says: ['i need input', 'need input', 'input'] },
  'not-an-issue': { label: 'Not an issue', says: ['not an issue', 'not issue', 'no issue'] },
};

/** Map the author's answer ("I'll fix it", "need-input", ...) to a decision ID, or null. */
export function normaliseDecision(value) {
  const text = String(value ?? '').trim().toLowerCase().replace(/[’`]/g, "'").replace(/[."!]+$/g, '').trim();
  if (!text) return null;
  for (const [id, d] of Object.entries(DECISIONS)) {
    if (text === id || d.says.includes(text)) return id;
  }
  return null;
}

/**
 * The storage key for one flag's decision. One entry per issue, rule and flag
 * number; a new answer for the same flag replaces the old one. Without a flag
 * number the key is the older per-rule one, so earlier saved answers still read.
 */
export function decisionKey(issueKey, rule, flag = null) {
  return flag ? `decision:${issueKey}:${rule}:${flag}` : `decision:${issueKey}:${rule}`;
}

/** The flag number from the action input ("2", 2, "flag 2"), a whole number from 1 to MAX_FLAG_NUMBER, or null. */
export function normaliseFlag(value) {
  if (value === undefined || value === null || value === '') return null;
  const m = /^(?:flag\s*)?#?(\d{1,2})$/i.exec(String(value).trim());
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= MAX_FLAG_NUMBER ? n : undefined;
}

/**
 * Check the action inputs and build the record to save.
 * Returns { record } or { error, message }.
 */
export function buildDecisionRecord(payload, now = new Date()) {
  const issueKey = String((payload && payload.issueKey) || '').trim().toUpperCase();
  const rule = String((payload && payload.rule) || '').trim().toUpperCase();
  const decision = normaliseDecision(payload && payload.decision);
  const flag = normaliseFlag(payload && payload.flag);
  if (!ISSUE_KEY.test(issueKey)) {
    return { error: 'NO_ISSUE_KEY', message: 'Ask the author which Jira story this answer is for, for example SHOP-142.' };
  }
  if (!PRIORITY.includes(rule)) {
    return { error: 'UNKNOWN_RULE', message: `Use the rule ID of the flag the author answered, one of: ${PRIORITY.join(', ')}.` };
  }
  if (!decision) {
    return { error: 'UNKNOWN_DECISION', message: 'Ask the author to pick one: "I\'ll fix it", "I need input" or "Not an issue".' };
  }
  if (flag === undefined) {
    return { error: 'UNKNOWN_FLAG', message: `Use the number of the flag the author answered, from 1 to ${MAX_FLAG_NUMBER}.` };
  }
  return {
    record: { issueKey, rule, ...(flag ? { flag } : {}), decision, rulesVersion: RULES_VERSION, decidedAt: now.toISOString() },
  };
}

/** What the saved-answer log line carries: issue key, rule, flag number, answer, rules version. Never story text or user IDs. */
export function decisionLogFields(record) {
  return { issueKey: record.issueKey, rule: record.rule, flag: record.flag || null, decision: record.decision, rulesVersion: record.rulesVersion };
}

/**
 * Save one decision. Takes the store as an argument so tests can pass a fake one.
 * @param {object} payload Action inputs: issueKey, rule, decision.
 * @param {object} store Storage with an async set(key, value).
 */
export async function saveDecision(payload, store) {
  const built = buildDecisionRecord(payload);
  if (built.error) return built;
  const { record } = built;
  await store.set(decisionKey(record.issueKey, record.rule, record.flag), record);
  // Telemetry: issue key, rule, flag number and decision, never story text or user IDs.
  console.log(JSON.stringify({ event: 'decision_recorded', ...decisionLogFields(record) }));
  return {
    saved: true,
    ...record,
    message: `Saved: ${record.rule}${record.flag ? ` (flag ${record.flag})` : ''} on ${record.issueKey} marked "${DECISIONS[record.decision].label}".`,
  };
}

/**
 * Every saved answer on one issue: any flag number of any rule, plus older
 * per-rule entries. Reads storage only. Takes the store so tests can pass a fake.
 */
export async function readDecisions(issueKey, store) {
  const keys = [];
  for (const rule of PRIORITY) {
    keys.push(decisionKey(issueKey, rule));
    for (let flag = 1; flag <= MAX_FLAG_NUMBER; flag += 1) keys.push(decisionKey(issueKey, rule, flag));
  }
  const records = await Promise.all(keys.map((key) => store.get(key)));
  return records.filter(Boolean);
}

/**
 * The flags the author marked "I need input", for the drafting step. Read-only.
 * Returns { issueKey, needInput: [{ flag, rule }] } in flag order. Never story text.
 */
export async function getDecisions(payload, store) {
  const issueKey = String((payload && payload.issueKey) || '').trim().toUpperCase();
  if (!ISSUE_KEY.test(issueKey)) {
    return { error: 'NO_ISSUE_KEY', message: 'Ask the author which Jira story the comment is for, for example SHOP-142.' };
  }
  const records = await readDecisions(issueKey, store);
  const needInput = records
    .filter((r) => r.decision === 'need-input')
    .map((r) => ({ flag: r.flag || null, rule: r.rule }))
    .sort((a, b) => (a.flag || 99) - (b.flag || 99) || PRIORITY.indexOf(a.rule) - PRIORITY.indexOf(b.rule));
  console.log(JSON.stringify({ event: 'decisions_read', issueKey, needInputCount: needInput.length }));
  if (needInput.length === 0) {
    return {
      issueKey,
      needInput,
      message: `No flag on ${issueKey} is saved as "I need input". Ask the author to answer the flags first, for example "2 input". Do not draft a comment.`,
    };
  }
  return {
    issueKey,
    needInput,
    message: `Flags saved as "I need input" on ${issueKey}: ${needInput.map((n) => `${n.flag ? `flag ${n.flag}` : 'a flag'} (${n.rule})`).join(', ')}.`,
  };
}

/** Rovo action handler, referenced in manifest.yml as decisions.getDecisionsAction. */
export async function getDecisionsAction(payload) {
  return getDecisions(payload, kvs);
}

/**
 * Rovo action handler, referenced in manifest.yml as decisions.recordDecisionAction.
 * Forge passes (payload, context), so the store is fixed here rather than taken as an argument.
 */
export async function recordDecisionAction(payload) {
  return saveDecision(payload, kvs);
}
