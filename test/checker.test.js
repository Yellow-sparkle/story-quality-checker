/**
 * Unit tests for the checks. All stories here are about made-up
 * products (Tobbergate Home webshop, Strydeloft fitness app, Varrowmere Bank).
 * Run with: npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkStory } from '../src/checker/index.js';
import { parseStory } from '../src/checker/parse.js';
import { adfToText } from '../src/checker/adf.js';

const rules = (result) => [...result.flags, ...result.moreFlags].map((f) => f.rule);

const GOOD = {
  summary: 'LUM-12 Save a delivery address',
  description: [
    'As a returning Tobbergate Home shopper, I want to save a delivery address to my account, so that I do not retype it at checkout.',
    '',
    'Acceptance criteria',
    'Given I am signed in, When I save an address with all required fields, Then it appears in My addresses.',
    'Given I leave the postcode empty, When I click Save, Then the message "Enter a postcode" is shown and nothing is saved.',
    'Given I have 10 saved addresses, When I try to add another, Then I see "You can save up to 10 addresses".',
  ].join('\n'),
};

test('a well-written story gets no flags', () => {
  const result = checkStory(GOOD);
  assert.deepEqual(rules(result), []);
  assert.equal(result.format, 'connextra');
  assert.equal(result.acLineCount, 3);
});

test('AC-MISSING and GOAL-MISSING fire on a one-liner, and clause rules are skipped', () => {
  const result = checkStory({ summary: 'KES-3 Card refunds', description: 'Hook up the card processor for refunds, see chat with the payments team.' });
  assert.deepEqual(rules(result), ['AC-MISSING', 'GOAL-MISSING']);
  assert.equal(result.format, 'none');
  assert.ok(result.notices.some((n) => n.includes('skipped')));
});

test('AC-MISSING is identical across repeated runs (repeat-run gate)', () => {
  const input = { description: 'As a Strydeloft runner, I want to export my runs as GPX, so that I can load them into other apps.' };
  const first = JSON.stringify(checkStory(input));
  for (let i = 0; i < 5; i += 1) assert.equal(JSON.stringify(checkStory(input)), first);
  assert.deepEqual(rules(checkStory(input)), ['AC-MISSING']);
});

test('"So that" with a capital letter counts as a goal', () => {
  const result = checkStory({
    description: 'As a Varrowmere Bank customer I want to rename my savings pots So that I can tell them apart.\nAcceptance criteria:\n- A new name of 1 to 30 characters is shown on the pot within 1 second.',
  });
  assert.ok(!rules(result).includes('GOAL-MISSING'));
});

test('VAGUE-WORD fires on the "I want" clause and quotes it', () => {
  const result = checkStory({
    description: 'As a Strydeloft user, I want a fast way to log a workout, so that I keep my streak.\nAcceptance criteria:\n1. Tapping + opens the log form.\n2. Saving shows the workout at the top of my history.',
  });
  const vague = result.flags.find((f) => f.rule === 'VAGUE-WORD');
  assert.ok(vague);
  assert.equal(vague.matched, 'fast');
  assert.equal(vague.quote, 'a fast way to log a workout');
});

test('VAGUE-WORD stays silent when the same clause has a number and unit', () => {
  const result = checkStory({
    description: 'As a Tobbergate Home shopper, I want search to be fast, under 2 seconds, so that I find lamps.\nAcceptance criteria:\n- Results appear within 2 seconds for 95% of searches.',
  });
  assert.ok(!rules(result).includes('VAGUE-WORD'));
});

test('VAGUE-WORD ignores the "so that" clause', () => {
  const result = checkStory({
    description: 'As a Tobbergate Home shopper, I want to reorder a past order, so that shopping is easy.\nAcceptance criteria:\n- Reorder adds every item from the order to my basket at today\'s price.',
  });
  assert.ok(!rules(result).includes('VAGUE-WORD'));
});

test('AC-UNTESTABLE quotes the exact AC line', () => {
  const result = checkStory({
    description: 'As a Varrowmere Bank customer, I want to freeze my card, so that nobody can use it while it is lost.\nAcceptance criteria:\n- Freeze shows "Card frozen" and card payments are declined.\n- Unfreeze works as expected.',
  });
  const flag = result.flags.find((f) => f.rule === 'AC-UNTESTABLE');
  assert.ok(flag);
  assert.equal(flag.quote, 'Unfreeze works as expected.');
  assert.equal(flag.location, 'AC line 2');
});

test('EDGE-ACCESS reads the "I want" clause only, never the role', () => {
  const adminRole = checkStory({
    description: 'As an admin, I want to see a list of new sign-ups, so that I can welcome them.\nAcceptance criteria:\n- The list shows sign-ups from the last 7 days, newest first.',
  });
  assert.ok(!rules(adminRole).includes('EDGE-ACCESS'));

  const deleteWord = checkStory({
    description: 'As a Strydeloft coach, I want to delete a training plan, so that athletes stop seeing it.\nAcceptance criteria:\n- Delete asks "Delete this plan?" and removes it from every athlete within 1 minute.',
  });
  assert.ok(rules(deleteWord).includes('EDGE-ACCESS'));
});

test('whole-word match: "deletions" is not "delete"', () => {
  const result = checkStory({
    description: 'As a Tobbergate Home manager, I want a weekly report of deletions, so that I see churn.\nAcceptance criteria:\n- The report lists every removed product with its date.',
  });
  assert.ok(!rules(result).includes('EDGE-ACCESS'));
});

test('EDGE-STATE fires when the AC miss the reverse step, and not when they cover it', () => {
  const missing = checkStory({
    description: 'As a Strydeloft member, I want to cancel my subscription, so that I stop paying.\nAcceptance criteria:\n- Cancel shows the last billing date.',
  });
  assert.ok(rules(missing).includes('EDGE-STATE'));

  const covered = checkStory({
    description: 'As a Strydeloft member, I want to cancel my subscription, so that I stop paying.\nAcceptance criteria:\n- Cancel shows the last billing date.\n- I can reactivate within 30 days and keep my history.',
  });
  assert.ok(!rules(covered).includes('EDGE-STATE'));
});

test('flags are capped at 5 and ranked in the fixed priority order', () => {
  const result = checkStory({
    description: 'As a Varrowmere Bank customer, I want to quickly freeze or cancel my card in a simple way, and edit my limits.\nAcceptance criteria:\n- Freezing works as expected.\n- Cancelled cards are handled properly.\n- The screen is intuitive.',
  });
  assert.equal(result.flags.length, 5);
  assert.ok(result.moreFlags.length > 0);
  const order = rules(result);
  assert.equal(order[0], 'AC-UNTESTABLE');
  assert.equal(order[order.length - 1], 'VAGUE-WORD');
});

test('every quote is real text from the story', () => {
  const input = {
    description: 'As a Tobbergate Home shopper, I want a nice and flexible wishlist.\nAcceptance criteria:\n- The wishlist works correctly.',
  };
  const result = checkStory(input);
  for (const f of [...result.flags, ...result.moreFlags]) {
    assert.ok(input.description.includes(f.quote), `quote not found: ${f.quote}`);
  }
  assert.equal(result.droppedQuotes.length, 0);
});

test('AC in a dedicated field are read, and "(none)" means no AC', () => {
  const withField = parseStory({ description: 'As a Strydeloft user, I want to pause a run, so that breaks do not count.', acceptanceCriteria: '1. Pause stops the timer.\n2. Resume continues from the same time.' });
  assert.equal(withField.acLines.length, 2);
  assert.equal(withField.acSource, 'field');

  const none = parseStory({ description: 'As a Strydeloft user, I want to pause a run, so that breaks do not count.', acceptanceCriteria: '(none)' });
  assert.equal(none.acLines.length, 0);
});

test('Given/When/Then lines without a heading still count as AC', () => {
  const parsed = parseStory({
    description: 'As a Tobbergate Home shopper, I want to track my parcel, so that I can plan to be home.\nGiven my order has shipped, When I open it, Then I see the carrier and tracking number.',
  });
  assert.equal(parsed.acLines.length, 1);
});

test('ADF description is flattened to lines with list markers', () => {
  const adf = {
    type: 'doc',
    version: 1,
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'As a Varrowmere Bank customer, I want to download a statement, so that I can file taxes.' }] },
      { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Acceptance criteria' }] },
      {
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'The PDF lists every ' }, { type: 'text', text: 'transaction', marks: [{ type: 'strong' }] }, { type: 'text', text: ' of the month.' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Download works as expected.' }] }] },
        ],
      },
    ],
  };
  const text = adfToText(adf);
  assert.equal(text, 'As a Varrowmere Bank customer, I want to download a statement, so that I can file taxes.\nAcceptance criteria\n- The PDF lists every transaction of the month.\n- Download works as expected.');
  const result = checkStory({ description: text });
  assert.deepEqual(rules(result), ['AC-UNTESTABLE']);
});

test('no score, grade or percentage in the result', () => {
  const json = JSON.stringify(checkStory(GOOD));
  assert.ok(!/score|grade|percent/i.test(json));
});

test('summary line uses the right count and grammar', async () => {
  const { countLine } = await import('../src/index.js');
  assert.equal(countLine('SQCT-1', 0, 0), 'No flags were found for SQCT-1.');
  assert.equal(countLine('SQCT-3', 1, 1), 'SQCT-3: 1 flag found.');
  assert.equal(countLine('SQCT-2', 2, 2), 'SQCT-2: 2 flags found.');
  assert.equal(countLine('SQCT-7', 8, 5), 'SQCT-7: 8 flags found, the top 5 shown.');
});

test('EDGE-ACCESS is silent when an AC line names the role, a restriction and the verb', () => {
  const covered = checkStory({
    description: 'As a Strydeloft coach, I want to delete a training plan, so that athletes stop seeing it.\nAcceptance criteria:\n- Only the coach who created the plan sees Delete. Athletes never see it.\n- Delete removes the plan from every athlete within 1 minute.',
  });
  assert.ok(!rules(covered).includes('EDGE-ACCESS'));

  // "cannot" about timing, with no role in the line, does not answer who can't.
  const timing = checkStory({
    description: 'As a Strydeloft coach, I want to delete a training plan, so that athletes stop seeing it.\nAcceptance criteria:\n- A plan that is in use this week cannot be deleted until Sunday.',
  });
  assert.ok(rules(timing).includes('EDGE-ACCESS'));

  // Role and restriction without the access verb do not count either.
  const noVerb = checkStory({
    description: 'As a Varrowmere Bank manager, I want to approve card limit increases, so that large limits get checked.\nAcceptance criteria:\n- Only managers see the Limits queue.',
  });
  assert.ok(rules(noVerb).includes('EDGE-ACCESS'));
});

test('"looks good" and "etc." are untestable AC phrases', () => {
  const result = checkStory({
    description: 'As a Tobbergate Home shopper, I want to print my receipt, so that I can return items.\nAcceptance criteria:\n- The receipt looks good on paper.\n- It shows items, prices, VAT etc.',
  });
  assert.equal(result.flags.filter((f) => f.rule === 'AC-UNTESTABLE').length, 2);
});

test('VAGUE-WORD suggestion offers to confirm and dismiss when the AC define the word', () => {
  const result = checkStory({ description: 'As a Strydeloft user, I want a fast way to log a workout, so that I keep my streak.\nAcceptance criteria:\n- Logging takes at most 2 taps.' });
  const v = result.flags.find((f) => f.rule === 'VAGUE-WORD');
  assert.match(v.suggestion, /confirm that and dismiss this flag/);
});

// EDGE-STATE group sub-check (decided 25 Nov, file 11).
test('EDGE-STATE asks which states fall under neither filter for a "Not ..." option', () => {
  const input = {
    description: 'As a returning Tobbergate Home shopper, I want to filter my orders by delivery state, so that I can find an order that has not arrived.\nAcceptance criteria:\n1. Given I have orders in more than one delivery state, When I choose \'Not delivered\' in the filter, Then only orders in Processing, Shipped or Out for delivery are listed, newest first.\n2. Given I choose \'Delivered\', Then only delivered orders are listed.',
  };
  const result = checkStory(input);
  const state = result.flags.filter((f) => f.rule === 'EDGE-STATE');
  assert.equal(state.length, 1);
  assert.equal(state[0].location, 'AC line 1');
  assert.equal(state[0].matched, 'Not delivered');
  assert.match(state[0].detail, /Processing, Shipped or Out for delivery/);
  assert.match(state[0].suggestion, /neither filter/);
  assert.ok(input.description.includes(state[0].quote));
  // Same flags on every run.
  assert.equal(JSON.stringify(checkStory(input)), JSON.stringify(result));
});

test('EDGE-STATE group sub-check fires on "Other" and "All except" without a state word in "I want"', () => {
  const other = checkStory({
    description: 'As a Varrowmere Bank customer, I want to sort my payments into groups, so that I see where money goes.\nAcceptance criteria:\n- When I pick "Other", Then only Refunded, Disputed and Held payments are shown.',
  });
  assert.deepEqual(rules(other), ['EDGE-STATE']);

  const except = checkStory({
    description: 'As a Strydeloft coach, I want to see my athletes in one list, so that I plan the week.\nAcceptance criteria:\n- Choosing ‘All except injured’ shows only Active, Resting or Travelling athletes.',
  });
  assert.deepEqual(rules(except), ['EDGE-STATE']);
});

test('EDGE-STATE group sub-check stays silent on a named option with a complete list', () => {
  // Clean near-miss from the debate: "Express" is not a complement name.
  const express = checkStory({
    description: 'As a Tobbergate Home shopper, I want to choose a delivery speed, so that my lamp arrives when I am home.\nAcceptance criteria:\n- Given I am at checkout, When I choose \'Express\', Then only Next-day or Same-day options are listed.',
  });
  assert.ok(!rules(express).includes('EDGE-STATE'));

  // Real parent states are left out on purpose.
  const open = checkStory({
    description: 'As a Varrowmere Bank customer, I want to see my support requests, so that I can follow up.\nAcceptance criteria:\n- When I choose \'Open\', Then only New, Assigned or Waiting requests are listed.\n- When I choose \'Under review\', Then only Assigned or Waiting requests are listed.',
  });
  assert.ok(!rules(open).includes('EDGE-STATE'));

  // A complement name with no "only" list does not fire either.
  const noList = checkStory({
    description: 'As a Tobbergate Home shopper, I want to filter my orders, so that I find one quickly.\nAcceptance criteria:\n- The filter has the options \'Delivered\' and \'Not delivered\'.',
  });
  assert.ok(!rules(noList).includes('EDGE-STATE'));
});

// Rules 0.4.0 (Kate's decisions, 26 Nov). Since 0.6.0 "completed" is a state word
// again, and the third case stays silent because it sits inside an "as long as" condition.
test('"enrolled", "enroll" and a "completed" condition do not trigger EDGE-STATE', () => {
  for (const iWant of ['update the details of enrolled members', 'enroll my child in a Strydeloft kids class', 'change my booking as long as the class has not been completed']) {
    const result = checkStory({ description: `As a Strydeloft member, I want to ${iWant}, so that my plans stay right.\nAcceptance criteria:\n- Saving shows "Saved" and the new value.` });
    assert.ok(!rules(result).includes('EDGE-STATE'), iWant);
  }
});

test('"properly" on an untestable AC line raises AC-UNTESTABLE only (one label per phrase, 0.5.1)', () => {
  const result = checkStory({
    description: 'As a Tobbergate Home shopper, I want to save a delivery address, so that parcels arrive.\nAcceptance criteria:\n- Saving shows "Address saved".\n- Invalid postcodes are handled properly.',
  });
  assert.deepEqual(rules(result), ['AC-UNTESTABLE']);
  const inWant = checkStory({
    description: 'As a Tobbergate Home shopper, I want my address saved properly, so that parcels arrive.\nAcceptance criteria:\n- Saving shows "Address saved".',
  });
  assert.deepEqual(rules(inWant), ['VAGUE-WORD']);
});

// Rules 0.4.1 (26 Nov): exclusion form of the group sub-check (SQC-54 miss).
test('EDGE-STATE group sub-check fires on an "All except" option defined by "except" a list', () => {
  const cars = checkStory({
    description: 'As a dealer, I want to filter cars by colour, so that I can find them.\nAcceptance criteria:\n- The filter lists Red, Blue, Green and Black.\n- When I choose "All except" and pick Blue and Green, I see all cars except Blue and Green.',
  });
  assert.deepEqual(rules(cars), ['EDGE-STATE']);

  const food = checkStory({
    description: 'As a diner, I want to filter restaurants by cuisine, so that I can skip food I dislike.\nAcceptance criteria:\n- Given I choose \'Everything but\' and pick Thai or Sushi, Then all restaurants but Thai or Sushi are listed.',
  });
  assert.deepEqual(rules(food), ['EDGE-STATE']);
});

test('EDGE-STATE exclusion form stays silent without a complement option name', () => {
  const hours = checkStory({
    description: 'As a diner, I want to see opening hours, so that I can plan my visit.\nAcceptance criteria:\n- Given I open a restaurant, Then I see opening hours for every day except Sunday and Monday.',
  });
  assert.ok(!rules(hours).includes('EDGE-STATE'));

  const express = checkStory({
    description: 'As a courier, I want to filter orders by speed, so that I can track the fast ones.\nAcceptance criteria:\n- When I choose "Express", I see all orders but Standard and Economy.',
  });
  assert.ok(!rules(express).includes('EDGE-STATE'));
});

// Rules 0.5.0 (Kate's decision, 27 Nov).
test('a state word right after "by" (filter by status) does not fire EDGE-STATE', () => {
  const byStatus = checkStory({
    description: 'As a Varrowmere Bank customer, I want to filter my payments by status, so that I see the ones that need action.\nAcceptance criteria:\n- When I choose "Pending", then only pending payments appear.',
  });
  assert.ok(!rules(byStatus).includes('EDGE-STATE'));

  const change = checkStory({
    description: 'As a Strydeloft member, I want to change the status of my plan, so that I can pause it.\nAcceptance criteria:\n- Saving shows the new plan on my profile.',
  });
  assert.ok(rules(change).includes('EDGE-STATE'));
});

// Rules 0.5.2 (28 Nov): 'freeze' is a state word (SQC-68 miss).
test('EDGE-STATE fires on "freeze" unless the AC say how to unfreeze', () => {
  const missing = checkStory({
    description: 'As a Varrowmere Bank customer, I want to freeze my savings pot, so that I keep the money for my holiday.\nAcceptance criteria:\n- A frozen pot shows a lock icon.',
  });
  assert.ok(rules(missing).includes('EDGE-STATE'));
  const covered = checkStory({
    description: 'As a Varrowmere Bank customer, I want to freeze my savings pot, so that I keep the money for my holiday.\nAcceptance criteria:\n- A frozen pot shows a lock icon.\n- I can unfreeze the pot at any time from its settings.',
  });
  assert.ok(!rules(covered).includes('EDGE-STATE'));
});

// Rules 0.5.3 (28 Nov): "already" about a past event does not cover in-flight records (SQC-71 miss).
test('"already received" does not silence EDGE-STATE, but "already marked" does', () => {
  const pastEvent = checkStory({
    description: 'As a Tobbergate Home shopper, I want to hide an order from my history, so that a present stays a surprise.\nAcceptance criteria:\n- A hidden order no longer appears in my order history.\n- Emails I already received are not changed.',
  });
  assert.ok(rules(pastEvent).includes('EDGE-STATE'));
  const inFlight = checkStory({
    description: 'As a Tobbergate Home shopper, I want to hide an order from my history, so that a present stays a surprise.\nAcceptance criteria:\n- A hidden order no longer appears in my order history.\n- An order that is already dispatched can be hidden too, and tracking emails still arrive.',
  });
  assert.ok(!rules(inFlight).includes('EDGE-STATE'));
});

// Rules 0.5.4 (28 Nov): placeholder or pointer-only AC count as missing (SQC-60, SQC-65 misses).
test('AC-MISSING fires when the AC section only holds "TBD" or a pointer to an attachment', () => {
  for (const ac of ['TBD, to be agreed with the fraud team.', 'See attached mock-up (gift-v2.png).', 'To be defined after refinement']) {
    const result = checkStory({ description: `As a Varrowmere Bank customer, I want a payment alert, so that I spot payments I did not make.\nAcceptance criteria\n${ac}` });
    assert.deepEqual(rules(result), ['AC-MISSING'], ac);
    assert.equal(result.flags[0].quote, ac);
  }
  const real = checkStory({ description: 'As a Varrowmere Bank customer, I want a payment alert, so that I spot payments I did not make.\nAcceptance criteria\n- See attached mock-up for the layout.\n- A card payment over my chosen amount sends a push notification within 1 minute.' });
  assert.ok(!rules(real).includes('AC-MISSING'));
});

// Rules 0.5.5 (28 Nov): look judgements and states of mind are untestable (SQC-58, SQC-62 misses).
test('AC-UNTESTABLE fires on "looks right" and on a person "understanding" something', () => {
  for (const line of ['Then the receipt should look right on mobile.', 'The courier understands the delivery note.', 'The new layout makes sense to shoppers.']) {
    const result = checkStory({ description: `As a Tobbergate Home shopper, I want a printable receipt, so that I can claim expenses.\nAcceptance criteria\n- Clicking Print opens the receipt as a PDF.\n- ${line}` });
    assert.ok(rules(result).includes('AC-UNTESTABLE'), line);
  }
  const ok = checkStory({ description: 'As a Tobbergate Home shopper, I want a printable receipt, so that I can claim expenses.\nAcceptance criteria\n- Clicking Print opens the receipt as a PDF with the order number, date and VAT amount.' });
  assert.ok(!rules(ok).includes('AC-UNTESTABLE'));
});

// Rules 0.5.6 parsing fix: the template written over several lines.
// Stories below are new and made up for these tests.

test('"As a / I want / So that" over three lines is read as one story sentence', () => {
  const parsed = parseStory({
    description: [
      'As a Varrowmere Bank customer',
      'I want to freeze my debit card in the app',
      'So that nobody can use it while I look for it',
      '',
      'Acceptance criteria',
      '- Freeze takes effect within 10 seconds.',
    ].join('\n'),
  });
  assert.equal(parsed.format, 'connextra');
  assert.equal(parsed.story.role, 'Varrowmere Bank customer');
  assert.equal(parsed.story.iWant, 'freeze my debit card in the app');
  assert.equal(parsed.story.soThat, 'nobody can use it while I look for it');
});

test('blank lines and commas between the three lines are tolerated', () => {
  const parsed = parseStory({
    description: 'As a Strydeloft runner,\n\nI want to pause a tracked run,\n\nso that a red light does not lower my pace.',
  });
  assert.equal(parsed.story.role, 'Strydeloft runner');
  assert.equal(parsed.story.iWant, 'pause a tracked run');
  assert.equal(parsed.story.soThat, 'a red light does not lower my pace');
});

test('"so that" on its own line after a one-line "As a ..., I want ..." counts as the goal', () => {
  const result = checkStory({
    description: 'As a Tobbergate Home shopper, I want to compare two sofas side by side,\nso that I can pick the one that fits my room.\nAcceptance criteria:\n- The comparison shows width, depth and price for both sofas.',
  });
  assert.ok(!rules(result).includes('GOAL-MISSING'));
});

test('EDGE-STATE fires on a three-line story, and not when the AC cover the reverse step', () => {
  const lines = ['As a Varrowmere Bank customer', 'I want to cancel a standing order', 'So that I stop paying my old landlord'];
  const missing = checkStory({ description: [...lines, 'Acceptance criteria', '- The order disappears from the list.'].join('\n') });
  assert.ok(rules(missing).includes('EDGE-STATE'));

  const covered = checkStory({
    description: [...lines, 'Acceptance criteria', '- The order disappears from the list.', '- I can reactivate it within 30 days.'].join('\n'),
  });
  assert.ok(!rules(covered).includes('EDGE-STATE'));
});

test('EDGE-ACCESS fires on a three-line story and its quote is real story text', () => {
  const result = checkStory({
    description: [
      'As a Strydeloft coach',
      'I want to delete a group challenge',
      'So that members stop joining it',
      'Acceptance criteria',
      '- The challenge is gone from the members\' feed within 1 minute.',
    ].join('\n'),
  });
  const flag = [...result.flags, ...result.moreFlags].find((f) => f.rule === 'EDGE-ACCESS');
  assert.ok(flag);
  assert.equal(flag.quote, 'delete a group challenge');
  assert.deepEqual(result.droppedQuotes, []);
});

test('lines are not joined across a gap or into a second story sentence', () => {
  // The "I want" line is not next to the "As a" line in the description (an AC
  // section sits between them), so there is no story sentence.
  const split = parseStory({
    description: 'As a Tobbergate Home shopper\nAcceptance criteria\n- Totals include VAT.\nNotes\nI want to see VAT on the basket page',
  });
  assert.equal(split.story, null);

  const two = parseStory({
    description: 'As a Strydeloft member\nAs a Strydeloft coach\nI want to message my group',
  });
  assert.equal(two.story.role, 'Strydeloft coach');
});

// Rules 0.6.0 (8 Dec): EDGE-STATE word families and coverage.
const stateStory = (iWant, ac) => checkStory({
  description: `As a Varrowmere Bank customer, I want to ${iWant}, so that my accounts stay in order.\nAcceptance criteria:\n${ac.map((l) => `- ${l}`).join('\n')}`,
});
const stateFlag = (result) => [...result.flags, ...result.moreFlags].find((f) => f.rule === 'EDGE-STATE');

test('EDGE-STATE reads state word families: deactivated, completed, verified', () => {
  const ac = ['The list shows the payee name and IBAN.', 'The list is sorted by name.'];
  for (const [iWant, word] of [
    ['see my deactivated payees', 'deactivated'],
    ['see completed standing orders', 'completed'],
    ['see verified payees', 'verified'],
  ]) {
    const flag = stateFlag(stateStory(iWant, ac));
    assert.ok(flag, iWant);
    assert.equal(flag.matched, word);
  }
});

test('EDGE-STATE family words are covered by their own reverse step', () => {
  const result = stateStory('deactivate an old payee', ['A deactivated payee is greyed out.', 'I can reactivate a payee from its menu.']);
  assert.equal(stateFlag(result), undefined);
});

test('EDGE-STATE skips "status" or "state" after a reading verb, but not after a change verb', () => {
  const ac = ['The page shows the current status and the date it changed.'];
  assert.equal(stateFlag(stateStory('see the status of my card order', ac)), undefined);
  assert.equal(stateFlag(stateStory('check the state of my loan application', ac)), undefined);
  assert.ok(stateFlag(stateStory('change the status of my card order', ac)));
});

test('EDGE-STATE: "existing" or "pending" in the AC counts only when the AC say what happens to those records', () => {
  const picking = stateStory('cancel a standing order', [
    'When I open the existing standing orders, I choose one to cancel.',
    'After I confirm, it shows the status Cancelled.',
  ]);
  assert.ok(stateFlag(picking), 'a line that only picks a record does not cover in-flight records');
  for (const line of [
    'Payments already pending are still sent on their date.',
    'Pending payments are still sent on their date.',
    'Existing payments for this order stay scheduled.',
  ]) {
    const covered = stateStory('cancel a standing order', ['After I confirm, it shows the status Cancelled.', line]);
    assert.equal(stateFlag(covered), undefined, line);
  }
});

test('EDGE-STATE skips a state word inside a condition, but not after a timing word', () => {
  const ac = ['Saving shows "Saved" and the new amount.'];
  assert.equal(stateFlag(stateStory('change a transfer amount until the transfer is approved', ac)), undefined);
  assert.ok(stateFlag(stateStory('review a payee list before it is published', ac)));
});

test('EDGE-STATE stays silent when there are no AC at all (AC-MISSING covers it)', () => {
  const result = checkStory({ description: 'As a Strydeloft member, I want to cancel my class booking, so that my place goes to someone else.' });
  assert.ok(rules(result).includes('AC-MISSING'));
  assert.equal(stateFlag(result), undefined);
});

// Rules 0.6.1 (8 Dec): more EDGE-STATE word families from Kate's candidate list.
test('EDGE-STATE fires on the 0.6.1 state words when the AC say nothing about undoing them', () => {
  const ac = ['The page shows a confirmation message with the date.', 'The change is written to the history.'];
  for (const [iWant, word] of [
    ['lock a stolen card', 'lock'],
    ['disable a payee for 30 days', 'disable'],
    ['ban a seller from the Tobbergate Home marketplace', 'ban'],
    ['unsubscribe from the Strydeloft newsletter', 'unsubscribe'],
    ['renew my annual membership', 'renew'],
    ['reschedule a training session', 'reschedule'],
    ['refund a returned order', 'refund'],
    ['void an unsent invoice', 'void'],
    ['terminate a standing order', 'terminate'],
    ['see revoked payment mandates', 'revoked'],
    ['see deprecated product pages', 'deprecated'],
    ['unpublish a product page', 'unpublish'],
  ]) {
    const flag = stateFlag(stateStory(iWant, ac));
    assert.ok(flag, iWant);
    assert.equal(flag.matched, word, iWant);
  }
});

test('EDGE-STATE 0.6.1 words are covered by their own reverse step', () => {
  assert.equal(stateFlag(stateStory('lock a stolen card', ['A locked card is declined at every terminal.', 'I can unlock the card in the app.'])), undefined);
  assert.equal(stateFlag(stateStory('disable a payee', ['A disabled payee is greyed out.', 'An admin can re-enable a payee.'])), undefined);
  assert.equal(stateFlag(stateStory('ban a seller', ['A banned seller cannot list items.', 'The seller can appeal within 14 days.'])), undefined);
});

test('EDGE-STATE ignores words that describe a thing, or that raised false alarms on labeled stories', () => {
  const ac = ['The page shows a confirmation message with the date.'];
  for (const iWant of [
    'see my saved addresses',
    'see updated prices',
    'see the displayed balance',
    'see scheduled posts',
    'see assigned tickets',
    'see received payments',
    'pause my music stream',
    'confirm my email address',
    'see a list of my orders',
    'save an address',
    'import a contact list',
    'export my statement',
  ]) {
    assert.equal(stateFlag(stateStory(iWant, ac)), undefined, iWant);
  }
});

test('EDGE-STATE 0.6.2: "unactivate" counts as the undo step for activate', () => {
  const ac = ['A field to activate the gift card is shown at checkout.', 'I can unactivate the gift card with the red cross, and the total goes back.'];
  assert.equal(stateFlag(stateStory('activate my gift card', ac)), undefined);
  // Without the undo step the question is still asked.
  const flag = stateFlag(stateStory('activate my gift card', ['A field to activate the gift card is shown at checkout.']));
  assert.equal(flag && flag.matched, 'activate');
});

const vagueStory = (iWant, ac) => checkStory({
  description: `As a Strydeloft member, I want ${iWant}, so that I can plan my week.\nAcceptance criteria:\n${ac.map((l) => `- ${l}`).join('\n')}`,
});
const vagueFlags = (result) => [...result.flags, ...result.moreFlags].filter((f) => f.rule === 'VAGUE-WORD');

test('VAGUE-WORD 0.6.2: a word the AC define with a measure after "Then" stays silent', () => {
  const result = vagueStory('a quick booking option', ['Given the quick booking option is shown, When I choose it, Then my class is booked within 2 seconds.']);
  assert.deepEqual(vagueFlags(result), []);
});

test('VAGUE-WORD 0.6.2: a word inside the "Then" part, or a number on another line, does not define it', () => {
  // The word is the outcome itself: it still needs its own measure.
  let result = vagueStory('to book a class', ['Given I am signed in, When I book a class, Then the class shows 10 places and the page loads quick.']);
  assert.deepEqual(vagueFlags(result).map((f) => f.matched), ['quick']);
  // The number sits on a line that does not use the word.
  result = vagueStory('a quick booking option', ['Given I am signed in, When I book a class, Then it appears in My classes.', 'Given a class has 20 places, When it is full, Then I see "Class full".']);
  assert.deepEqual(vagueFlags(result).map((f) => f.matched), ['quick']);
  // No "Then" on the line: nothing is defined.
  result = vagueStory('a quick booking option', ['The quick booking option books a class in 2 seconds.']);
  assert.deepEqual(vagueFlags(result).map((f) => f.matched), ['quick']);
});
