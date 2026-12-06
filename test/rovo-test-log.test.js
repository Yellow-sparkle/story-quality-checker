import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rovoTestRecord } from '../src/index.js';

const response = {
  rulesVersion: '0.5.5',
  summaryLine: 'SQCR-9: 1 flag found.',
  flagsShown: [{ position: 1, rule: 'VAGUE-WORD', quote: 'have a flexible pick up time', whyItMatters: 'x' }],
  moreFlagsCount: 0,
};

test('Rovo test log is off unless SQC_TEST_LOG is on', () => {
  assert.equal(rovoTestRecord('SQCR-9', response, {}), null);
});

test('Rovo test log never runs outside the SQC Rovo Test project', () => {
  assert.equal(rovoTestRecord('SHOP-142', response, { SQC_TEST_LOG: 'on' }), null);
  assert.equal(rovoTestRecord('SQCT-9', response, { SQC_TEST_LOG: 'on' }), null);
});

test('Rovo test log records rule, order, quote, summaryLine and moreFlagsCount', () => {
  assert.deepEqual(rovoTestRecord('SQCR-9', response, { SQC_TEST_LOG: 'on' }), {
    event: 'rovo_test_action_output',
    issueKey: 'SQCR-9',
    rulesVersion: '0.5.5',
    summaryLine: 'SQCR-9: 1 flag found.',
    flags: [{ position: 1, rule: 'VAGUE-WORD', quote: 'have a flexible pick up time' }],
    moreFlagsCount: 0,
  });
});

import { buildReplyText, QUESTION_PLACEHOLDER } from '../src/index.js';

test('Reply text for a clean story is the count line and the notices only', () => {
  const text = buildReplyText('No flags were found for SQCR-1.', [], 0, ['This story has no "As a ..., I want ..., so that ..." sentence, so the state and access questions were skipped.']);
  assert.equal(text, 'No flags were found for SQCR-1.\n\nThis story has no "As a ..., I want ..., so that ..." sentence, so the state and access questions were skipped.');
  assert.ok(!text.includes(QUESTION_PLACEHOLDER));
  assert.ok(!text.includes('Your reply'));
  assert.ok(!text.includes('**'));
});

test('Reply text keeps flag order, exact quotes, trigger word and "N more"', () => {
  const shown = [
    { position: 1, ruleName: 'A', source: 'S1', quote: 'q "one"', location: 'AC line 1', triggerWord: 'fast', whyItMatters: 'w1', suggestion: 's1' },
    { position: 2, ruleName: 'B', source: 'S2', quote: 'q2', location: 'I want clause', triggerWord: null, whyItMatters: 'w2', suggestion: 's2' },
  ];
  const text = buildReplyText('SQCR-12: 8 flags found, the top 2 shown.', shown, 6, ['n1']);
  const lines = text.split('\n');
  assert.equal(lines[0], '**SQCR-12: 8 flags found, the top 2 shown.**');
  assert.equal(lines[1], '_Acceptance criteria first (1), then story sentence (2)_');
  assert.ok(text.indexOf('**1. A**') < text.indexOf('**2. B**'));
  assert.ok(!text.includes('S1') && !text.includes('S2'));
  assert.ok(text.includes('**What to add**\n- s1'));
  assert.ok(text.includes('"q "one"" in Acceptance criteria line 1, triggered by "fast"'));
  assert.ok(text.includes('"q2" in I want clause\n'));
  assert.equal(text.split(QUESTION_PLACEHOLDER).length - 1, 2);
  assert.ok(text.includes('6 more, lower priority. Ask to see them.'));
  assert.ok(text.includes('_w1_') && text.includes('_w2_'));
  assert.ok(text.includes('Flags marked "I need input" go into a drafted comment you can edit before posting.\n6 more, lower priority. Ask to see them.'));
  assert.ok(text.includes('**Your reply**\nType one line: the flag number, then your answer.\n`Reply: 1 fix, 2 input`'));
  assert.ok(text.includes("- fix = I'll fix it\n- input = I need input\n- not an issue = Not an issue"));
  assert.ok(text.endsWith('_"Not an issue" answers are counted toward the false-alarm rate._'));
});

test('Reply text does not repeat the quote as the trigger word', () => {
  const shown = [{ position: 1, ruleName: 'No acceptance criteria', source: 'S', quote: 'TBD, to be agreed.', location: 'AC line 1', triggerWord: 'TBD, to be agreed.', whyItMatters: 'w', suggestion: 's' }];
  const text = buildReplyText('X-1: 1 flag found.', shown, 0, []);
  assert.ok(text.includes('"TBD, to be agreed." in Acceptance criteria line 1\n'));
  assert.ok(!text.includes('triggered by'));
});

import { displayLocation } from '../src/index.js';

test('Only the reply spells out "AC line N"; stored flags keep the short form', () => {
  assert.equal(displayLocation('AC line 12'), 'Acceptance criteria line 12');
  assert.equal(displayLocation('"I want" clause'), '"I want" clause');
  assert.equal(displayLocation('Story'), 'Story');
  const flag = { position: 1, ruleName: 'A', quote: 'q', location: 'AC line 3', triggerWord: null, whyItMatters: 'w', suggestion: 's' };
  const text = buildReplyText('X-1: 1 flag found.', [flag], 0, []);
  assert.ok(text.includes('"q" in Acceptance criteria line 3\n'));
  assert.ok(!text.includes('AC line'));
  assert.equal(flag.location, 'AC line 3');
});

import { orderNote, exampleReply } from '../src/index.js';
import { normaliseDecision } from '../src/decisions.js';

test('The order note only describes a clean "acceptance criteria, then story" split', () => {
  const at = (...locs) => locs.map((location) => ({ location }));
  assert.equal(orderNote(at('AC line 1', 'AC line 2', 'Story', '"I want" clause', '"I want" clause')),
    'Acceptance criteria first (1-2), then story sentence (3-5)');
  assert.equal(orderNote(at('AC line 1', 'AC line 2')), null);
  assert.equal(orderNote(at('Story', 'Story')), null);
  assert.equal(orderNote(at('AC line 1', 'Story', 'AC line 3')), null);
  assert.equal(orderNote([]), null);
});

test('The example reply line fits the number of flags shown', () => {
  assert.equal(exampleReply(1), 'Reply: 1 fix');
  assert.equal(exampleReply(5), 'Reply: 1 fix, 2 input, 3 not an issue');
});

test('Every short reply word maps to a saved decision', () => {
  assert.equal(normaliseDecision('fix'), 'fix');
  assert.equal(normaliseDecision('input'), 'need-input');
  assert.equal(normaliseDecision('not an issue'), 'not-an-issue');
});

import { fixedQuestion } from '../src/index.js';

test('Fixed questions exist for the four graded rules and use only the trigger word', () => {
  assert.match(fixedQuestion({ rule: 'GOAL-MISSING' }), /"so that \.\.\."/);
  assert.match(fixedQuestion({ rule: 'AC-MISSING' }), /success case/);
  assert.equal(
    fixedQuestion({ rule: 'AC-UNTESTABLE', triggerWord: 'are handled', quote: 'Cancelled cards are handled properly.' }),
    'What would a tester see or measure to know that "Cancelled cards are handled properly." is met?',
  );
  assert.match(fixedQuestion({ rule: 'VAGUE-WORD', triggerWord: 'flexible' }), /"flexible" mean here, in a way a tester could check/);
});

test('Fixed questions never invent: no trigger word, or an edge-case rule, gives null', () => {
  assert.equal(fixedQuestion({ rule: 'AC-UNTESTABLE' }), null);
  assert.equal(fixedQuestion({ rule: 'AC-UNTESTABLE', triggerWord: 'understands', quote: '  ' }), null);
  assert.equal(fixedQuestion({ rule: 'VAGUE-WORD', triggerWord: ' ' }), null);
  assert.equal(fixedQuestion({ rule: 'EDGE-STATE', triggerWord: 'cancel' }), null);
  assert.equal(fixedQuestion({ rule: 'EDGE-ACCESS', triggerWord: 'delete' }), null);
  assert.equal(fixedQuestion(null), null);
});

test('Reply text uses the fixed question where there is one and the placeholder otherwise', () => {
  const shown = [
    { position: 1, rule: 'AC-UNTESTABLE', ruleName: 'A', quote: 'The courier understands the instructions.', location: 'AC line 4', triggerWord: 'understands', whyItMatters: 'w', suggestion: 's' },
    { position: 2, rule: 'EDGE-STATE', ruleName: 'B', quote: 'cancel an order', location: 'I want clause', triggerWord: 'cancel', whyItMatters: 'w', suggestion: 's' },
  ];
  const text = buildReplyText('X: 2 flags found.', shown, 0, []);
  assert.ok(text.includes('- What would a tester see or measure to know that "The courier understands the instructions." is met?'));
  assert.equal(text.split(QUESTION_PLACEHOLDER).length - 1, 1);
});
