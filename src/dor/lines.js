/**
 * Team Definition of Ready (DoR): turn the Confluence page into numbered lines,
 * and work out which lines code can check.
 *
 * The page is read as Atlassian Document Format (ADF), the same JSON tree Jira
 * uses for rich text. Every list item on the page (bullet, numbered or task list)
 * is one DoR line, numbered 1, 2, 3 ... in reading order. A nested list item is
 * its own line. Text outside lists (headings, intro paragraphs) is not a line.
 *
 * Plain JavaScript, no Forge dependency, so it is tested offline.
 */

const LIST_ITEM_NODES = new Set(['listItem', 'taskItem']);
const LIST_NODES = new Set(['bulletList', 'orderedList', 'taskList']);

/** Inline text of a node, leaving out any nested lists. */
function inlineText(node) {
  if (!node || typeof node !== 'object') return '';
  if (LIST_NODES.has(node.type)) return '';
  switch (node.type) {
    case 'text':
      return node.text || '';
    case 'hardBreak':
      return ' ';
    case 'mention':
    case 'status':
    case 'emoji':
      return (node.attrs && (node.attrs.text || node.attrs.shortName)) || '';
    case 'inlineCard':
      return (node.attrs && node.attrs.url) || '';
    default:
      break;
  }
  const parts = (node.content || []).map(inlineText);
  // Separate block children (two paragraphs in one item) with a space.
  return node.type === 'listItem' || node.type === 'taskItem' ? parts.join(' ') : parts.join('');
}

/**
 * Split a DoR page into numbered lines.
 * @param {object|string|null} adf The page body as ADF (object or JSON string).
 * @returns {{ n: number, text: string }[]}
 */
export function dorLinesFromAdf(adf) {
  let doc = adf;
  if (typeof doc === 'string') {
    try { doc = JSON.parse(doc); } catch { return []; }
  }
  if (!doc || typeof doc !== 'object') return [];
  const lines = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (LIST_ITEM_NODES.has(node.type)) {
      const text = inlineText(node).replace(/\s+/g, ' ').trim();
      if (text) lines.push({ n: lines.length + 1, text });
    }
    for (const child of node.content || []) walk(child);
  };
  walk(doc);
  return lines;
}

/**
 * The DoR lines code can check, matched by fixed keywords on the line.
 * The first match wins, in this order, so a line maps to one check only.
 * Anything else is "Not checked automatically" (no guessing, file 22 section 4).
 */
export const DOR_LINE_MATCHERS = [
  { check: 'open-questions', re: /\b(?:tbd|todo|to[\s-]+be[\s-]+agreed|open\s+questions?)\b/i },
  { check: 'story-points', re: /\bstory[\s-]*points?\b|\bestimat(?:e|ed|ion)\b/i },
  { check: 'epic', re: /\bepics?\b/i },
  { check: 'component', re: /\bcomponents?\b/i },
  { check: 'so-that', re: /\bso\s+that\b|\bwhy\b/i },
  { check: 'acceptance-criteria', re: /\bacceptance\s+criteri(?:a|on)\b/i },
];

/** Which check a DoR line maps to, or null when code cannot check it. */
export function mapDorLine(text) {
  for (const { check, re } of DOR_LINE_MATCHERS) if (re.test(text)) return check;
  return null;
}

/** Number and map every line of a page. */
export function parseDor(adf) {
  return dorLinesFromAdf(adf).map((l) => ({ ...l, check: mapDorLine(l.text) }));
}
