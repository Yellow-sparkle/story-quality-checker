#!/usr/bin/env node
/**
 * No-DoR equality test (file 27, step 5; file 22, section 4, item 7).
 *
 * With no team DoR page, the shipping checker must give exactly the flags of
 * the frozen rules 0.5.5 (commit c7d4c66) on every dev story. This keeps the
 * held-out result valid for what we ship.
 *
 * The frozen checker is read straight from git (c7d4c66:src/checker), so the
 * comparison is against the commit, not against today's working copy.
 *
 * Compared per story: every flag's rule, quote, location, trigger word, detail
 * and suggestion, their order, and which flags are shown or folded. Run once for
 * each no-DoR case: no page found, Confluence refused, empty page, an error, and
 * no DoR passed at all (offline).
 *
 * Usage: node scripts/dor-equality.js <dev-stories.csv> [--baseline c7d4c66]
 * Only the dev split runs; held-out rows are refused, as in run-golden-set.js.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { checkStory } from '../src/checker/index.js';
import { parseCsv } from './csv.js';
import { heldOutBySplit } from './splits.js';

export const FROZEN_COMMIT = 'c7d4c66';
export const NO_DOR_CASES = [
  ['no DoR passed', undefined],
  ['no page', { status: 'none' }],
  ['no permission', { status: 'no-permission' }],
  ['empty page', { status: 'empty', title: 'Team DoR (empty)' }],
  ['error', { status: 'error', reason: 'search 500' }],
];

/** Copy the frozen checker out of git into a temp folder and import it. */
export async function loadFrozenChecker(commit = FROZEN_COMMIT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `sqc-${commit}-`));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  for (const f of ['index.js', 'parse.js', 'rules.js', 'wordlists.js', 'adf.js']) {
    const src = execFileSync('git', ['show', `${commit}:src/checker/${f}`], { encoding: 'utf8' });
    fs.writeFileSync(path.join(dir, f), src);
  }
  return (await import(pathToFileURL(path.join(dir, 'index.js')).href)).checkStory;
}

/** Everything about the flags that a user or the agent can see. */
export function signature(result) {
  const pick = (f) => [f.rule, f.quote, f.location, f.matched || '', f.detail, f.suggestion, f.ruleName];
  return JSON.stringify({ shown: result.flags.map(pick), more: result.moreFlags.map(pick), total: result.totalFlags });
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--baseline');
  if (!file) {
    console.error('Usage: node scripts/dor-equality.js <dev-stories.csv> [--baseline c7d4c66]');
    process.exit(1);
  }
  const bi = args.indexOf('--baseline');
  const commit = bi >= 0 ? args[bi + 1] : FROZEN_COMMIT;
  const rows = parseCsv(fs.readFileSync(file, 'utf8'));
  const heldOut = heldOutBySplit(rows);
  if (Object.keys(heldOut).length) {
    console.error(`Refusing: the file has held-out rows (${JSON.stringify(heldOut)}). Use dev stories only.`);
    process.exit(2);
  }
  const frozen = await loadFrozenChecker(commit);
  let failures = 0;
  for (const [name, dor] of NO_DOR_CASES) {
    let same = 0;
    const diff = [];
    for (const r of rows) {
      const input = { summary: '', description: r.story, acceptanceCriteria: r.acceptance_criteria };
      const want = signature(frozen(input));
      const got = signature(checkStory(input, { dor, fields: {} }));
      if (want === got) same += 1; else diff.push(r.id);
    }
    if (diff.length) failures += 1;
    console.log(`${name.padEnd(14)} ${same} of ${rows.length} identical to ${commit}${diff.length ? `  DIFFERENT: ${diff.join(', ')}` : ''}`);
  }
  console.log(failures ? 'FAIL' : `PASS: with no DoR page, every story gives exactly the ${commit} flags.`);
  process.exit(failures ? 3 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
