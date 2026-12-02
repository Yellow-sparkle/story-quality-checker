/**
 * Team DoR checks (layer 2). Decided in code, like layer 1, so the same story and
 * the same page always give the same flags.
 *
 * Six kinds of DoR line are checked (file 22, section 4, item 4):
 *   story points set, has a parent epic, has a component, no "TBD" / "TODO" /
 *   "to be agreed", has a "so that", has acceptance criteria.
 *
 * One flag per phrase: "so that" and "acceptance criteria" are what GOAL-MISSING
 * and AC-MISSING already check, so those DoR lines never make a flag of their own.
 * When the layer 1 flag fires, it gets "also Team DoR, line N". An open question
 * whose line is already quoted by a layer 1 flag (for example AC-MISSING on a
 * "TBD" placeholder) is cited on that flag too, instead of a second flag.
 *
 * Layer 1 rules (frozen at 0.5.5) are not changed here, and with no DoR page this
 * module is never called.
 */

export const DOR_RULES = {
  'DOR-OPEN-QUESTION': {
    name: 'Open question left in the story',
    why: 'Your team\'s Definition of Ready says a story has no open questions before refinement. A "TBD" means someone still has to decide, and the team may estimate the wrong thing.',
    suggestion: 'Get the answer and write it into the story, or name who decides and by when.',
  },
  'DOR-STORY-POINTS': {
    name: 'Not estimated in story points',
    why: 'Your team\'s Definition of Ready asks for an estimate, and the story points field on this issue is empty.',
    suggestion: 'Estimate the story with the team and fill in story points, or agree that this story is ready without one.',
  },
  'DOR-EPIC': {
    name: 'No parent epic',
    why: 'Your team\'s Definition of Ready says a story belongs to an epic, and this issue has no parent epic.',
    suggestion: 'Link the story to the epic it delivers, so the team can see the bigger goal.',
  },
  'DOR-COMPONENT': {
    name: 'No component',
    why: 'Your team\'s Definition of Ready asks for a component, and the components field on this issue is empty.',
    suggestion: 'Set the component this story changes, so it reaches the right people.',
  },
};

/** Where DoR flags rank: after GOAL-MISSING, before the edge and vague-word flags. */
export const DOR_PRIORITY = ['DOR-OPEN-QUESTION', 'DOR-STORY-POINTS', 'DOR-EPIC', 'DOR-COMPONENT'];

/** The open-question phrases. Whole words, any case. */
const OPEN_QUESTION = /(?<![\w-])(?:tbd|todo|to[\s-]+be[\s-]+agreed)(?![\w-])/i;

function norm(text) {
  return String(text || '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function stripMarker(line) {
  return line.replace(/^\s*(?:[-*•]|\d+[.)]|\[[ xX]?\])\s+/, '').trim();
}

/** First line of the story text that holds an open-question phrase. */
export function findOpenQuestion(input) {
  const parts = [
    ['Summary', input.summary],
    ['Description', input.description],
    ['Acceptance criteria', input.acceptanceCriteria],
  ];
  for (const [where, text] of parts) {
    for (const raw of String(text || '').split('\n')) {
      const m = OPEN_QUESTION.exec(raw);
      if (m) return { location: where, quote: stripMarker(raw), matched: m[0] };
    }
  }
  return null;
}

/** A layer 1 flag that already quotes this text (one flag per phrase). */
function sameQuote(flags, quote) {
  const q = norm(quote);
  return flags.find((f) => {
    const fq = norm(f.quote);
    return fq && (fq === q || fq.includes(q) || q.includes(fq));
  });
}

/**
 * Run the DoR lines against the story.
 * @param {object} args
 * @param {{n:number,text:string,check:string|null}[]} args.lines Numbered DoR lines.
 * @param {object} args.input { summary, description, acceptanceCriteria } as plain text.
 * @param {object} args.fields Jira facts: { storyPoints, hasStoryPointsField, parentEpic, components, hasComponentsField }.
 * @param {object[]} args.layer1 The ranked layer 1 flags (not changed).
 * @returns {{ flags: object[], citations: {flag: object, n: number}[], notChecked: object[], checked: number[] }}
 */
export function runDorChecks({ lines, input, fields = {}, layer1 = [] }) {
  const flags = [];
  const citations = [];
  const notChecked = [];
  const checked = [];
  const cite = (n) => `Team DoR, line ${n}`;
  const fieldFlag = (rule, line, detail) => ({
    rule,
    quote: line.text,
    location: cite(line.n),
    detail,
    dorLine: line.n,
    dorCitation: cite(line.n),
  });

  for (const line of lines) {
    switch (line.check) {
      case 'so-that': {
        checked.push(line.n);
        const goal = layer1.find((f) => f.rule === 'GOAL-MISSING');
        if (goal) citations.push({ flag: goal, n: line.n });
        break;
      }
      case 'acceptance-criteria': {
        checked.push(line.n);
        const ac = layer1.find((f) => f.rule === 'AC-MISSING');
        if (ac) citations.push({ flag: ac, n: line.n });
        break;
      }
      case 'open-questions': {
        checked.push(line.n);
        const hit = findOpenQuestion(input);
        if (!hit) break;
        const existing = sameQuote(layer1, hit.quote);
        if (existing) {
          citations.push({ flag: existing, n: line.n });
          break;
        }
        flags.push({
          rule: 'DOR-OPEN-QUESTION',
          quote: hit.quote,
          location: hit.location,
          matched: hit.matched,
          detail: `"${hit.matched}" marks something not decided yet.`,
          dorLine: line.n,
          dorCitation: cite(line.n),
        });
        break;
      }
      case 'story-points': {
        if (!fields.hasStoryPointsField) {
          notChecked.push({ n: line.n, reason: 'this issue has no story points field' });
          break;
        }
        checked.push(line.n);
        const sp = fields.storyPoints;
        if (sp === null || sp === undefined || sp === '') {
          flags.push(fieldFlag('DOR-STORY-POINTS', line, 'The story points field is empty.'));
        }
        break;
      }
      case 'epic': {
        checked.push(line.n);
        if (!fields.parentEpic) {
          flags.push(fieldFlag('DOR-EPIC', line, 'The issue has no parent epic.'));
        }
        break;
      }
      case 'component': {
        if (!fields.hasComponentsField) {
          notChecked.push({ n: line.n, reason: 'this issue has no components field' });
          break;
        }
        checked.push(line.n);
        if (!Array.isArray(fields.components) || fields.components.length === 0) {
          flags.push(fieldFlag('DOR-COMPONENT', line, 'The components field is empty.'));
        }
        break;
      }
      default:
        notChecked.push({ n: line.n, reason: 'not checked automatically' });
    }
  }
  return { flags, citations, notChecked, checked };
}

/** "lines 7 and 8", "line 7", "lines 2, 7 and 8". */
export function lineList(ns) {
  if (ns.length === 1) return `line ${ns[0]}`;
  return `lines ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`;
}
