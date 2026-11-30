import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isHeldOut, isDalpiaz, dalpiazHeldOut } from '../scripts/splits.js';

// Made-up rows only. The real golden set is not in this repository.
const CSV = [
  'id,split,source_type,source,story,acceptance_criteria,design,kate_label',
  'T-1,dev,kate,Kate,"As a shopper, I want to save a basket, so that I can buy later.",Given a basket When I save it Then it is listed,clean,none',
  'T-2,holdout,dalpiaz,Dalpiaz (CC BY 4.0),"As a visitor, I want to see opening hours, so that I can plan.",Given the page When I open it Then hours show,clean,none',
  'T-3,sealed,kate,Kate,"As a member, I want to cancel a class, so that I free my spot.",Given a booking When I cancel Then it is removed,planted,EDGE-STATE',
].join('\n');

const script = path.resolve('scripts/run-golden-set.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sqc-guard-'));
const file = path.join(dir, 'set.csv');
fs.writeFileSync(file, `${CSV}\n`);
const run = (...args) => spawnSync(process.execPath, [script, file, '--runs', '1', ...args], { encoding: 'utf8' });

test('Only the dev split counts as tuning; every other split is held out', () => {
  assert.equal(isHeldOut({ split: 'dev' }), false);
  for (const split of ['sealed', 'holdout', 'held-out-dec', 'test', '']) assert.equal(isHeldOut({ split }), true);
});

test('Dalpiaz stories outside dev are found', () => {
  assert.equal(isDalpiaz({ source: 'Dalpiaz (CC BY 4.0)' }), true);
  assert.equal(isDalpiaz({ source: 'Kate' }), false);
  assert.deepEqual(dalpiazHeldOut([{ id: 'A', split: 'dev', source: 'Dalpiaz' }, { id: 'B', split: 'holdout', source: 'Dalpiaz' }]).map((r) => r.id), ['B']);
});

test('The dev split runs', () => {
  const r = run('--split', 'dev');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /1 stories, split=dev/);
});

for (const split of ['sealed', 'holdout', 'all']) {
  test(`--split ${split} is refused without --allow-sealed`, () => {
    const r = run('--split', split);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Refusing to run held-out stories/);
    assert.equal(r.stdout, '');
  });
}

test('With --allow-sealed, a Dalpiaz story in a held-out split is flagged', () => {
  const out = path.join(dir, 'out.csv');
  const r = run('--split', 'holdout', '--allow-sealed', '--out', out);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /1 Dalpiaz stories are in a held-out split \(T-2\)/);
  const [header, row] = fs.readFileSync(out, 'utf8').trim().split('\n');
  const cols = header.split(',');
  assert.equal(row.split(',')[cols.indexOf('dalpiaz_tuning_only')], 'yes');
});
