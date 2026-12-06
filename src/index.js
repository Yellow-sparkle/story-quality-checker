/**
 * Forge function behind the "check-story" Rovo action.
 *
 * The Rovo agent calls this action with a Jira issue key. The function:
 *   1. reads the issue as the invoking user (asUser), so it only sees what they can see
 *   2. turns the rich-text description and any "Acceptance criteria" field into plain text
 *   3. runs the checks in code (src/checker)
 *   4. finds the story's parent epic, if any, and its summary (context only)
 *   5. returns the ranked, capped flags for the agent to present
 *
 * The function never writes to Jira. Posting a comment is a separate action
 * (src/comment.js) that always needs a preview and the author's "post it".
 */
import api, { route } from '@forge/api';
import { adfToText } from './checker/adf.js';
import { checkStory } from './checker/index.js';

// Jira issue keys look like SHOP-142: a project key, a dash and a number.
const ISSUE_KEY = /^[A-Z][A-Z0-9_]+-\d+$/;

/**
 * Work out which issue to check. The agent passes `issueKey` as an input; when
 * the user opens Rovo from an issue, Forge also passes the issue in the context.
 */
function resolveIssueKey(payload) {
  const fromInput = payload && typeof payload.issueKey === 'string' ? payload.issueKey.trim().toUpperCase() : '';
  if (ISSUE_KEY.test(fromInput)) return fromInput;
  const ctx = payload && payload.context && payload.context.jira;
  if (ctx && typeof ctx.issueKey === 'string' && ISSUE_KEY.test(ctx.issueKey)) return ctx.issueKey;
  return null;
}

/**
 * Find fields whose name is "Acceptance criteria" (any case). Teams often add a
 * custom field for AC; the PRD says to prefer the field when it exists.
 */
function acceptanceCriteriaText(issue) {
  const names = issue.names || {};
  const parts = [];
  for (const [fieldId, name] of Object.entries(names)) {
    if (!/acceptance\s*criteria/i.test(name)) continue;
    const value = issue.fields ? issue.fields[fieldId] : null;
    const text = adfToText(value).trim();
    if (text) parts.push(text);
  }
  return parts.join('\n');
}

/**
 * The story's parent epic from the issue, as { key, summary }, or null.
 * Team-managed and newer company-managed projects use the "parent" field, which
 * already carries the epic's summary. Older company-managed projects keep the
 * epic key in an "Epic Link" field; then the summary is read separately.
 * Context only: the epic never adds or changes a flag.
 */
export function parentEpicFromIssue(issue) {
  const names = (issue && issue.names) || {};
  const fields = (issue && issue.fields) || {};
  const parent = fields.parent;
  if (parent && parent.key && parent.fields) {
    const type = parent.fields.issuetype || {};
    if (type.hierarchyLevel === 1 || /^epic$/i.test(String(type.name || '').trim())) {
      return { key: parent.key, summary: String(parent.fields.summary || '').trim() };
    }
  }
  const linkId = Object.keys(names).find((id) => /^epic\s*link$/i.test(String(names[id]).trim()));
  const linked = linkId ? fields[linkId] : null;
  if (typeof linked === 'string' && ISSUE_KEY.test(linked)) return { key: linked, summary: '' };
  return null;
}

/** Read an epic's summary as the user, for the Epic Link case. Any failure gives ''. */
async function readEpicSummary(key) {
  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}?fields=summary`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return '';
    const json = await res.json();
    return String((json.fields && json.fields.summary) || '').trim();
  } catch (err) {
    if (err && err.name === 'NEEDS_AUTHENTICATION_ERR') throw err;
    return '';
  }
}

/**
 * The epic context line: "Checked in the context of epic SHOP-10: Checkout redesign".
 * No epic, or an epic whose summary could not be read, gives null and prints nothing.
 */
export function epicLine(epic) {
  if (!epic || !epic.key || !epic.summary) return null;
  return `Checked in the context of epic ${epic.key}: ${epic.summary}`;
}

/**
 * The first line of the agent's reply, built in code so the count and its
 * grammar never vary: "1 flag found", "3 flags found", "8 flags found, the top 5 shown".
 */
export function countLine(issueKey, total, shown) {
  if (total === 0) return `No flags were found for ${issueKey}.`;
  const noun = total === 1 ? 'flag' : 'flags';
  const tail = shown < total ? `, the top ${shown} shown` : '';
  return `${issueKey}: ${total} ${noun} found${tail}.`;
}

/**
 * The reply the agent posts, built in code so Rovo copies it instead of writing
 * its own review. The only thing the agent writes is one clarifying question per
 * flag, in place of QUESTION_PLACEHOLDER. Rule sources (INVEST, QUS) stay in the
 * JSON and the README, not in the reply.
 */
export const QUESTION_PLACEHOLDER = '(one question about this flag)';

/**
 * Questions the code writes itself, for the rules where Kate's grading of 20
 * Rovo questions (6 Dec) found invented facts or off-topic wording: no goal,
 * no acceptance criteria, untestable criteria and vague words. Each uses only
 * the flag's own trigger word and adds no requirement of its own. Other rules
 * (the edge-case ones) return null and Rovo words them.
 */
export function fixedQuestion(f) {
  const word = f && f.triggerWord ? String(f.triggerWord).trim() : '';
  switch (f && f.rule) {
    case 'GOAL-MISSING':
      return 'What reason or outcome should the "so that ..." part of this story state?';
    case 'AC-MISSING':
      return 'What should the user see or the system do in the success case, and in at least one error case?';
    case 'AC-UNTESTABLE': {
      // Quote the whole criterion: the vague part ("handled properly") is often
      // wider than the trigger word ("are handled").
      const line = f.quote ? String(f.quote).trim() : '';
      return line ? `What would a tester see or measure to know that "${line}" is met?` : null;
    }
    case 'VAGUE-WORD':
      return word
        ? `What does "${word}" mean here, in a way a tester could check? If the acceptance criteria already say, which line?`
        : null;
    default:
      return null;
  }
}

/**
 * The location as the reader sees it. The rules and the scorer keep the short
 * form "AC line 3"; only the reply spells it out as "Acceptance criteria line 3"
 * (Canva design "SQCR-12 flag reply v2"). Other locations pass through unchanged.
 */
export function displayLocation(location) {
  return String(location).replace(/^AC line (\d+)$/, 'Acceptance criteria line $1');
}

/** "1-2" for a range, "3" for one position. */
function span(from, to) {
  return from === to ? `${from}` : `${from}-${to}`;
}

/**
 * The small order note under the header, as in the design: "Acceptance criteria
 * first (1-2), then story sentence (3-5)". Display only: it describes the order
 * the checker already chose and never reorders. It prints only when the
 * acceptance criteria flags are exactly the first few and the rest come from the
 * story sentence; any other mix gives null.
 */
export function orderNote(shown) {
  const isAc = shown.map((f) => /^AC line \d+$/.test(String(f.location)));
  const k = isAc.indexOf(false) === -1 ? isAc.length : isAc.indexOf(false);
  if (k === 0 || k === shown.length || isAc.slice(k).some(Boolean)) return null;
  return `Acceptance criteria first (${span(1, k)}), then story sentence (${span(k + 1, shown.length)})`;
}

/** The three answers, in the short words the author types and the label each stands for. */
export const REPLY_WORDS = [
  ['fix', "I'll fix it"],
  ['input', 'I need input'],
  ['not an issue', 'Not an issue'],
];

/** The example reply line, sized to the flags shown: "Reply: 1 fix, 2 input, 3 not an issue". */
export function exampleReply(count) {
  const n = Math.min(count, REPLY_WORDS.length);
  const parts = [];
  for (let i = 0; i < n; i += 1) parts.push(`${i + 1} ${REPLY_WORDS[i][0]}`);
  return `Reply: ${parts.join(', ')}`;
}

/**
 * The reply the agent posts, laid out after the Canva design "SQCR-12 flag reply v2".
 * Rovo chat renders markdown text only, so the design's boxes and colours become
 * bold labels, bullets, inline code and italics.
 */
export function buildReplyText(summaryLine, shown, moreCount, notices, contextLine = null) {
  const lines = [shown.length > 0 ? `**${summaryLine}**` : summaryLine];
  const note = orderNote(shown);
  if (note) lines.push(`_${note}_`);
  if (contextLine) lines.push('', contextLine);
  shown.forEach((f) => {
    const sameAsQuote = f.triggerWord && f.triggerWord.trim() === String(f.quote).trim();
    const trigger = f.triggerWord && !sameAsQuote ? `, triggered by "${f.triggerWord}"` : '';
    lines.push('');
    lines.push(`**${f.position}. ${f.ruleName}**`);
    lines.push(`"${f.quote}" in ${displayLocation(f.location)}${trigger}`);
    lines.push(`_${f.whyItMatters}_`);
    lines.push('');
    lines.push('**Question for the team**');
    lines.push(`- ${fixedQuestion(f) || QUESTION_PLACEHOLDER}`);
    lines.push('');
    lines.push('**What to add**');
    lines.push(`- ${f.suggestion}`);
  });
  if (shown.length > 0) {
    lines.push('');
    lines.push('Flags marked "I need input" go into a drafted comment you can edit before posting.');
  }
  if (moreCount > 0) {
    lines.push(`${moreCount} more, lower priority. Ask to see them.`);
  }
  if (notices.length > 0) {
    lines.push('');
    notices.forEach((n) => lines.push(n));
  }
  if (shown.length > 0) {
    lines.push('');
    lines.push('**Your reply**');
    lines.push('Type one line: the flag number, then your answer.');
    lines.push(`\`${exampleReply(shown.length)}\``);
    REPLY_WORDS.forEach(([word, label]) => lines.push(`- ${word} = ${label}`));
    lines.push('');
    lines.push('_"Not an issue" answers are counted toward the false-alarm rate._');
  }
  return lines.join('\n');
}

/** Turn the check result into a compact object the agent can present. */
function toAgentResponse(issueKey, summary, result, epic = null) {
  const present = (f, i) => ({
    position: i + 1,
    rule: f.rule,
    ruleName: f.ruleName,
    source: f.source,
    location: f.location,
    quote: f.quote,
    // The word or phrase that triggered the flag (e.g. "edit"), so the agent can name it.
    triggerWord: f.matched || null,
    whyItMatters: f.why,
    detail: f.detail,
    suggestion: f.suggestion,
  });
  const summaryLine = countLine(issueKey, result.totalFlags, result.flags.length);
  const flagsShown = result.flags.map(present);
  const contextLine = epicLine(epic);
  return {
    replyText: buildReplyText(summaryLine, flagsShown, result.moreFlags.length, result.notices, contextLine),
    issueKey,
    summary,
    rulesVersion: result.rulesVersion,
    storyFormat: result.format === 'connextra' ? 'As a / I want / so that' : 'no As a / I want sentence found',
    acceptanceCriteriaFound: result.acLineCount,
    summaryLine,
    totalFlagsFound: result.totalFlags,
    flagsShownCount: result.flags.length,
    flagsShown,
    moreFlagsLowerPriority: result.moreFlags.map((f, i) => present(f, i + result.flags.length)),
    moreFlagsCount: result.moreFlags.length,
    notices: result.notices,
    parentEpic: contextLine ? epic : null,
    instructions: result.totalFlags === 0
      ? 'No flags. Your whole reply is replyText, copied exactly. Add nothing before or after it: no review, no gaps, no questions, no advice.'
      : `Your whole reply is replyText, copied exactly, keeping its bold, italics, bullets and the code-formatted reply example. Questions already written in replyText are copied as they are. The only change you make: replace each "${QUESTION_PLACEHOLDER}", if any, with one short question the author could ask the team about that flag's quote only. Add nothing else before, between or after: no review of your own, no extra gaps, no score, no rewrite.`,
  };
}

/**
 * Rovo action handler, referenced in manifest.yml as index.checkStory.
 * @param {object} payload Action inputs plus `context` from Rovo.
 */
export async function checkStoryAction(payload) {
  const issueKey = resolveIssueKey(payload);
  if (!issueKey) {
    return {
      error: 'NO_ISSUE_KEY',
      message: 'Ask the user which Jira story to check, for example SHOP-142.',
    };
  }

  // Read the issue as the user. expand=names lets us find an "Acceptance criteria" field by name.
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}?expand=names`, {
      headers: { Accept: 'application/json' },
    });

  if (response.status === 404 || response.status === 403) {
    return {
      error: 'ISSUE_NOT_AVAILABLE',
      message: `Issue ${issueKey} does not exist or you do not have permission to view it.`,
    };
  }
  if (!response.ok) {
    console.error(`Jira returned ${response.status} for ${issueKey}`);
    return {
      error: 'JIRA_ERROR',
      message: `Jira could not return ${issueKey} right now (status ${response.status}). Try again in a moment.`,
    };
  }

  const issue = await response.json();
  const summary = (issue.fields && issue.fields.summary) || '';
  const description = adfToText(issue.fields && issue.fields.description);
  const acceptanceCriteria = acceptanceCriteriaText(issue);

  const result = checkStory({ summary, description, acceptanceCriteria });

  // Parent epic, context only: it is printed in the reply and never touches the flags.
  let epic = parentEpicFromIssue(issue);
  if (epic && !epic.summary) epic = { ...epic, summary: await readEpicSummary(epic.key) };

  // Telemetry: counts and rule IDs only, never story text (PRD data requirements).
  console.log(JSON.stringify({
    event: 'check_completed',
    rulesVersion: result.rulesVersion,
    format: result.format,
    acSource: result.acSource,
    flagsTotal: result.totalFlags,
    flagsShown: result.flags.length,
    rulesFired: [...result.flags, ...result.moreFlags].map((f) => f.rule),
    droppedQuotes: result.droppedQuotes.length,
    hasParentEpic: Boolean(epicLine(epic)),
  }));

  const agentResponse = toAgentResponse(issueKey, summary, result, epic);
  logRovoTestRecord(issueKey, agentResponse);
  return agentResponse;
}

/**
 * Rovo test log (file 22, section 3, check 0). Records the exact JSON the agent
 * receives, so each chat can be compared with it. It contains story quotes, so it
 * runs only when the Forge variable SQC_TEST_LOG is "on" (set in development only)
 * and only for the SQC Rovo Test project (keys SQCR-n), which holds test stories.
 */
export function rovoTestRecord(issueKey, agentResponse, env = process.env) {
  if (env.SQC_TEST_LOG !== 'on' || !/^SQCR-\d+$/.test(issueKey)) return null;
  return {
    event: 'rovo_test_action_output',
    issueKey,
    rulesVersion: agentResponse.rulesVersion,
    summaryLine: agentResponse.summaryLine,
    flags: (agentResponse.flagsShown || []).map((f) => ({ position: f.position, rule: f.rule, quote: f.quote })),
    moreFlagsCount: agentResponse.moreFlagsCount,
  };
}

function logRovoTestRecord(issueKey, agentResponse) {
  const record = rovoTestRecord(issueKey, agentResponse);
  if (record) console.log(JSON.stringify(record));
}
