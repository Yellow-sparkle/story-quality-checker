/**
 * Forge function behind the "check-story" Rovo action.
 *
 * The Rovo agent calls this action with a Jira issue key. The function:
 *   1. reads the issue as the invoking user (asUser), so it only sees what they can see
 *   2. turns the rich-text description and any "Acceptance criteria" field into plain text
 *   3. finds the team's Definition of Ready page in Confluence (label story-dor),
 *      also as the user, and the issue's story points, parent epic and components
 *   4. runs the layer 1 checks and the team DoR lines in code (src/checker, src/dor)
 *   5. returns the ranked, capped flags for the agent to present
 *
 * With no DoR page the flags are exactly the rules 0.5.5 flags (equality test).
 *
 * The function never writes to Jira. Posting a comment is a separate action,
 * planned for week 2, and it will always need the author's confirmation.
 */
import api, { route } from '@forge/api';
import { adfToText } from './checker/adf.js';
import { checkStory } from './checker/index.js';
import { findTeamDor } from './dor/confluence.js';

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
 * The Jira facts the team DoR lines check: story points, parent epic, components.
 * A field the issue does not have is reported as missing, so its DoR line is
 * listed as not checked instead of raising a flag.
 */
export function dorFieldsFromIssue(issue) {
  const names = issue.names || {};
  const fields = issue.fields || {};
  const spIds = Object.keys(names).filter((id) => /^story\s*points?$|^story\s*point\s*estimate$/i.test(String(names[id]).trim()));
  const spPresent = spIds.filter((id) => id in fields);
  const storyPoints = spPresent.map((id) => fields[id]).find((v) => v !== null && v !== undefined && v !== '');

  let parentEpic = null;
  const parent = fields.parent;
  if (parent && parent.fields) {
    const type = parent.fields.issuetype || {};
    if (type.hierarchyLevel === 1 || /^epic$/i.test(String(type.name || ''))) {
      parentEpic = { key: parent.key, summary: parent.fields.summary || '' };
    }
  }
  // Older company-managed projects: the "Epic Link" field holds the epic key.
  if (!parentEpic) {
    const linkId = Object.keys(names).find((id) => /^epic\s*link$/i.test(String(names[id]).trim()));
    if (linkId && typeof fields[linkId] === 'string' && fields[linkId]) parentEpic = { key: fields[linkId], summary: '' };
  }

  return {
    hasStoryPointsField: spPresent.length > 0,
    storyPoints: storyPoints === undefined ? null : storyPoints,
    parentEpic,
    hasComponentsField: Array.isArray(fields.components),
    components: Array.isArray(fields.components) ? fields.components.map((c) => c.name) : [],
  };
}

/**
 * Read the parent epic's summary and description as the user. Used only to word
 * the clarifying questions; it never raises a flag (file 27, step 4).
 */
async function readParentEpic(epic) {
  if (!epic || !ISSUE_KEY.test(String(epic.key || ''))) return null;
  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${epic.key}?fields=summary,description`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return { key: epic.key, summary: epic.summary, description: '' };
    const json = await res.json();
    const description = adfToText(json.fields && json.fields.description).slice(0, 1500);
    return { key: epic.key, summary: (json.fields && json.fields.summary) || epic.summary, description };
  } catch (err) {
    if (err && err.name === 'NEEDS_AUTHENTICATION_ERR') throw err;
    return { key: epic.key, summary: epic.summary, description: '' };
  }
}

/**
 * The first line of the agent's reply, built in code so the count and its
 * grammar never vary: "1 flag found", "3 flags found", "8 flags found, the top 5 shown".
 */
export function countLine(issueKey, total, shown, dorUsed = false) {
  if (total === 0) {
    return dorUsed
      ? `No issues were found for ${issueKey}, including your team's Definition of Ready.`
      : `No layer 1 issues were found for ${issueKey}.`;
  }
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
 * The location as the reader sees it. The rules and the scorer keep the short
 * form "AC line 3"; only the reply spells it out as "Acceptance criteria line 3"
 * (Canva design "SQCR-12 flag reply v2"). Other locations pass through unchanged.
 */
export function displayLocation(location) {
  return String(location).replace(/^AC line (\d+)$/, 'Acceptance criteria line $1');
}

export function buildReplyText(summaryLine, shown, moreCount, notices) {
  const lines = [summaryLine];
  shown.forEach((f) => {
    const sameAsQuote = f.triggerWord && f.triggerWord.trim() === String(f.quote).trim();
    const trigger = f.triggerWord && !sameAsQuote ? `, triggered by "${f.triggerWord}"` : '';
    // Team DoR citation: "(also Team DoR, line 1)" on a layer 1 flag the DoR agrees
    // with, "(Team DoR, line 6)" on a DoR flag that quotes the story.
    let dor = '';
    if (f.alsoDor) dor = ` (${f.alsoDor})`;
    else if (f.dorCitation && f.location !== f.dorCitation) dor = ` (${f.dorCitation})`;
    lines.push('');
    lines.push(`**${f.position}. ${f.ruleName}**`);
    lines.push(`"${f.quote}" in ${displayLocation(f.location)}${trigger}${dor}`);
    lines.push(f.whyItMatters);
    lines.push('');
    lines.push('**Question for the team**');
    lines.push(`- ${QUESTION_PLACEHOLDER}`);
    lines.push('');
    lines.push('**What to add**');
    lines.push(`- ${f.suggestion}`);
  });
  if (moreCount > 0) {
    lines.push('');
    lines.push(`${moreCount} more, lower priority. Ask to see them.`);
  }
  lines.push('');
  notices.forEach((n) => lines.push(n));
  if (shown.length > 0) {
    lines.push('');
    lines.push('Please decide for each flag: "I\'ll fix it", "I need input" or "Not an issue".');
  }
  return lines.join('\n');
}

/** Turn the check result into a compact object the agent can present. */
function toAgentResponse(issueKey, summary, result, parentEpic = null) {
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
    ...(f.dorCitation ? { dorCitation: f.dorCitation } : {}),
    ...(f.alsoDor ? { alsoDor: f.alsoDor } : {}),
  });
  const summaryLine = countLine(issueKey, result.totalFlags, result.flags.length, Boolean(result.dor && result.dor.used));
  const flagsShown = result.flags.map(present);
  return {
    replyText: buildReplyText(summaryLine, flagsShown, result.moreFlags.length, result.notices),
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
    teamDor: result.dor,
    parentEpic,
    instructions: result.totalFlags === 0
      ? 'No flags. Your whole reply is replyText, copied exactly. Add nothing before or after it: no review, no gaps, no questions, no advice.'
      : `Your whole reply is replyText, copied exactly, keeping its bold and bullets. The only change you make: replace each "${QUESTION_PLACEHOLDER}" with one short question the author could ask the team about that flag's quote only. Add nothing else before, between or after: no review of your own, no extra gaps, no score, no rewrite.`,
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

  // Team DoR (layer 2). Any failure falls back to the universal checks.
  const fields = dorFieldsFromIssue(issue);
  const [dor, parentEpic] = await Promise.all([findTeamDor(), readParentEpic(fields.parentEpic)]);

  const result = checkStory({ summary, description, acceptanceCriteria }, { dor, fields });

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
    dorStatus: dor.status,
    dorUsed: result.dor.used,
    dorPageCount: dor.pageCount || 0,
  }));

  const agentResponse = toAgentResponse(issueKey, summary, result, parentEpic);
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
