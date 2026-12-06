import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseDecision, decisionKey, buildDecisionRecord, saveDecision } from '../src/decisions.js';

function fakeStore() {
  const saved = new Map();
  return { saved, async set(key, value) { saved.set(key, value); }, async get(key) { return saved.get(key); } };
}

test('The three answers in the reply map to decision IDs', () => {
  assert.equal(normaliseDecision("I'll fix it"), 'fix');
  assert.equal(normaliseDecision('I’ll fix it.'), 'fix');
  assert.equal(normaliseDecision('I need input'), 'need-input');
  assert.equal(normaliseDecision('Not an issue'), 'not-an-issue');
  assert.equal(normaliseDecision('not-an-issue'), 'not-an-issue');
  assert.equal(normaliseDecision('maybe later'), null);
  assert.equal(normaliseDecision(''), null);
});

test('A decision is saved under the issue and rule, with no story text', async () => {
  const store = fakeStore();
  const out = await saveDecision({ issueKey: 'shop-142', rule: 'vague-word', decision: 'Not an issue' }, store);
  assert.equal(out.saved, true);
  const rec = store.saved.get(decisionKey('SHOP-142', 'VAGUE-WORD'));
  assert.deepEqual(Object.keys(rec).sort(), ['decidedAt', 'decision', 'issueKey', 'rule', 'rulesVersion']);
  assert.equal(rec.decision, 'not-an-issue');
  assert.equal(rec.issueKey, 'SHOP-142');
  assert.match(out.message, /VAGUE-WORD on SHOP-142 marked "Not an issue"/);
});

test('A new answer for the same flag replaces the old one', async () => {
  const store = fakeStore();
  await saveDecision({ issueKey: 'SHOP-142', rule: 'EDGE-STATE', decision: 'I need input' }, store);
  await saveDecision({ issueKey: 'SHOP-142', rule: 'EDGE-STATE', decision: "I'll fix it" }, store);
  assert.equal(store.saved.size, 1);
  assert.equal(store.saved.get(decisionKey('SHOP-142', 'EDGE-STATE')).decision, 'fix');
});

test('Nothing is saved when the issue, rule or answer is not valid', async () => {
  const store = fakeStore();
  assert.equal((await saveDecision({ issueKey: 'nope', rule: 'VAGUE-WORD', decision: 'fix' }, store)).error, 'NO_ISSUE_KEY');
  assert.equal((await saveDecision({ issueKey: 'SHOP-1', rule: 'SCORE', decision: 'fix' }, store)).error, 'UNKNOWN_RULE');
  assert.equal((await saveDecision({ issueKey: 'SHOP-1', rule: 'VAGUE-WORD', decision: 'later' }, store)).error, 'UNKNOWN_DECISION');
  assert.equal(store.saved.size, 0);
});

test('The record carries the time of the decision', () => {
  const { record } = buildDecisionRecord({ issueKey: 'SHOP-1', rule: 'AC-MISSING', decision: 'fix' }, new Date('2026-12-01T09:00:00Z'));
  assert.equal(record.decidedAt, '2026-12-01T09:00:00.000Z');
});

import { normaliseFlag } from '../src/decisions.js';

test('Two flags of the same rule keep their own answers', async () => {
  const store = fakeStore();
  await saveDecision({ issueKey: 'SQCR-12', rule: 'AC-UNTESTABLE', flag: 1, decision: 'fix' }, store);
  await saveDecision({ issueKey: 'SQCR-12', rule: 'AC-UNTESTABLE', flag: '2', decision: 'input' }, store);
  assert.equal(store.saved.size, 2);
  assert.equal(store.saved.get(decisionKey('SQCR-12', 'AC-UNTESTABLE', 1)).decision, 'fix');
  assert.equal(store.saved.get(decisionKey('SQCR-12', 'AC-UNTESTABLE', 2)).decision, 'need-input');
  assert.equal(store.saved.get(decisionKey('SQCR-12', 'AC-UNTESTABLE', 2)).flag, 2);
});

test('A new answer for the same flag number replaces the old one', async () => {
  const store = fakeStore();
  await saveDecision({ issueKey: 'SQCR-12', rule: 'GOAL-MISSING', flag: 3, decision: 'input' }, store);
  await saveDecision({ issueKey: 'SQCR-12', rule: 'GOAL-MISSING', flag: 3, decision: 'not an issue' }, store);
  assert.equal(store.saved.size, 1);
});

test('The flag number is read from "2", 2 and "flag 2"; bad numbers are refused', async () => {
  assert.equal(normaliseFlag(2), 2);
  assert.equal(normaliseFlag('flag 2'), 2);
  assert.equal(normaliseFlag(''), null);
  assert.equal(normaliseFlag(undefined), null);
  assert.equal(normaliseFlag(0), undefined);
  assert.equal(normaliseFlag('11'), undefined);
  const store = fakeStore();
  const out = await saveDecision({ issueKey: 'SQCR-12', rule: 'GOAL-MISSING', flag: 'abc', decision: 'fix' }, store);
  assert.equal(out.error, 'UNKNOWN_FLAG');
  assert.equal(store.saved.size, 0);
});

import { decisionLogFields } from '../src/decisions.js';

test('The log line carries issue key, rule, flag number and answer, and nothing else', async () => {
  const store = fakeStore();
  await saveDecision({ issueKey: 'SQCR-12', rule: 'AC-UNTESTABLE', flag: 2, decision: 'input' }, store);
  const rec = store.saved.get(decisionKey('SQCR-12', 'AC-UNTESTABLE', 2));
  assert.deepEqual(Object.keys(decisionLogFields(rec)).sort(), ['decision', 'flag', 'issueKey', 'rule', 'rulesVersion']);
  assert.equal(decisionLogFields(rec).flag, 2);
  assert.equal(decisionLogFields({ ...rec, flag: undefined }).flag, null);
});

import { getDecisions, readDecisions } from '../src/decisions.js';

test('get-decisions lists the flags saved as "I need input", in flag order, and nothing else', async () => {
  const store = fakeStore();
  await saveDecision({ issueKey: 'SQCR-12', rule: 'GOAL-MISSING', flag: 3, decision: 'input' }, store);
  await saveDecision({ issueKey: 'SQCR-12', rule: 'AC-UNTESTABLE', flag: 2, decision: 'input' }, store);
  await saveDecision({ issueKey: 'SQCR-12', rule: 'AC-UNTESTABLE', flag: 1, decision: 'fix' }, store);
  await saveDecision({ issueKey: 'SQCR-99', rule: 'VAGUE-WORD', flag: 1, decision: 'input' }, store);
  const out = await getDecisions({ issueKey: 'sqcr-12' }, store);
  assert.deepEqual(out.needInput, [{ flag: 2, rule: 'AC-UNTESTABLE' }, { flag: 3, rule: 'GOAL-MISSING' }]);
  assert.match(out.message, /flag 2 \(AC-UNTESTABLE\), flag 3 \(GOAL-MISSING\)/);
  assert.equal((await readDecisions('SQCR-12', store)).length, 3);
});

test('get-decisions with nothing saved says not to draft; it writes nothing', async () => {
  const store = fakeStore();
  const out = await getDecisions({ issueKey: 'SQCR-12' }, store);
  assert.deepEqual(out.needInput, []);
  assert.match(out.message, /Do not draft/);
  assert.equal(store.saved.size, 0);
  assert.equal((await getDecisions({ issueKey: 'nope' }, store)).error, 'NO_ISSUE_KEY');
});

test('An older per-rule entry still counts, with no flag number', async () => {
  const store = fakeStore();
  await saveDecision({ issueKey: 'SQCR-12', rule: 'EDGE-STATE', decision: 'input' }, store);
  const out = await getDecisions({ issueKey: 'SQCR-12' }, store);
  assert.deepEqual(out.needInput, [{ flag: null, rule: 'EDGE-STATE' }]);
});
