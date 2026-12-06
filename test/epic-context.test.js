/**
 * The parent epic is context only: the reply prints one line naming it, and the
 * flags never change. Made-up Brindlecove Market issues only.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parentEpicFromIssue, epicLine, buildReplyText } from '../src/index.js';

const epicParent = { key: 'SHOP-10', fields: { summary: 'Checkout redesign', issuetype: { name: 'Epic', hierarchyLevel: 1 } } };

test('A parent epic gives the context line', () => {
  const epic = parentEpicFromIssue({ fields: { parent: epicParent } });
  assert.deepEqual(epic, { key: 'SHOP-10', summary: 'Checkout redesign' });
  assert.equal(epicLine(epic), 'Checked in the context of epic SHOP-10: Checkout redesign');
});

test('An epic in another language is found by hierarchy level', () => {
  const parent = { key: 'SHOP-11', fields: { summary: 'Retouren', issuetype: { name: 'Epos', hierarchyLevel: 1 } } };
  assert.equal(parentEpicFromIssue({ fields: { parent } }).key, 'SHOP-11');
});

test('No parent, or a parent that is not an epic, prints nothing', () => {
  assert.equal(parentEpicFromIssue({ fields: {} }), null);
  const story = { key: 'SHOP-12', fields: { summary: 'A story', issuetype: { name: 'Story', hierarchyLevel: 0 } } };
  assert.equal(parentEpicFromIssue({ fields: { parent: story } }), null);
  assert.equal(epicLine(null), null);
  const text = buildReplyText('SHOP-1: 1 flag found.', [], 0, ['n'], epicLine(null));
  assert.ok(!text.includes('context of epic'));
  assert.equal(text, 'SHOP-1: 1 flag found.\n\nn');
});

test('An Epic Link field gives the key; with no summary read, nothing prints', () => {
  const issue = { names: { customfield_10014: 'Epic Link' }, fields: { customfield_10014: 'SHOP-10' } };
  assert.deepEqual(parentEpicFromIssue(issue), { key: 'SHOP-10', summary: '' });
  assert.equal(epicLine(parentEpicFromIssue(issue)), null);
});

test('The context line sits under the count line and adds no flag', () => {
  const flag = { position: 1, ruleName: 'A', quote: 'q', location: 'AC line 1', triggerWord: null, whyItMatters: 'w', suggestion: 's' };
  const without = buildReplyText('SHOP-1: 1 flag found.', [flag], 0, []);
  const withEpic = buildReplyText('SHOP-1: 1 flag found.', [flag], 0, [], epicLine({ key: 'SHOP-10', summary: 'Checkout redesign' }));
  assert.ok(withEpic.startsWith('**SHOP-1: 1 flag found.**\n\nChecked in the context of epic SHOP-10: Checkout redesign\n\n**1. A**'));
  assert.equal(withEpic.replace('\n\nChecked in the context of epic SHOP-10: Checkout redesign', ''), without);
});
