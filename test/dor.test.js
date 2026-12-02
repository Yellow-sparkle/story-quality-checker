/**
 * Team DoR layer (layer 2). All stories are about the made-up Brindlecove Market
 * webshop. Cases follow file 22, section 4 (D1 to D8, P1 to P4); the expected
 * results here are the build's own checks, not Kate's labels.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkStory, NO_DOR_NOTICE } from '../src/checker/index.js';
import { dorLinesFromAdf, mapDorLine, parseDor } from '../src/dor/lines.js';
import { findTeamDor } from '../src/dor/confluence.js';
import { dorFieldsFromIssue, buildReplyText, countLine } from '../src/index.js';

const SAMPLE_LINES = [
  'The story says who it is for, what they want and why ("so that").',
  'The story has acceptance criteria.',
  'The story is estimated in story points.',
  'The story belongs to an epic.',
  'The story has a component.',
  'There are no open questions ("TBD", "TODO", "to be agreed").',
  'UI stories link their design.',
  'Dependencies on other teams are named.',
];

const para = (text) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const SAMPLE_ADF = {
  type: 'doc',
  version: 1,
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Our Definition of Ready' }] },
    para('A story is ready for refinement when:'),
    { type: 'orderedList', content: SAMPLE_LINES.map((t) => ({ type: 'listItem', content: [para(t)] })) },
  ],
};

const DOR = { status: 'found', title: 'Brindlecove Market: Definition of Ready', pageCount: 1, lines: parseDor(SAMPLE_ADF) };
const READY = { hasStoryPointsField: true, storyPoints: 3, parentEpic: { key: 'BCM-1', summary: 'Pick-up' }, hasComponentsField: true, components: ['Checkout'] };

const GOOD = {
  summary: 'Choose a pick-up time',
  description: [
    'As a Brindlecove Market shopper, I want to choose a pick-up slot at checkout, so that I can collect my order on my way home.',
    '',
    'Acceptance criteria',
    'Given slots are open, When I pick a 30-minute slot, Then it is shown on my order confirmation.',
    'Given a slot already has 20 orders, When I open the slot list, Then that slot is shown as full and cannot be picked.',
  ].join('\n'),
};

const all = (r) => [...r.flags, ...r.moreFlags];
const rules = (r) => all(r).map((f) => f.rule);

test('page lines: every list item is one numbered line, headings and intro are not', () => {
  const lines = dorLinesFromAdf(SAMPLE_ADF);
  assert.equal(lines.length, 8);
  assert.deepEqual(lines[0], { n: 1, text: SAMPLE_LINES[0] });
  assert.equal(lines[7].text, 'Dependencies on other teams are named.');
});

test('page lines: nested items are their own lines, and a JSON string body works', () => {
  const adf = {
    type: 'doc',
    content: [{
      type: 'bulletList',
      content: [{
        type: 'listItem',
        content: [para('The story has acceptance criteria.'), {
          type: 'bulletList', content: [{ type: 'listItem', content: [para('Written as Given/When/Then.')] }],
        }],
      }, { type: 'listItem', content: [para('The story is estimated in story points.')] }],
    }],
  };
  assert.deepEqual(dorLinesFromAdf(JSON.stringify(adf)).map((l) => `${l.n} ${l.text}`), [
    '1 The story has acceptance criteria.',
    '2 Written as Given/When/Then.',
    '3 The story is estimated in story points.',
  ]);
  assert.deepEqual(dorLinesFromAdf('not json'), []);
});

test('line mapping: the six checkable lines map, free text does not', () => {
  assert.deepEqual(SAMPLE_LINES.map(mapDorLine), [
    'so-that', 'acceptance-criteria', 'story-points', 'epic', 'component', 'open-questions', null, null,
  ]);
});

test('D1: a story that meets every line gets no flags, and the reply names the page', () => {
  const r = checkStory(GOOD, { dor: DOR, fields: READY });
  assert.deepEqual(rules(r), []);
  assert.ok(r.notices.includes('Using DoR: Brindlecove Market: Definition of Ready'));
  assert.ok(r.notices.includes('Not checked automatically: Team DoR lines 7 and 8.'));
  assert.equal(r.dor.used, true);
  assert.equal(countLine('BCM-7', 0, 0, true), "No issues were found for BCM-7, including your team's Definition of Ready.");
});

test('D2 to D4: empty story points, no epic, no component each cite their line', () => {
  const cases = [
    [{ ...READY, storyPoints: null }, 'DOR-STORY-POINTS', 3],
    [{ ...READY, parentEpic: null }, 'DOR-EPIC', 4],
    [{ ...READY, components: [] }, 'DOR-COMPONENT', 5],
  ];
  for (const [fields, rule, n] of cases) {
    const r = checkStory(GOOD, { dor: DOR, fields });
    assert.deepEqual(rules(r), [rule]);
    const f = r.flags[0];
    assert.equal(f.location, `Team DoR, line ${n}`);
    assert.equal(f.quote, SAMPLE_LINES[n - 1]);
    assert.equal(f.source, `Team DoR: Brindlecove Market: Definition of Ready, line ${n}`);
  }
});

test('D5: "TBD" in the description raises one flag quoting that sentence', () => {
  const input = { ...GOOD, description: GOOD.description.replace('collect my order on my way home.', 'collect my order on my way home.\nSlot length TBD with the store team.') };
  const r = checkStory(input, { dor: DOR, fields: READY });
  assert.deepEqual(rules(r), ['DOR-OPEN-QUESTION']);
  assert.equal(r.flags[0].quote, 'Slot length TBD with the store team.');
  assert.equal(r.flags[0].matched, 'TBD');
  assert.equal(r.flags[0].dorCitation, 'Team DoR, line 6');
});

test('D6: no "so that" gives GOAL-MISSING, also Team DoR line 1, one flag', () => {
  const input = { ...GOOD, description: GOOD.description.replace(', so that I can collect my order on my way home.', '.') };
  const r = checkStory(input, { dor: DOR, fields: READY });
  assert.deepEqual(rules(r), ['GOAL-MISSING']);
  assert.equal(r.flags[0].alsoDor, 'also Team DoR, line 1');
});

test('one flag per phrase: a "TBD" placeholder as AC is AC-MISSING, also Team DoR lines 2 and 6', () => {
  const input = { summary: 'Gift wrap', description: 'As a Brindlecove Market shopper, I want gift wrap at checkout, so that I can send presents.\n\nAcceptance criteria\nTBD, to be agreed with the packing team.' };
  const r = checkStory(input, { dor: DOR, fields: READY });
  assert.deepEqual(rules(r), ['AC-MISSING']);
  assert.equal(r.flags[0].alsoDor, 'also Team DoR, lines 2 and 6');
});

test('D7: two DoR misses plus four layer 1 flags cap at 5 in priority order', () => {
  const input = {
    summary: 'Edit saved baskets',
    description: [
      'As a Brindlecove Market shopper, I want a fast way to edit my saved baskets.',
      '',
      'Acceptance criteria',
      'Given a saved basket, When I change it, Then it works as expected.',
    ].join('\n'),
  };
  const layer1 = rules(checkStory(input));
  assert.equal(layer1.length, 4, `layer 1 gave ${layer1}`);
  const r = checkStory(input, { dor: DOR, fields: { ...READY, storyPoints: null, components: [] } });
  assert.equal(r.totalFlags, 6);
  assert.equal(r.flags.length, 5);
  assert.equal(r.moreFlags.length, 1);
  assert.deepEqual(rules(r), ['AC-UNTESTABLE', 'GOAL-MISSING', 'DOR-STORY-POINTS', 'DOR-COMPONENT', 'EDGE-ACCESS', 'VAGUE-WORD']);
  const reply = buildReplyText('x', r.flags.map((f, i) => ({ ...f, position: i + 1, whyItMatters: f.why, triggerWord: f.matched })), 1, r.notices);
  assert.match(reply, /1 more, lower priority/);
  assert.match(reply, /\(also Team DoR, line 1\)/);
});

test('D8: a UI story with no design link gets no flag; line 7 is listed as not checked', () => {
  const input = { ...GOOD, description: GOOD.description.replace('choose a pick-up slot at checkout', 'see a new pick-up slot picker screen at checkout') };
  const r = checkStory(input, { dor: DOR, fields: READY });
  assert.ok(!rules(r).some((x) => x.startsWith('DOR')));
  assert.ok(r.notices.includes('Not checked automatically: Team DoR lines 7 and 8.'));
});

test('a field the issue does not have is listed as not checked, never flagged', () => {
  const r = checkStory(GOOD, { dor: DOR, fields: { ...READY, hasStoryPointsField: false, storyPoints: null } });
  assert.deepEqual(rules(r), []);
  assert.ok(r.notices.includes('Not checked: Team DoR line 3, because this issue has no story points field.'));
});

test('P1 to P3 and errors: universal checks only, the notice, and the same flags as no DoR', () => {
  const base = JSON.stringify(all(checkStory(GOOD)));
  for (const dor of [{ status: 'none' }, { status: 'no-permission' }, { status: 'empty', title: 'Our DoR' }, { status: 'error' }, undefined]) {
    const r = checkStory(GOOD, { dor, fields: { ...READY, storyPoints: null } });
    assert.equal(JSON.stringify(all(r)), base);
    assert.ok(r.notices.includes(NO_DOR_NOTICE));
    assert.equal(r.dor.used, false);
  }
});

test('P4: with two labeled pages the newest is used and the reply says so', () => {
  const r = checkStory(GOOD, { dor: { ...DOR, pageCount: 2 }, fields: READY });
  assert.ok(r.notices.includes('2 pages have the story-dor label. This is the most recently edited one.'));
});

test('DoR runs give the same flags every time (repeat-run gate)', () => {
  const opts = { dor: DOR, fields: { ...READY, storyPoints: null, parentEpic: null } };
  const first = JSON.stringify(checkStory(GOOD, opts));
  for (let i = 0; i < 5; i += 1) assert.equal(JSON.stringify(checkStory(GOOD, opts)), first);
});

// --- Jira fields -------------------------------------------------------------

test('Jira fields: story points by field name, parent epic, components', () => {
  const issue = {
    names: { customfield_10016: 'Story point estimate', components: 'Components', parent: 'Parent' },
    fields: {
      customfield_10016: 5,
      components: [{ name: 'Checkout' }],
      parent: { key: 'BCM-1', fields: { summary: 'Pick-up', issuetype: { name: 'Epic', hierarchyLevel: 1 } } },
    },
  };
  assert.deepEqual(dorFieldsFromIssue(issue), {
    hasStoryPointsField: true, storyPoints: 5, parentEpic: { key: 'BCM-1', summary: 'Pick-up' }, hasComponentsField: true, components: ['Checkout'],
  });
  const bare = dorFieldsFromIssue({ names: { customfield_10028: 'Story Points' }, fields: { customfield_10028: null } });
  assert.equal(bare.hasStoryPointsField, true);
  assert.equal(bare.storyPoints, null);
  assert.equal(bare.parentEpic, null);
  assert.equal(bare.hasComponentsField, false);
  const notEpic = dorFieldsFromIssue({ fields: { parent: { key: 'BCM-2', fields: { issuetype: { name: 'Story', hierarchyLevel: 0 } } } } });
  assert.equal(notEpic.parentEpic, null);
  const epicLink = dorFieldsFromIssue({ names: { customfield_10014: 'Epic Link' }, fields: { customfield_10014: 'BCM-9' } });
  assert.equal(epicLink.parentEpic.key, 'BCM-9');
});

// --- Confluence lookup, with a fake requester ---------------------------------

const json = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
function fakeConfluence(handlers) {
  const calls = [];
  return {
    calls,
    requestConfluence: async (r) => {
      const p = String(r.value || r);
      calls.push(p);
      if (p.startsWith('/wiki/rest/api/search')) return handlers.search();
      return handlers.page(p);
    },
  };
}
const hit = (id, title) => ({ content: { id, type: 'page', title }, lastModified: '2026-12-01T10:00:00Z' });
const pageBody = (title, adf) => json(200, { id: '1', title, version: { createdAt: '2026-12-01T10:00:00Z' }, body: { atlas_doc_format: { value: JSON.stringify(adf), representation: 'atlas_doc_format' } } });

test('Confluence: finds the page by label as the user and returns numbered lines', async () => {
  const fake = fakeConfluence({ search: () => json(200, { results: [hit('101', 'Brindlecove Market: Definition of Ready')] }), page: () => pageBody('Brindlecove Market: Definition of Ready', SAMPLE_ADF) });
  const dor = await findTeamDor(fake);
  assert.equal(dor.status, 'found');
  assert.equal(dor.lines.length, 8);
  assert.equal(dor.pageCount, 1);
  assert.match(decodeURIComponent(fake.calls[0]), /label = "story-dor" and type = page order by lastmodified desc/);
  assert.match(fake.calls[1], /^\/wiki\/api\/v2\/pages\/101\?body-format=atlas_doc_format/);
});

test('Confluence: two labeled pages, the first (newest) result is read', async () => {
  const fake = fakeConfluence({ search: () => json(200, { results: [hit('202', 'New DoR'), hit('101', 'Old DoR')] }), page: () => pageBody('New DoR', SAMPLE_ADF) });
  const dor = await findTeamDor(fake);
  assert.equal(dor.title, 'New DoR');
  assert.equal(dor.pageCount, 2);
  assert.match(fake.calls[1], /pages\/202/);
});

test('Confluence: no page, no permission, empty page, deleted page and errors fall back', async () => {
  const s = async (handlers) => (await findTeamDor(fakeConfluence(handlers))).status;
  assert.equal(await s({ search: () => json(200, { results: [] }) }), 'none');
  assert.equal(await s({ search: () => json(403, {}) }), 'no-permission');
  assert.equal(await s({ search: () => json(200, { results: [hit('1', 'x')] }), page: () => json(403, {}) }), 'no-permission');
  assert.equal(await s({ search: () => json(200, { results: [hit('1', 'x')] }), page: () => json(404, {}) }), 'none');
  assert.equal(await s({ search: () => json(200, { results: [hit('1', 'x')] }), page: () => pageBody('x', { type: 'doc', content: [para('Just text')] }) }), 'empty');
  assert.equal(await s({ search: () => json(500, {}) }), 'error');
  assert.equal(await s({ search: () => { throw new Error('network'); } }), 'error');
});

test('Confluence: the asUser consent error is passed on so Forge can ask the user', async () => {
  const err = Object.assign(new Error('needs auth'), { name: 'NEEDS_AUTHENTICATION_ERR' });
  await assert.rejects(findTeamDor(fakeConfluence({ search: () => { throw err; } })), /needs auth/);
});
