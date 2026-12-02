/**
 * Forge function behind the "record-decision" Rovo action.
 *
 * Every reply ends with "Please decide for each flag: "I'll fix it", "I need input"
 * or "Not an issue"". This action saves the author's answer for one flag, so the
 * choice is kept and can be counted later (for example, how often a rule is
 * marked "Not an issue", which is a false-alarm signal).
 *
 * What is saved, in Forge storage (KVS), one entry per issue and rule:
 *   issueKey, rule, decision, rulesVersion, decidedAt.
 * No story text, quotes or user IDs are saved. The function never writes to Jira.
 */
import { kvs } from '@forge/kvs';
import { RULES_VERSION } from './checker/wordlists.js';
import { FULL_PRIORITY as PRIORITY } from './checker/index.js';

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

/** The storage key for one flag's decision. One entry per issue and rule; a new answer replaces the old one. */
export function decisionKey(issueKey, rule) {
  return `decision:${issueKey}:${rule}`;
}

/**
 * Check the action inputs and build the record to save.
 * Returns { record } or { error, message }.
 */
export function buildDecisionRecord(payload, now = new Date()) {
  const issueKey = String((payload && payload.issueKey) || '').trim().toUpperCase();
  const rule = String((payload && payload.rule) || '').trim().toUpperCase();
  const decision = normaliseDecision(payload && payload.decision);
  if (!ISSUE_KEY.test(issueKey)) {
    return { error: 'NO_ISSUE_KEY', message: 'Ask the author which Jira story this answer is for, for example SHOP-142.' };
  }
  if (!PRIORITY.includes(rule)) {
    return { error: 'UNKNOWN_RULE', message: `Use the rule ID of the flag the author answered, one of: ${PRIORITY.join(', ')}.` };
  }
  if (!decision) {
    return { error: 'UNKNOWN_DECISION', message: 'Ask the author to pick one: "I\'ll fix it", "I need input" or "Not an issue".' };
  }
  return {
    record: { issueKey, rule, decision, rulesVersion: RULES_VERSION, decidedAt: now.toISOString() },
  };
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
  await store.set(decisionKey(record.issueKey, record.rule), record);
  // Telemetry: rule and decision only, never story text.
  console.log(JSON.stringify({ event: 'decision_recorded', rule: record.rule, decision: record.decision, rulesVersion: record.rulesVersion }));
  return {
    saved: true,
    ...record,
    message: `Saved: ${record.rule} on ${record.issueKey} marked "${DECISIONS[record.decision].label}".`,
  };
}

/**
 * Rovo action handler, referenced in manifest.yml as decisions.recordDecisionAction.
 * Forge passes (payload, context), so the store is fixed here rather than taken as an argument.
 */
export async function recordDecisionAction(payload) {
  return saveDecision(payload, kvs);
}
