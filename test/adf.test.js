/**
 * Unit tests for the ADF (Jira rich text) to plain text converter.
 * Run with: npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText } from '../src/checker/adf.js';

test('null and undefined give an empty string', () => {
  assert.equal(adfToText(null), '');
  assert.equal(adfToText(undefined), '');
});

test('a plain string is returned as it is', () => {
  assert.equal(adfToText('As a shopper I want to save an address'), 'As a shopper I want to save an address');
});

test('an ordered list is numbered from its start attribute', () => {
  const doc = {
    type: 'doc',
    content: [{
      type: 'orderedList',
      attrs: { order: 3 },
      content: [
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'First' }] }] },
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Second' }] }] },
      ],
    }],
  };
  assert.equal(adfToText(doc), '3. First\n4. Second');
});

test('a hard break starts a new line inside a paragraph', () => {
  const doc = {
    type: 'doc',
    content: [{
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Given a logged-in user' },
        { type: 'hardBreak' },
        { type: 'text', text: 'When they save an address' },
      ],
    }],
  };
  assert.equal(adfToText(doc), 'Given a logged-in user\nWhen they save an address');
});

test('a mention keeps its name, and falls back to @someone without one', () => {
  const named = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'mention', attrs: { text: '@Anna' } }] }] };
  const anon = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'mention', attrs: {} }] }] };
  assert.equal(adfToText(named), '@Anna');
  assert.equal(adfToText(anon), '@someone');
});
