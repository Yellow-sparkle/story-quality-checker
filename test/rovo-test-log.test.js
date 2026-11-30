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
