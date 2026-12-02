/**
 * Story Quality Checker: runs the layer 1 rules on one story and returns the
 * ranked, capped list of flags.
 *
 * Pipeline (PRD "AI MVP", steps 2, 3 and 5):
 *   parse -> fixed checks in code -> quote check -> rank by fixed priority -> cap at 5
 *
 * There is no score, grade or percentage anywhere (PRD F3.3). The checker never
 * rewrites the story; each flag carries a suggestion of what to add, and the
 * author decides.
 */
import { parseStory } from './parse.js';
import {
  checkAcMissing,
  checkAcUntestable,
  checkGoalMissing,
  checkVagueWords,
  checkEdgeState,
  checkEdgeAccess,
} from './rules.js';
import { PRIORITY, MAX_FLAGS_SHOWN, RULES, RULES_VERSION } from './wordlists.js';
import { runDorChecks, DOR_RULES, DOR_PRIORITY, lineList } from '../dor/checks.js';

// Ranking with the team DoR (layer 2): DoR flags slot in after GOAL-MISSING.
// With no DoR flags the order is exactly PRIORITY, so layer 1 results do not move.
export const FULL_PRIORITY = [
  ...PRIORITY.slice(0, PRIORITY.indexOf('GOAL-MISSING') + 1),
  ...DOR_PRIORITY,
  ...PRIORITY.slice(PRIORITY.indexOf('GOAL-MISSING') + 1),
];

// The notices about the team DoR, worded once here (file 27, step 5).
export const NO_DOR_NOTICE = 'No DoR found, using universal checks.';
export const DOR_NOTICE_PREFIX = 'Using DoR: ';

/** Normalise whitespace and quote marks so quotes compare the way users see them. */
export function normalise(text) {
  return String(text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u00a0\u2007\u202f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Run all layer 1 checks on a story.
 * @param {object} input { summary, description, acceptanceCriteria } as plain text.
 * @param {object} [options]
 *   maxShown: number
 *   dor: the team DoR page, from src/dor/confluence.js. Left out or not "found"
 *        means universal checks only, with exactly the rules 0.5.5 flags.
 *        { status: 'found', title, lines: [{ n, text, check }], pageCount }
 *        { status: 'none' | 'empty' | 'no-permission' | 'error', title? }
 *   fields: Jira facts for the DoR lines (story points, parent epic, components).
 * @returns {object} Check result.
 */
export function checkStory(input, options = {}) {
  const parsed = parseStory(input);
  const maxShown = options.maxShown || MAX_FLAGS_SHOWN;

  const raw = [
    ...checkAcMissing(parsed),
    ...checkAcUntestable(parsed),
    ...checkGoalMissing(parsed),
    ...checkEdgeAccess(parsed),
    ...checkEdgeState(parsed),
    ...checkVagueWords(parsed),
  ];

  // Quote check: every quote must be real text from the story. Code-decided
  // rules always pass this; it guards against parser bugs and, later, LLM flags.
  const fullText = normalise([input.summary, input.description, input.acceptanceCriteria].join('\n'));
  const dropped = [];
  const verified = raw.filter((f) => {
    const ok = f.quote && fullText.includes(normalise(f.quote));
    if (!ok) dropped.push({ rule: f.rule, reason: 'quote_not_found' });
    return ok;
  });

  // Rank by the fixed priority order. Array.prototype.sort is stable, so flags of
  // the same rule keep reading order. Same input, same order, every run.
  const ranked = verified
    .map((f) => ({
      ...f,
      ruleName: RULES[f.rule].name,
      source: RULES[f.rule].source,
      why: RULES[f.rule].why,
      suggestion: f.suggestion || RULES[f.rule].suggestion,
      decidedBy: 'code',
    }))
    .sort((a, b) => PRIORITY.indexOf(a.rule) - PRIORITY.indexOf(b.rule));

  const notices = [];
  if (parsed.format === 'none') {
    notices.push('This story has no "As a ..., I want ..., so that ..." sentence, so the state and access questions were skipped.');
  }

  // Layer 2: the team DoR. Only when a page with list items was found.
  const dor = options.dor;
  let all = ranked;
  let dorSummary = { used: false, status: (dor && dor.status) || 'none' };
  if (dor && dor.status === 'found' && Array.isArray(dor.lines) && dor.lines.length > 0) {
    const result = runDorChecks({ lines: dor.lines, input, fields: options.fields || {}, layer1: ranked });
    // Layer 1 flags the DoR agrees with get a citation, not a second flag.
    const citedOn = new Map();
    for (const { flag, n } of result.citations) {
      if (!citedOn.has(flag)) citedOn.set(flag, []);
      citedOn.get(flag).push(n);
    }
    const cited = ranked.map((f) => (citedOn.has(f) ? { ...f, alsoDor: `also Team DoR, ${lineList(citedOn.get(f))}` } : f));
    // Quote check for DoR flags: a story quote must be story text; a field flag
    // quotes the DoR line itself.
    const dorTexts = new Set(dor.lines.map((l) => normalise(l.text)));
    const dorFlags = result.flags
      .filter((f) => {
        const ok = f.rule === 'DOR-OPEN-QUESTION' ? fullText.includes(normalise(f.quote)) : dorTexts.has(normalise(f.quote));
        if (!ok) dropped.push({ rule: f.rule, reason: 'quote_not_found' });
        return ok;
      })
      .map((f) => ({
        ...f,
        ruleName: DOR_RULES[f.rule].name,
        source: `Team DoR: ${dor.title}, line ${f.dorLine}`,
        why: DOR_RULES[f.rule].why,
        suggestion: DOR_RULES[f.rule].suggestion,
        decidedBy: 'code',
      }));
    all = [...cited, ...dorFlags].sort((a, b) => FULL_PRIORITY.indexOf(a.rule) - FULL_PRIORITY.indexOf(b.rule));
    notices.push(`${DOR_NOTICE_PREFIX}${dor.title}`);
    if (dor.pageCount > 1) {
      notices.push(`${dor.pageCount} pages have the story-dor label. This is the most recently edited one.`);
    }
    if (result.notChecked.length > 0) {
      const plain = result.notChecked.filter((x) => x.reason === 'not checked automatically').map((x) => x.n);
      const other = result.notChecked.filter((x) => x.reason !== 'not checked automatically');
      if (plain.length) notices.push(`Not checked automatically: Team DoR ${lineList(plain)}.`);
      other.forEach((x) => notices.push(`Not checked: Team DoR line ${x.n}, because ${x.reason}.`));
    }
    dorSummary = {
      used: true,
      status: 'found',
      title: dor.title,
      pageCount: dor.pageCount || 1,
      lineCount: dor.lines.length,
      linesChecked: result.checked,
      linesNotChecked: result.notChecked.map((x) => x.n),
    };
  } else {
    notices.push(NO_DOR_NOTICE);
    if (dor && dor.status === 'empty' && dor.title) {
      notices.push(`The page "${dor.title}" has the story-dor label but no list items, so it was not used.`);
    } else if (dor && dor.status === 'no-permission') {
      notices.push('Confluence could not be read with your access, so no team DoR was used.');
    }
    if (dor && dor.status === 'empty') dorSummary = { used: false, status: 'empty', title: dor.title };
  }

  return {
    rulesVersion: RULES_VERSION,
    format: parsed.format,
    acSource: parsed.acSource,
    acLineCount: parsed.acLines.length,
    flags: all.slice(0, maxShown),
    moreFlags: all.slice(maxShown),
    totalFlags: all.length,
    droppedQuotes: dropped,
    notices,
    dor: dorSummary,
  };
}
