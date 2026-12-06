import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseDecision, decisionKey, buildDecisionRecord, saveDecision } from '../src/decisions.js';

function fakeStore() {
  const saved = new Map();
  return { saved, async set(key, value) { saved.set(key, value); } };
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

test('The save log line names the issue, rule and flag, never story text', async () => {
  const original = console.log;
  const lines = [];
  console.log = (line) => { lines.push(line); };
  try {
    await saveDecision({ issueKey: 'SQCR-12', rule: 'AC-UNTESTABLE', flag: 2, decision: 'I need input' }, fakeStore());
  } finally { console.log = original; }
  assert.equal(lines.length, 1);
  const event = JSON.parse(lines[0]);
  assert.equal(event.event, 'decision_recorded');
  assert.equal(event.issueKey, 'SQCR-12');
  assert.equal(event.rule, 'AC-UNTESTABLE');
  assert.equal(event.flag, 2);
  assert.equal(event.decision, 'need-input');
  assert.deepEqual(Object.keys(event).sort(), ['decision', 'event', 'flag', 'issueKey', 'rule', 'rulesVersion']);
});
