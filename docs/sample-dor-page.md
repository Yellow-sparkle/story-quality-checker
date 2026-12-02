# Sample team Definition of Ready (Brindlecove Market)

Brindlecove Market is a made-up webshop used in the demo and the tests.

## Set up (one step)

Create a Confluence page in any space your team can read, paste the numbered list below into it, and add the label `story-dor` to the page.

That's all. Confluence search can take about a minute to pick up a new page or label. The next time someone checks a story, the reply starts using it and says "Using DoR: <page title>". There is nothing to configure in the app. If more than one page has the label, the most recently edited one is used and the reply names it. If no page has the label, or the person checking can't open it, the reply says "No DoR found, using universal checks."

## Page title

Brindlecove Market: Definition of Ready

## Page body (paste as a numbered list)

1. The story says who it is for, what they want and why ("so that").
2. The story has acceptance criteria.
3. The story is estimated in story points.
4. The story belongs to an epic.
5. The story has a component.
6. There are no open questions ("TBD", "TODO", "to be agreed").
7. UI stories link their design.
8. Dependencies on other teams are named.

## What the checker does with each line

Each list item is one line, numbered in reading order. The checker matches fixed keywords on the line, so you can word your own page differently.

| Line | Matched by | What is checked | Flag |
|---|---|---|---|
| 1 | "so that" or "why" | The story has a "so that" clause | None of its own. If GOAL-MISSING fires, it adds "also Team DoR, line 1" |
| 2 | "acceptance criteria" | The story has acceptance criteria | None of its own. If AC-MISSING fires, it adds "also Team DoR, line 2" |
| 3 | "story points" or "estimate" | The story points field is set | DOR-STORY-POINTS |
| 4 | "epic" | The issue has a parent epic | DOR-EPIC |
| 5 | "component" | The components field is set | DOR-COMPONENT |
| 6 | "TBD", "TODO", "to be agreed" or "open questions" | No "TBD", "TODO" or "to be agreed" in the summary, description or acceptance criteria | DOR-OPEN-QUESTION. If a layer 1 flag already quotes that sentence, it gets "also Team DoR, line 6" instead |
| 7, 8 | Nothing | Not checked by code | Listed as "Not checked automatically: Team DoR lines 7 and 8." |

If the issue has no story points field or no components field at all, that line is listed as not checked, rather than flagged.
